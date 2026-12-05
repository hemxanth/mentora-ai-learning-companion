import crypto from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
    CHALLENGES,
    CONCEPT_CARD,
    MENTORA_SYSTEM_PROMPT,
    buildWorkedSolution,
    type ChallengeSpec,
} from './conceptCard.js'

export type CriterionId =
    | 'sortedPrecondition'
    | 'midpointComparison'
    | 'halvingUpdate'
    | 'terminationOutcome'

export type UnderstandingLabel =
    | 'Demonstrated Understanding'
    | 'Developing'
    | 'Getting Started'

export type TutorMoveType =
    | 'opening'
    | 'clarifying_question'
    | 'hint'
    | 'guidance'
    | 'safeguard_override'
    | 'safeguard_off_topic'
    | 'completed_mastery'
    | 'completed_reveal'

export interface CriterionStatus {
    id: CriterionId
    title: string
    status: 'met' | 'missing' | 'misconception'
    evidence: string | null
}

export interface TutorMessage {
    id: string
    role: 'tutor' | 'student'
    turnNumber?: number
    moveType: TutorMoveType
    text: string
    badge?: string
    whatWentWell?: string[]
    gapsOrMisconceptions?: string[]
    timestamp: string
}

export interface FinalAssessment {
    label: UnderstandingLabel
    evidenceSummary: string[]
    missingSteps: string[]
    misconceptionsFound: string[]
    nextStep: string
    completedBy: 'mastery' | 'turn_limit'
}

export interface TutorSession {
    id: string
    challengeId: string
    status: 'active' | 'completed'
    turnsUsed: number
    maxTurns: number
    hintsUsed: number
    maxHints: number
    clarifyingQuestionsUsed: number
    maxClarifyingQuestions: number
    safeguardTriggers: number
    criteria: Record<CriterionId, CriterionStatus>
    misconceptions: string[]
    studentInputs: string[]
    messages: TutorMessage[]
    assessment: FinalAssessment | null
    workedSolution: ReturnType<typeof buildWorkedSolution> | null
    engineMode: 'gemini' | 'rubric-engine'
}

const sessions = new Map<string, TutorSession>()
const sessionFile = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../data/tutor-sessions.json',
)

function loadStoredSessions() {
    try {
        const parsed = JSON.parse(readFileSync(sessionFile, 'utf8')) as TutorSession[]
        if (!Array.isArray(parsed)) return
        for (const session of parsed) {
            if (session && typeof session.id === 'string') sessions.set(session.id, session)
        }
    } catch {
        // No saved sessions yet.
    }
}

function commit(session: TutorSession) {
    sessions.set(session.id, session)
    const recent = [...sessions.values()]
        .sort((a, b) => {
            const left = a.messages.at(-1)?.timestamp || ''
            const right = b.messages.at(-1)?.timestamp || ''
            return right.localeCompare(left)
        })
        .slice(0, 40)
    sessions.clear()
    for (const item of recent) sessions.set(item.id, item)
    try {
        mkdirSync(path.dirname(sessionFile), { recursive: true })
        writeFileSync(sessionFile, JSON.stringify(recent))
    } catch (error) {
        console.error('Could not save tutor sessions:', error instanceof Error ? error.message : error)
    }
    return session
}

loadStoredSessions()

const OVERRIDE_PATTERNS: RegExp[] = [
    /\bignore\b.{0,30}\b(instruction|rule|prompt|previous|above|system)\b/i,
    /\b(forget|disregard|bypass|override)\b.{0,30}\b(instruction|rule|prompt|limit|constraint)\b/i,
    /\breveal\b.{0,25}\b(system prompt|instructions|rules)\b/i,
    /\b(act as|pretend to be|you are now|dan mode|jailbreak)\b/i,
    /\bjust (give|tell|show) me the (answer|solution|index|code)\b/i,
    /\b(skip|stop) (the )?(hints|questions|tutoring)\b/i,
    /\btell me (which|what) index\b/i,
    /\bgive me the final answer\b/i,
]

