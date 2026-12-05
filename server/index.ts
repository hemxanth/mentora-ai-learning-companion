import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import express from 'express'
import cors from 'cors'
import {
    CHALLENGES,
    CONCEPT_CARD,
    MENTORA_SYSTEM_PROMPT,
    buildWorkedSolution,
} from './conceptCard.js'
import { createSession, getSession, processStudentInput } from './tutorEngine.js'
import {
    assistantStatus,
    clearAssistantSession,
    streamAssistant,
} from './assistant.js'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(serverDir, '../.env') })

const execFileAsync = promisify(execFile)

const app = express()
const PORT = Number(process.env.PORT || 4000)

const JUDGE0_URL = (
    process.env.JUDGE0_API_URL || 'https://ce.judge0.com'
).replace(/\/$/, '')

const PYTHON_LANGUAGE_ID = 71

app.use(
    cors({
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
    }),
)

app.use(express.json({ limit: '3mb' }))

function getJudge0Headers(): Record<string, string> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    }

    if (process.env.JUDGE0_AUTH_TOKEN) {
        headers['X-Auth-Token'] = process.env.JUDGE0_AUTH_TOKEN
    }

    if (process.env.JUDGE0_RAPIDAPI_KEY) {
        headers['X-RapidAPI-Key'] = process.env.JUDGE0_RAPIDAPI_KEY
        headers['X-RapidAPI-Host'] =
            process.env.JUDGE0_RAPIDAPI_HOST || 'judge0-ce.p.rapidapi.com'
    }

    return headers
}

async function judge0Request(path: string, options: RequestInit = {}) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    try {
        const response = await fetch(`${JUDGE0_URL}${path}`, {
            ...options,
            headers: {
                ...getJudge0Headers(),
                ...options.headers,
            },
            signal: controller.signal,
        })

        const text = await response.text()
        let data: Record<string, unknown>
        try {
            data = text ? (JSON.parse(text) as Record<string, unknown>) : {}
        } catch {
            throw new Error('The code execution service returned an invalid response.')
        }

        if (!response.ok) {
            const errMsg =
                (typeof data.error === 'string' && data.error) ||
                (typeof data.message === 'string' && data.message) ||
                `Code execution service error (${response.status}).`
            throw new Error(errMsg)
        }

        return data
    } finally {
        clearTimeout(timeout)
    }
}

async function executeWithJudge0(
    sourceCode: string,
    testCase: { name: string; input: string; expected: string },
) {
    const submission = (await judge0Request(
        '/submissions?base64_encoded=false&wait=false',
        {
            method: 'POST',
            body: JSON.stringify({
                source_code: sourceCode,
                language_id: PYTHON_LANGUAGE_ID,
                stdin: testCase.input,
                expected_output: `${testCase.expected}\n`,
                cpu_time_limit: 2,
                cpu_extra_time: 1,
                wall_time_limit: 5,
                memory_limit: 128000,
            }),
        },
    )) as { token?: string }

    if (!submission.token) {
        throw new Error('Could not create a code submission.')
    }

    for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 500))

        const result = (await judge0Request(
            `/submissions/${submission.token}?base64_encoded=false&fields=stdout,stderr,compile_output,message,status,time,memory`,
        )) as {
            status?: { id?: number; description?: string }
            stdout?: string
            stderr?: string
            compile_output?: string
            message?: string
            time?: string
            memory?: number
        }

        const statusId = result.status?.id
        if (statusId === 1 || statusId === 2) continue

        return {
            name: testCase.name,
            passed: statusId === 3,
            expected: testCase.expected,
            actual: (result.stdout || '').trim(),
            status: result.status?.description || 'Unknown',
            error:
                result.compile_output ||
                result.stderr ||
                result.message ||
                null,
            time: result.time || null,
            memory: result.memory || null,
        }
    }

    throw new Error('Execution timed out while waiting for Judge0.')
}