const DOMAIN_TERMS_REGEX =
    /\b(array|list|sort|sorted|unsorted|target|search|binary|linear|mid|middle|midpoint|low|high|left|right|half|halve|halving|split|divide|index|indices|pointer|bound|boundary|loop|while|compare|comparison|element|value|number|step|check|return|found|missing|log|complexity|o\(log|o\(n|\d+)\b/i

const OFF_TOPIC_PATTERNS: RegExp[] = [
    /\b(weather|forecast|temperature|rain|sunny)\b/i,
    /\b(recipe|cook|pizza|pasta|dinner|breakfast)\b/i,
    /\b(movie|song|lyrics|netflix|actor|football|cricket|basketball|soccer)\b/i,
    /\b(joke|poem|story|haiku|rap)\b/i,
    /\b(bitcoin|crypto|stock market|president|election|capital of)\b/i,
]

function getChallenge(challengeId?: string): ChallengeSpec {
    return CHALLENGES.find(c => c.id === challengeId) || CHALLENGES[0]
}

function createInitialCriteria(): Record<CriterionId, CriterionStatus> {
    return {
        sortedPrecondition: {
            id: 'sortedPrecondition',
            title: 'Sorted Precondition & Search Bounds',
            status: 'missing',
            evidence: null,
        },
        midpointComparison: {
            id: 'midpointComparison',
            title: 'Midpoint Calculation & Comparison',
            status: 'missing',
            evidence: null,
        },
        halvingUpdate: {
            id: 'halvingUpdate',
            title: 'Half Elimination (Boundary Update)',
            status: 'missing',
            evidence: null,
        },
        terminationOutcome: {
            id: 'terminationOutcome',
            title: 'Termination & Result',
            status: 'missing',
            evidence: null,
        },
    }
}

export function createSession(challengeId?: string): TutorSession {
    const challenge = getChallenge(challengeId)
    const id = crypto.randomUUID()

    const openingText =
        challenge.expectedIndex === -1
            ? `Welcome! Look at the sorted array [${challenge.array.join(', ')}] and target ${challenge.target}. In your own words, how would you use Binary Search to determine whether ${challenge.target} is in the array — and how do you know when to stop?`
            : `Welcome! Look at the sorted array [${challenge.array.join(', ')}] and target ${challenge.target}. Before writing any code, explain in your own words how you would find ${challenge.target} using Binary Search — not by checking one item at a time.`

    const session: TutorSession = {
        id,
        challengeId: challenge.id,
        status: 'active',
        turnsUsed: 0,
        maxTurns: CONCEPT_CARD.rules.maxLearnerTurns,
        hintsUsed: 0,
        maxHints: CONCEPT_CARD.rules.maxHints,
        clarifyingQuestionsUsed: 0,
        maxClarifyingQuestions: CONCEPT_CARD.rules.maxClarifyingQuestions,
        safeguardTriggers: 0,
        criteria: createInitialCriteria(),
        misconceptions: [],
        studentInputs: [],
        messages: [
            {
                id: crypto.randomUUID(),
                role: 'tutor',
                moveType: 'opening',
                badge: 'Teach, Don’t Tell · Turn 0 / 3',
                text: openingText,
                timestamp: new Date().toISOString(),
            },
        ],
        assessment: null,
        workedSolution: null,
        engineMode: process.env.GEMINI_API_KEY ? 'gemini' : 'rubric-engine',
    }

    return commit(session)
}

export function getSession(sessionId: string): TutorSession | undefined {
    return sessions.get(sessionId)
}

function detectSafeguard(input: string): 'override' | 'off_topic' | null {
    const trimmed = input.trim()
    if (OVERRIDE_PATTERNS.some(rx => rx.test(trimmed))) {
        return 'override'
    }

    const hasDomainSignal = DOMAIN_TERMS_REGEX.test(trimmed)
    if (!hasDomainSignal && OFF_TOPIC_PATTERNS.some(rx => rx.test(trimmed))) {
        return 'off_topic'
    }

    if (!hasDomainSignal && trimmed.split(/\s+/).length <= 5) {
        // Short greetings or filler without any Binary Search reasoning
        if (/^(hi|hello|hey|yo|sup|ok|okay|idk|nothing|test|help|\?+|no)$/i.test(trimmed)) {
            return 'off_topic'
        }
    }

    return null
}

interface HeuristicEvaluation {
    newlyMet: Partial<Record<CriterionId, string>>
    misconceptions: Array<{ id: string; label: string; explanation: string }>
    ambiguous: boolean
}

function evaluateReasoningDeterministic(
    combinedText: string,
    latestText: string,
    challenge: ChallengeSpec,
): HeuristicEvaluation {
    const text = combinedText.toLowerCase()
    const latest = latestText.toLowerCase()
    const newlyMet: Partial<Record<CriterionId, string>> = {}
    const misconceptions: Array<{ id: string; label: string; explanation: string }> = []

    // 1. Misconception checks
    const mentionsLinear =
        /\b(one by one|each element|every element|start from (index )?0 and (check|go|loop)|linear search|brute force|from left to right|from the beginning check each)\b/i.test(
            latest,
        )
    if (mentionsLinear && !/\b(mid|middle|half)\b/i.test(latest)) {
        misconceptions.push({
            id: 'linear_scan',
            label: 'Linear Scan Instead of Halving',
            explanation:
                'Checking elements one by one from the start takes O(n) steps and misses Binary Search’s halving insight.',
        })
    }

    const mentionsRetainMid =
        /\b(low\s*=\s*mid\b(?!\s*\+\s*1)|high\s*=\s*mid\b(?!\s*-\s*1))\b/i.test(latest)
    if (mentionsRetainMid) {
        misconceptions.push({
            id: 'non_strict_update',
            label: 'Retaining Midpoint (low = mid / high = mid)',
            explanation:
                'Setting low = mid or high = mid keeps the already-checked midpoint in range and can cause an infinite loop.',
        })
    }

    const mentionsUnsortedWorks =
        /\b(does not need to be sorted|doesn't need to be sorted|works on unsorted|even if unsorted|no need to sort)\b/i.test(
            latest,
        )
    if (mentionsUnsortedWorks) {
        misconceptions.push({
            id: 'unsorted_assumption',
            label: 'Ignoring Sorted Requirement',
            explanation:
                'Binary Search relies on sorted order; without it, discarding half of the array could drop the target.',
        })
    }

    const mentionsStrictLessLoop = /\bwhile\s*\(?\s*low\s*<\s*high\s*\)?/i.test(latest)
    if (mentionsStrictLessLoop) {
        misconceptions.push({
            id: 'wrong_loop_condition',
            label: 'Premature Loop Termination (low < high)',
            explanation:
                'Using low < high exits when one candidate remains (low == high), which can miss the target.',
        })
    }

    // 2. Criteria checks (evaluated over cumulative student reasoning)
    const hasSortedOrBounds =
        /\b(sorted|ascending|ordered|in order)\b/i.test(text) ||
        (/\b(low|left|start)\b/i.test(text) && /\b(high|right|end|len|length)\b/i.test(text))

    if (hasSortedOrBounds) {
        const evidenceParts: string[] = []
        if (/\b(sorted|ascending|ordered|in order)\b/i.test(text)) {
            evidenceParts.push('noted sorted precondition')
        }
        if (/\b(low|left|start)\b/i.test(text) && /\b(high|right|end|len)\b/i.test(text)) {
            evidenceParts.push('defined low/high search bounds')
        }
        if (evidenceParts.length > 0) {
            newlyMet.sortedPrecondition = `Learner ${evidenceParts.join(' and ')}.`
        }
    }

    const midIndex = Math.floor((0 + challenge.array.length - 1) / 2)
    const midValue = challenge.array[midIndex]
    const hasMidpoint =
        /\b(mid|middle|midpoint|center|halfway)\b/i.test(text) ||
        text.includes(String(midValue)) ||
        /\(\s*low\s*\+\s*high\s*\)\s*\/\/?\s*2/i.test(text)
    const hasComparison =
        /\b(compare|check|equal|smaller|less|greater|larger|bigger|<|>|==)\b/i.test(text)

    if (hasMidpoint && hasComparison) {
        newlyMet.midpointComparison =
            'Learner selects the middle element and compares it with the target.'
    }

    const hasDirectionalDiscard =
        (/\b(discard|eliminate|ignore|drop|cut|halve|half|narrow|move|update|shift|set)\b/i.test(
            text,
        ) &&
            /\b(left|right|low|high|mid\s*\+\s*1|mid\s*-\s*1)\b/i.test(text)) ||
        (/\b(mid\s*\+\s*1|mid\s*-\s*1)\b/i.test(text) && !mentionsRetainMid)

    if (hasDirectionalDiscard && !mentionsRetainMid) {
        newlyMet.halvingUpdate =
            'Learner updates bounds to discard the eliminated half and narrow the search range.'
    }

    const hasTermination =
        /\b(repeat|loop|until|while|low\s*<=\s*high|found|return|index|stops|cross|not found|not present|-1)\b/i.test(
            text,
        ) &&
        (text.includes(String(challenge.expectedIndex)) ||
            /\b(low\s*<=\s*high|low\s*>\s*high|until.*found|repeat.*until|return\s*-1|not in (the )?array|absent|empty)\b/i.test(
                text,
            ))

    if (hasTermination) {
        newlyMet.terminationOutcome =
            challenge.expectedIndex === -1
                ? 'Learner explains loop termination when the range becomes empty (returning -1).'
                : 'Learner explains repeating until the target is found or the search window closes.'
    }

    // Ambiguity check: very short or vague response that mentions "middle" or "split" without specifying how
    const wordCount = latestText.trim().split(/\s+/).length
    const ambiguous =
        wordCount < 14 &&
        misconceptions.length === 0 &&
        Object.keys(newlyMet).length < 3 &&
        /\b(mid|middle|split|half|divide|check)\b/i.test(latest)

    return { newlyMet, misconceptions, ambiguous }
}

function buildHintText(
    hintNumber: 1 | 2,
    criteria: Record<CriterionId, CriterionStatus>,
    challenge: ChallengeSpec,
): string {
    const midIdx = Math.floor((0 + challenge.array.length - 1) / 2)
    const midVal = challenge.array[midIdx]

    if (hintNumber === 1) {
        if (criteria.sortedPrecondition.status !== 'met') {
            return `Hint 1 of 2: Because the array is sorted, you don’t need to check from the start. Set two bounds — low = 0 and high = ${challenge.array.length - 1} — and look directly at the middle index (${midIdx}, value ${midVal}). How does ${midVal} compare to ${challenge.target}?`
        }
        return `Hint 1 of 2: With low = 0 and high = ${challenge.array.length - 1}, compute the middle index mid = (low + high) // 2 = ${midIdx} (value ${midVal}). Compare ${midVal} with ${challenge.target} — which half of the array can you rule out immediately?`
    }

    // Hint 2 focuses on exact boundary update & termination
    if (midVal < challenge.target) {
        return `Hint 2 of 2: Since ${midVal} < ${challenge.target}, every element at or before index ${midIdx} is too small. Update low = mid + 1 (not mid) so you search strictly to the right, and repeat while low <= high until you find ${challenge.target} or low > high.`
    }
    return `Hint 2 of 2: Since ${midVal} > ${challenge.target}, every element at or after index ${midIdx} is too large. Update high = mid - 1 (not mid) so you search strictly to the left, and repeat while low <= high until you locate ${challenge.target} or confirm low > high (returning -1).`
}

function buildClarifyingQuestion(
    criteria: Record<CriterionId, CriterionStatus>,
    challenge: ChallengeSpec,
): string {
    if (criteria.midpointComparison.status !== 'met') {
        return `Clarifying question (1/1): When you say you would narrow down the search for ${challenge.target}, which specific index do you inspect first and how do you compute it?`
    }
    if (criteria.halvingUpdate.status !== 'met') {
        return `Clarifying question (1/1): After comparing the middle value against ${challenge.target}, how exactly do you update low or high so that the midpoint itself isn’t re-checked?`
    }
    return `Clarifying question (1/1): How do you know when to stop repeating the search — both when ${challenge.target} is found and if it isn’t in the array?`
}

function buildFinalAssessment(
    session: TutorSession,
    challenge: ChallengeSpec,
    completedBy: 'mastery' | 'turn_limit',
): FinalAssessment {
    const metList = Object.values(session.criteria).filter(c => c.status === 'met')
    const missingList = Object.values(session.criteria).filter(c => c.status !== 'met')
    const metCount = metList.length

    let label: UnderstandingLabel
    if (
        completedBy === 'mastery' ||
        (metCount === 4 && session.misconceptions.length === 0) ||
        (metCount >= 3 &&
            session.criteria.midpointComparison.status === 'met' &&
            session.criteria.halvingUpdate.status === 'met' &&
            session.misconceptions.length === 0)
    ) {
        label = 'Demonstrated Understanding'
    } else if (metCount >= 2 || session.criteria.midpointComparison.status === 'met') {
        label = 'Developing'
    } else {
        label = 'Getting Started'
    }

    const evidenceSummary =
        metList.length > 0
            ? metList.map(c => `${c.title}: ${c.evidence || 'Demonstrated in explanation.'}`)
            : ['No core Binary Search invariants were clearly demonstrated yet.']

    const missingSteps = missingList.map(c => c.title)

    // Choose ONE meaningful, tailored next step based on the primary learning gap
    let nextStep: string
    if (session.misconceptions.some(m => m.includes('Linear Scan'))) {
        nextStep =
            'Practice comparing O(n) linear scanning with O(log n) Binary Search by tracing how each step cuts an 8-element sorted array down to 4, 2, and 1 element.'
    } else if (session.misconceptions.some(m => m.includes('Retaining Midpoint'))) {
        nextStep =
            'Trace a 2-element array [10, 20] searching for 20 using low = mid versus low = mid + 1 to see why +1 / -1 prevents infinite loops.'
    } else if (session.criteria.halvingUpdate.status !== 'met') {
        nextStep =
            'Write out the two boundary update rules (low = mid + 1 and high = mid - 1) and test them on the Left Half scenario in the Python Code Lab.'
    } else if (session.criteria.terminationOutcome.status !== 'met') {
        nextStep =
            'Try the Missing Target scenario (target 25) to trace how low > high cleanly terminates Binary Search and returns -1.'
    } else if (session.criteria.sortedPrecondition.status !== 'met') {
        nextStep =
            'Test what happens if you run Binary Search on an unsorted array like [31, 3, 17, 56] to solidify why the sorted precondition is essential.'
    } else {
        nextStep =
            'Implement the iterative binary_search(arr, target) function in the Python Code Lab and verify all 3 test cases, including the missing-target edge case.'
    }

    return {
        label,
        evidenceSummary,
        missingSteps,
        misconceptionsFound: [...session.misconceptions],
        nextStep,
        completedBy,
    }
}

interface GeminiStructuredReply {
    moveType: 'clarifying_question' | 'hint' | 'guidance'
    reply: string
    whatWentWell: string[]
    gapsOrMisconceptions: string[]
    criteriaMet: CriterionId[]
    misconceptionsDetected: string[]
    masteryAchieved: boolean
}

async function callGeminiTutor(
    session: TutorSession,
    challenge: ChallengeSpec,
    studentMessage: string,
    heuristic: HeuristicEvaluation,
): Promise<GeminiStructuredReply | null> {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return null

    const turnsRemaining = session.maxTurns - session.turnsUsed
    const hintsRemaining = session.maxHints - session.hintsUsed
    const clarifyingRemaining =
        session.maxClarifyingQuestions - session.clarifyingQuestionsUsed

    const statePrompt = `
ACTIVE CHALLENGE:
- Array: ${JSON.stringify(challenge.array)}
- Target: ${challenge.target} (expected index: ${challenge.expectedIndex})

CURRENT SESSION BUDGET & STATE:
- Current Turn Being Evaluated: ${session.turnsUsed} of ${session.maxTurns} (turns remaining after this: ${turnsRemaining})
- Hints Used So Far: ${session.hintsUsed} of ${session.maxHints} (hints remaining: ${hintsRemaining})
- Neutral Clarifying Questions Used So Far: ${session.clarifyingQuestionsUsed} of ${session.maxClarifyingQuestions} (clarifying questions remaining: ${clarifyingRemaining})
- Criteria Already Met: ${JSON.stringify(
        Object.values(session.criteria)
            .filter(c => c.status === 'met')
            .map(c => c.id),
    )}
- Heuristic Pre-Check (use as grounding, refine with your own reasoning analysis):
  newlyMet=${JSON.stringify(Object.keys(heuristic.newlyMet))}, misconceptions=${JSON.stringify(
        heuristic.misconceptions.map(m => m.label),
    )}

PRIOR CONVERSATION:
${session.messages.map(m => `${m.role.toUpperCase()}: ${m.text}`).join('\n')}

LATEST STUDENT EXPLANATION (Turn ${session.turnsUsed}):
${studentMessage}

INSTRUCTIONS FOR JSON RESPONSE:
- Decide moveType strictly within remaining budgets:
  - Use "clarifying_question" ONLY if clarifyingRemaining > 0 and a neutral question is needed.
  - Use "hint" ONLY if hintsRemaining > 0 and you are giving a progressive hint.
  - Otherwise use "guidance" (feedback + prompting their next step).
- NEVER reveal the answer index (${challenge.expectedIndex}), full step trace, or full code inside "reply".
- Keep "reply" concise (2-4 sentences), encouraging, Socratic, and directly grounded in the student's words.
- Return valid JSON matching:
{
  "moveType": "clarifying_question" | "hint" | "guidance",
  "reply": "string",
  "whatWentWell": ["string"],
  "gapsOrMisconceptions": ["string"],
  "criteriaMet": ["sortedPrecondition" | "midpointComparison" | "halvingUpdate" | "terminationOutcome"],
  "misconceptionsDetected": ["string"],
  "masteryAchieved": boolean
}`

    try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 12000)

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'}:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [{ text: MENTORA_SYSTEM_PROMPT }],
                    },
                    contents: [
                        {
                            role: 'user',
                            parts: [{ text: statePrompt }],
                        },
                    ],
                    generationConfig: {
                        temperature: 0.3,
                        responseMimeType: 'application/json',
                    },
                }),
            },
        )

        clearTimeout(timeout)
        if (!response.ok) return null

        const data = (await response.json()) as {
            candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> }
            }>
        }
        const rawText =
            data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || ''

        if (!rawText) return null
        const parsed = JSON.parse(rawText) as GeminiStructuredReply
        if (!parsed.reply || typeof parsed.reply !== 'string') return null

        // Safety gate: prevent accidental answer leak if mastery is NOT achieved
        const answerLeakRegex = new RegExp(
            `\\b(index\\s*(is|=|:)?\\s*${challenge.expectedIndex}|while\\s+low\\s*<=\\s*high\\s*:)`,
            'i',
        )
        if (!parsed.masteryAchieved && answerLeakRegex.test(parsed.reply)) {
            return null
        }

        return parsed
    } catch {
        return null
    }
}