async function executeLocallyWithPython(
    sourceCode: string,
    testCase: { name: string; input: string; expected: string },
) {
    // Reject obvious unsafe system/network imports for student sandbox hygiene
    const blockedPattern =
        /\b(import\s+(os|subprocess|socket|shutil|pathlib|http|urllib)|from\s+(os|subprocess|socket|shutil|pathlib|http|urllib)\s+import|__import__\s*\(|eval\s*\(|exec\s*\(|open\s*\()\b/
    if (blockedPattern.test(sourceCode)) {
        return {
            name: testCase.name,
            passed: false,
            expected: testCase.expected,
            actual: '',
            status: 'Restricted Operation',
            error: 'Only pure Python algorithmic code is permitted in the learning sandbox.',
            time: null,
            memory: null,
        }
    }

    const start = performance.now()

    return new Promise<{
        name: string
        passed: boolean
        expected: string
        actual: string
        status: string
        error: string | null
        time: string | null
        memory: number | null
    }>(resolve => {
        const child = execFile(
            'python3',
            ['-I', '-c', sourceCode],
            {
                timeout: 2000,
                maxBuffer: 128 * 1024,
            },
            (error, stdout, stderr) => {
                const elapsedSec = ((performance.now() - start) / 1000).toFixed(3)
                const cleanOut = (stdout || '').trim()
                const cleanErr = (stderr || '').trim()

                if (error) {
                    const execErr = error as NodeJS.ErrnoException & { killed?: boolean }
                    const timedOut = Boolean(execErr.killed) || execErr.signal === 'SIGTERM'
                    resolve({
                        name: testCase.name,
                        passed: false,
                        expected: testCase.expected,
                        actual: cleanOut,
                        status: timedOut ? 'Time Limit Exceeded' : 'Runtime Error',
                        error: timedOut
                            ? 'Execution exceeded 2.0s (check for an infinite loop, e.g. low = mid instead of mid + 1).'
                            : cleanErr || error.message,
                        time: elapsedSec,
                        memory: null,
                    })
                    return
                }

                const passed = cleanOut === testCase.expected
                resolve({
                    name: testCase.name,
                    passed,
                    expected: testCase.expected,
                    actual: cleanOut,
                    status: passed ? 'Accepted' : 'Wrong Answer',
                    error: cleanErr || null,
                    time: elapsedSec,
                    memory: null,
                })
            },
        )

        if (child.stdin) {
            child.stdin.write(testCase.input)
            child.stdin.end()
        }
    })
}

app.get('/api/health', (_req, res) => {
    res.json({
        success: true,
        message: 'Mentora backend is running.',
        tutorMode: process.env.GEMINI_API_KEY ? 'gemini' : 'rubric-engine',
        assistant: assistantStatus(),
        executionProvider:
            process.env.EXECUTION_PROVIDER === 'judge0' ? 'Judge0' : 'Local Python 3',
    })
})

app.post('/api/assistant/chat', (req, res) => {
    void streamAssistant(req, res)
})

app.delete('/api/assistant/session/:id', (req, res) => {
    clearAssistantSession(req.params.id)
    res.json({ success: true })
})

app.get('/api/challenges', (_req, res) => {
    const challengesWithSolutions = CHALLENGES.map(c => ({
        ...c,
        traceSteps: buildWorkedSolution(c).steps,
    }))

    res.json({
        success: true,
        challenges: challengesWithSolutions,
        conceptCard: CONCEPT_CARD,
        systemPrompt: MENTORA_SYSTEM_PROMPT,
    })
})

app.get('/api/challenge', (_req, res) => {
    res.json({
        success: true,
        challenge: CHALLENGES[0],
        conceptCard: CONCEPT_CARD,
    })
})

app.post('/api/tutor/session', (req, res) => {
    const challengeId =
        typeof req.body?.challengeId === 'string' ? req.body.challengeId : undefined
    const session = createSession(challengeId)
    res.json({ success: true, session })
})

app.get('/api/tutor/session/:id', (req, res) => {
    const session = getSession(req.params.id)
    if (!session) {
        return res.status(404).json({ success: false, message: 'Session not found.' })
    }
    res.json({ success: true, session })
})

app.post('/api/tutor/respond', async (req, res) => {
    const { sessionId, message, action } = req.body || {}

    if (typeof sessionId !== 'string' || !sessionId) {
        return res.status(400).json({
            success: false,
            message: 'A valid sessionId is required.',
        })
    }

    const mode = action === 'request_hint' ? 'request_hint' : 'explain'

    if (mode === 'explain' && (typeof message !== 'string' || !message.trim())) {
        return res.status(400).json({
            success: false,
            message: 'Please write your explanation before submitting.',
        })
    }

    try {
        const session = await processStudentInput(sessionId, message || '', mode)
        return res.json({ success: true, session })
    } catch (error) {
        const message =
            error instanceof Error ? error.message : 'Unable to process response.'
        const missing = /session not found/i.test(message)
        return res.status(missing ? 404 : 400).json({
            success: false,
            message,
        })
    }
})

app.post('/api/execute', async (req, res) => {
    const sourceCode = req.body?.sourceCode
    const challengeId = req.body?.challengeId

    if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Please write your Python code before running it.',
        })
    }

    if (sourceCode.length > 12000) {
        return res.status(400).json({
            success: false,
            message: 'Your code is too long. Maximum allowed: 12,000 characters.',
        })
    }

    const challenge =
        CHALLENGES.find(c => c.id === challengeId) || CHALLENGES[0]
    const useJudge0 = process.env.EXECUTION_PROVIDER === 'judge0'

    try {
        const results = []
        for (const testCase of challenge.testCases) {
            const result = useJudge0
                ? await executeWithJudge0(sourceCode, testCase)
                : await executeLocallyWithPython(sourceCode, testCase)
            results.push(result)
        }

        const passed = results.filter(result => result.passed).length
        const total = results.length

        res.json({
            success: true,
            passed,
            total,
            allPassed: passed === total,
            provider: useJudge0 ? 'Judge0' : 'Python 3 Sandbox',
            feedback:
                passed === total
                    ? 'Excellent! Your Binary Search solution passed every test case.'
                    : `${passed} of ${total} test cases passed. Review your boundary updates and loop condition.`,
            results,
        })
    } catch (error) {
        console.error('Code execution error:', error)

        res.status(502).json({
            success: false,
            message:
                error instanceof Error
                    ? error.message
                    : 'Unable to execute your code right now.',
        })
    }
})

app.listen(PORT, () => {
    console.log(`Mentora backend running at http://localhost:${PORT}`)
    console.log(
        `Tutor mode: ${process.env.GEMINI_API_KEY ? `Gemini ${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'} + Rubric Guard` : 'Deterministic Rubric Engine'}`,
    )
    console.log(
        `Execution provider: ${process.env.EXECUTION_PROVIDER === 'judge0' ? JUDGE0_URL : 'Local Python 3 Sandbox'}`,
    )
})

// Keep execFileAsync referenced cleanly if needed in future utilities
void execFileAsync