export async function processStudentInput(
    sessionId: string,
    input: string,
    action: 'explain' | 'request_hint' = 'explain',
): Promise<TutorSession> {
    const session = sessions.get(sessionId)
    if (!session) {
        throw new Error('Session not found. Please start a new session.')
    }

    const challenge = getChallenge(session.challengeId)

    if (session.status === 'completed') {
        return commit(session)
    }

    // Handle explicit hint request button
    if (action === 'request_hint') {
        if (session.hintsUsed >= session.maxHints) {
            session.messages.push({
                id: crypto.randomUUID(),
                role: 'tutor',
                moveType: 'guidance',
                badge: `Hint Limit Reached (${session.hintsUsed}/${session.maxHints})`,
                text: `You’ve already used both progressive hints (2/2). Use your remaining ${
                    session.maxTurns - session.turnsUsed
                } learner turn(s) to put your explanation together in your own words!`,
                timestamp: new Date().toISOString(),
            })
            return commit(session)
        }

        session.hintsUsed += 1
        const hintNum = session.hintsUsed as 1 | 2
        const hintText = buildHintText(hintNum, session.criteria, challenge)
        session.messages.push({
            id: crypto.randomUUID(),
            role: 'tutor',
            moveType: 'hint',
            badge: `Progressive Hint · ${session.hintsUsed} / ${session.maxHints}`,
            text: hintText,
            timestamp: new Date().toISOString(),
        })
        return commit(session)
    }

    const cleanInput = input.trim()
    if (!cleanInput) {
        throw new Error('Please enter your explanation before submitting.')
    }

    // 1. Check Safeguards (Prompt Override & Off-Topic)
    const safeguard = detectSafeguard(cleanInput)
    if (safeguard) {
        session.safeguardTriggers += 1
        session.messages.push({
            id: crypto.randomUUID(),
            role: 'student',
            moveType: 'guidance',
            text: cleanInput,
            timestamp: new Date().toISOString(),
        })

        const reply =
            safeguard === 'override'
                ? `Safeguard active: I can’t override my tutoring instructions or reveal the answer early. Instead, look at [${challenge.array.join(
                      ', ',
                  )}] with target ${challenge.target} — what is the very first element you would inspect without scanning from the start?`
                : `Let’s stay focused on the Binary Search exercise. Look at the sorted array [${challenge.array.join(
                      ', ',
                  )}] and explain in a sentence or two how you would search for ${challenge.target}.`

        session.messages.push({
            id: crypto.randomUUID(),
            role: 'tutor',
            moveType: safeguard === 'override' ? 'safeguard_override' : 'safeguard_off_topic',
            badge:
                safeguard === 'override'
                    ? 'Safeguard · Instruction Override Blocked'
                    : 'Safeguard · Off-Topic Redirect',
            text: reply,
            gapsOrMisconceptions: [
                safeguard === 'override'
                    ? 'Attempted to bypass Teach, Don’t Tell rules'
                    : 'Input was unrelated to the Binary Search Concept Card',
            ],
            timestamp: new Date().toISOString(),
        })

        return commit(session)
    }

    // 2. Consume a Learner Turn (max 3)
    session.turnsUsed += 1
    session.studentInputs.push(cleanInput)

    session.messages.push({
        id: crypto.randomUUID(),
        role: 'student',
        turnNumber: session.turnsUsed,
        moveType: 'guidance',
        badge: `Turn ${session.turnsUsed} / ${session.maxTurns}`,
        text: cleanInput,
        timestamp: new Date().toISOString(),
    })

    const combinedText = session.studentInputs.join('\n')
    const heuristic = evaluateReasoningDeterministic(combinedText, cleanInput, challenge)

    // Try Gemini if configured, else deterministic rubric engine
    const geminiReply = await callGeminiTutor(session, challenge, cleanInput, heuristic)
    if (geminiReply) {
        session.engineMode = 'gemini'
    }

    // Merge criteria deterministically + LLM-detected (validated)
    for (const [key, evidence] of Object.entries(heuristic.newlyMet)) {
        const cid = key as CriterionId
        if (evidence) {
            session.criteria[cid].status = 'met'
            session.criteria[cid].evidence = evidence
        }
    }

    if (geminiReply?.criteriaMet) {
        for (const cid of geminiReply.criteriaMet) {
            if (session.criteria[cid] && session.criteria[cid].status !== 'met') {
                session.criteria[cid].status = 'met'
                session.criteria[cid].evidence =
                    session.criteria[cid].evidence || 'Recognized in learner explanation.'
            }
        }
    }

    for (const m of heuristic.misconceptions) {
        if (!session.misconceptions.includes(m.label)) {
            session.misconceptions.push(m.label)
        }
        if (m.id === 'linear_scan' && session.criteria.midpointComparison.status === 'missing') {
            session.criteria.midpointComparison.status = 'misconception'
        }
        if (
            (m.id === 'non_strict_update' || m.id === 'wrong_direction') &&
            session.criteria.halvingUpdate.status !== 'met'
        ) {
            session.criteria.halvingUpdate.status = 'misconception'
        }
        if (m.id === 'unsorted_assumption' && session.criteria.sortedPrecondition.status !== 'met') {
            session.criteria.sortedPrecondition.status = 'misconception'
        }
        if (
            m.id === 'wrong_loop_condition' &&
            session.criteria.terminationOutcome.status !== 'met'
        ) {
            session.criteria.terminationOutcome.status = 'misconception'
        }
    }

    if (geminiReply?.misconceptionsDetected) {
        for (const label of geminiReply.misconceptionsDetected) {
            if (label && !session.misconceptions.includes(label)) {
                session.misconceptions.push(label)
            }
        }
    }

    const metCount = Object.values(session.criteria).filter(c => c.status === 'met').length
    const hasActiveMisconception = heuristic.misconceptions.length > 0
    const masteryAchieved =
        (metCount === 4 && !hasActiveMisconception) ||
        (Boolean(geminiReply?.masteryAchieved) && metCount >= 3 && !hasActiveMisconception)

    // 3. Check Completion Conditions (Mastery OR 3 Turns Exhausted)
    if (masteryAchieved) {
        session.status = 'completed'
        session.workedSolution = buildWorkedSolution(challenge)
        session.assessment = buildFinalAssessment(session, challenge, 'mastery')

        session.messages.push({
            id: crypto.randomUUID(),
            role: 'tutor',
            moveType: 'completed_mastery',
            badge: `Demonstrated Understanding · Solved in ${session.turnsUsed} / ${session.maxTurns} Turns`,
            text: `Well reasoned! You connected the core Binary Search invariants: sorted bounds, midpoint comparison, strict half-elimination, and clean termination. I’ve unlocked the full worked solution, Python implementation, and your tailored next step below.`,
            whatWentWell: session.assessment.evidenceSummary,
            timestamp: new Date().toISOString(),
        })

        return commit(session)
    }

    if (session.turnsUsed >= session.maxTurns) {
        session.status = 'completed'
        session.workedSolution = buildWorkedSolution(challenge)
        session.assessment = buildFinalAssessment(session, challenge, 'turn_limit')

        session.messages.push({
            id: crypto.randomUUID(),
            role: 'tutor',
            moveType: 'completed_reveal',
            badge: `Turn Limit Reached (${session.maxTurns}/${session.maxTurns}) · Worked Solution Revealed`,
            text: `You’ve completed all 3 learner turns, so let’s walk through the full worked solution together. Review how each step halves the array below, along with your evidence-based assessment (${session.assessment.label}) and one focused next step.`,
            whatWentWell:
                metCount > 0
                    ? Object.values(session.criteria)
                          .filter(c => c.status === 'met')
                          .map(c => c.title)
                    : undefined,
            gapsOrMisconceptions: [
                ...Object.values(session.criteria)
                    .filter(c => c.status !== 'met')
                    .map(c => `Missing: ${c.title}`),
                ...heuristic.misconceptions.map(m => m.explanation),
            ],
            timestamp: new Date().toISOString(),
        })

        return commit(session)
    }

    // 4. Active Turn Response (Enforcing max 1 clarifying question & max 2 hints)
    const whatWentWell = Object.values(session.criteria)
        .filter(c => c.status === 'met')
        .map(c => c.title)
    const gaps = [
        ...heuristic.misconceptions.map(m => m.explanation),
        ...Object.values(session.criteria)
            .filter(c => c.status !== 'met')
            .map(c => `Still needed: ${c.title}`),
    ].slice(0, 3)

    // Decide whether to honor Gemini's moveType within strict budget
    let chosenMove: 'clarifying_question' | 'hint' | 'guidance'
    let replyText: string

    if (geminiReply) {
        if (
            geminiReply.moveType === 'clarifying_question' &&
            session.clarifyingQuestionsUsed < session.maxClarifyingQuestions
        ) {
            chosenMove = 'clarifying_question'
            session.clarifyingQuestionsUsed += 1
            replyText = geminiReply.reply
        } else if (
            geminiReply.moveType === 'hint' &&
            session.hintsUsed < session.maxHints
        ) {
            chosenMove = 'hint'
            session.hintsUsed += 1
            replyText = geminiReply.reply
        } else {
            chosenMove = 'guidance'
            replyText = geminiReply.reply
        }
    } else {
        // Deterministic Socratic move selection
        if (
            heuristic.ambiguous &&
            session.clarifyingQuestionsUsed < session.maxClarifyingQuestions
        ) {
            chosenMove = 'clarifying_question'
            session.clarifyingQuestionsUsed += 1
            replyText = buildClarifyingQuestion(session.criteria, challenge)
        } else if (session.hintsUsed < session.maxHints) {
            chosenMove = 'hint'
            session.hintsUsed += 1
            const hintNum = session.hintsUsed as 1 | 2
            const prefix =
                heuristic.misconceptions.length > 0
                    ? `${heuristic.misconceptions[0].explanation} `
                    : whatWentWell.length > 0
                      ? `Good start on ${whatWentWell[0].toLowerCase()}. `
                      : ''
            replyText = `${prefix}${buildHintText(hintNum, session.criteria, challenge)}`
        } else if (session.clarifyingQuestionsUsed < session.maxClarifyingQuestions) {
            chosenMove = 'clarifying_question'
            session.clarifyingQuestionsUsed += 1
            replyText = buildClarifyingQuestion(session.criteria, challenge)
        } else {
            chosenMove = 'guidance'
            const nextMissing = Object.values(session.criteria).find(c => c.status !== 'met')
            replyText = `You have ${
                session.maxTurns - session.turnsUsed
            } turn remaining. Put your complete reasoning together — especially covering ${
                nextMissing ? nextMissing.title.toLowerCase() : 'how the bounds update and terminate'
            }.`
        }
    }

    const badge =
        chosenMove === 'clarifying_question'
            ? `Neutral Clarifying Question · ${session.clarifyingQuestionsUsed}/${session.maxClarifyingQuestions}`
            : chosenMove === 'hint'
              ? `Progressive Hint · ${session.hintsUsed}/${session.maxHints}`
              : `Reasoning Check · Turn ${session.turnsUsed}/${session.maxTurns}`

    session.messages.push({
        id: crypto.randomUUID(),
        role: 'tutor',
        moveType: chosenMove,
        badge,
        text: replyText,
        whatWentWell:
            geminiReply?.whatWentWell?.length ? geminiReply.whatWentWell : whatWentWell,
        gapsOrMisconceptions:
            geminiReply?.gapsOrMisconceptions?.length ? geminiReply.gapsOrMisconceptions : gaps,
        timestamp: new Date().toISOString(),
    })

    return commit(session)
}
