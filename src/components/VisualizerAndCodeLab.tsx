import { useEffect, useState } from 'react'
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Code2,
    Play,
    RotateCcw,
    Sparkles,
    Terminal,
    XCircle,
} from 'lucide-react'
import type { ChallengeSpec, ExecutionResult } from '../types'

interface VisualizerAndCodeLabProps {
    challenge: ChallengeSpec | undefined
    initialCode?: string
}

const REFERENCE_SOLUTION = `n = int(input())
arr = list(map(int, input().split()))
target = int(input())

def binary_search(arr, target):
    low = 0
    high = len(arr) - 1

    while low <= high:
        mid = (low + high) // 2

        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1

    return -1

print(binary_search(arr, target))
`

export function VisualizerAndCodeLab({
    challenge,
    initialCode,
}: VisualizerAndCodeLabProps) {
    const [stepIdx, setStepIdx] = useState(0)
    const [autoPlay, setAutoPlay] = useState(false)
    const [code, setCode] = useState(initialCode || challenge?.starterCode || '')
    const [running, setRunning] = useState(false)
    const [execError, setExecError] = useState<string | null>(null)
    const [execution, setExecution] = useState<ExecutionResult | null>(null)

    const steps = challenge?.traceSteps || []
    const currentStep = steps[stepIdx]

    useEffect(() => {
        if (!autoPlay || steps.length === 0) return
        const timer = setTimeout(() => {
            setStepIdx(prev => {
                const next = Math.min(prev + 1, steps.length - 1)
                if (next >= steps.length - 1) {
                    setAutoPlay(false)
                }
                return next
            })
        }, 1200)
        return () => clearTimeout(timer)
    }, [autoPlay, stepIdx, steps.length])

    const handleRunCode = async () => {
        if (!code.trim() || running) return
        setRunning(true)
        setExecError(null)

        try {
            const response = await fetch('/api/execute', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sourceCode: code,
                    challengeId: challenge?.id,
                }),
            })

            const data = await response.json()
            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Execution failed.')
            }
            setExecution(data as ExecutionResult)
        } catch (err) {
            setExecError(
                err instanceof Error ? err.message : 'Could not run your Python code.',
            )
        } finally {
            setRunning(false)
        }
    }

    if (!challenge) return null

    return (
        <div className="lab-layout">
            {/* LEFT: STEP-BY-STEP POINTER VISUALIZER */}
            <section className="card-surface visualizer-card">
                <div className="card-top-row">
                    <span className="eyebrow-tag">
                        <Sparkles size={13} /> INTERACTIVE ALGORITHM TRACE
                    </span>
                    <span className="pill-subtle">
                        Step {steps.length > 0 ? stepIdx + 1 : 0} / {steps.length}
                    </span>
                </div>

                <h2 className="serif-heading">{challenge.title}</h2>
                <p className="muted-copy">
                    Watch how <code>low</code>, <code>mid</code>, and <code>high</code> halve the
                    search space for target <strong>{challenge.target}</strong>.
                </p>

                <div className="array-stage">
                    <div className="array-cells">
                        {challenge.array.map((val, idx) => {
                            const isExcluded =
                                currentStep &&
                                (idx < currentStep.low || idx > currentStep.high)
                            const isMid = currentStep && idx === currentStep.mid
                            const isFound =
                                currentStep &&
                                currentStep.comparison === 'equal' &&
                                idx === currentStep.mid

                            let cellClass = 'array-cell'
                            if (isFound) cellClass += ' is-found'
                            else if (isMid) cellClass += ' is-mid'
                            else if (isExcluded) cellClass += ' is-excluded'

                            return (
                                <div className={cellClass} key={`${idx}-${val}`}>
                                    <span className="cell-value">{val}</span>
                                    <span className="cell-index">idx {idx}</span>
                                    {currentStep && idx === currentStep.low && (
                                        <span className="pointer-tag low">L</span>
                                    )}
                                    {currentStep && idx === currentStep.mid && (
                                        <span className="pointer-tag mid">M</span>
                                    )}
                                    {currentStep && idx === currentStep.high && (
                                        <span className="pointer-tag high">H</span>
                                    )}
                                </div>
                            )
                        })}
                    </div>

                    {currentStep && (
                        <>
                            <div className="pointer-readout">
                                <div>
                                    <small>LOW</small>
                                    <strong>{currentStep.low}</strong>
                                </div>
                                <div>
                                    <small>MID = (L + H) // 2</small>
                                    <strong>
                                        {currentStep.mid} (val {currentStep.midValue})
                                    </strong>
                                </div>
                                <div>
                                    <small>HIGH</small>
                                    <strong>{currentStep.high}</strong>
                                </div>
                            </div>
                            <div className="trace-caption">{currentStep.action}</div>
                        </>
                    )}
                </div>

                <div className="visualizer-controls">
                    <button
                        type="button"
                        className="ghost-button"
                        onClick={() => {
                            setAutoPlay(false)
                            setStepIdx(prev => Math.max(0, prev - 1))
                        }}
                        disabled={stepIdx === 0}
                    >
                        <ChevronLeft size={15} /> Back
                    </button>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                            if (stepIdx >= steps.length - 1) setStepIdx(0)
                            setAutoPlay(v => !v)
                        }}
                    >
                        <Play size={14} /> {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>

                    <button
                        type="button"
                        className="ghost-button"
                        onClick={() => {
                            setAutoPlay(false)
                            setStepIdx(prev => Math.min(steps.length - 1, prev + 1))
                        }}
                        disabled={stepIdx >= steps.length - 1}
                    >
                        Next <ChevronRight size={15} />
                    </button>

                    <button
                        type="button"
                        className="ghost-button"
                        onClick={() => {
                            setAutoPlay(false)
                            setStepIdx(0)
                        }}
                    >
                        <RotateCcw size={14} /> Reset
                    </button>
                </div>
            </section>

            {/* RIGHT: PYTHON 3 CODE LAB */}
            <section className="card-surface codelab-card">
                <div className="codelab-header">
                    <div>
                        <span className="eyebrow-tag">
                            <Code2 size={13} /> PYTHON 3 PRACTICE SANDBOX
                        </span>
                        <h3>Test Your Implementation</h3>
                    </div>

                    <div className="codelab-actions-top">
                        <button
                            type="button"
                            className="ghost-button"
                            onClick={() => setCode(challenge.starterCode)}
                        >
                            Starter
                        </button>
                        <button
                            type="button"
                            className="ghost-button"
                            onClick={() => setCode(REFERENCE_SOLUTION)}
                        >
                            Reference Solution
                        </button>
                    </div>
                </div>

                <div className="editor-frame">
                    <div className="editor-bar">
                        <span>binary_search.py</span>
                        <span>PYTHON 3 · STDIN / STDOUT</span>
                    </div>
                    <textarea
                        className="code-textarea"
                        spellCheck={false}
                        value={code}
                        onChange={e => setCode(e.target.value)}
                    />
                </div>

                <div className="codelab-run-row">
                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => void handleRunCode()}
                        disabled={running || !code.trim()}
                    >
                        <Terminal size={15} />
                        {running ? 'Running 3 Test Cases...' : 'Run All Test Cases'}
                    </button>

                    {execution && (
                        <span
                            className={
                                execution.allPassed
                                    ? 'exec-summary pass'
                                    : 'exec-summary fail'
                            }
                        >
                            {execution.passed} / {execution.total} Passed ({execution.provider})
                        </span>
                    )}
                </div>

                {execError && (
                    <div className="inline-error">
                        <XCircle size={15} />
                        <span>{execError}</span>
                    </div>
                )}

                {execution && (
                    <div className="test-results-grid">
                        {execution.results.map(test => (
                            <div
                                key={test.name}
                                className={
                                    test.passed ? 'test-card pass' : 'test-card fail'
                                }
                            >
                                <div className="test-card-top">
                                    <span className="test-name">
                                        {test.passed ? (
                                            <CheckCircle2 size={15} />
                                        ) : (
                                            <XCircle size={15} />
                                        )}
                                        {test.name}
                                    </span>
                                    <span className="test-status">
                                        {test.status}
                                        {test.time ? ` · ${test.time}s` : ''}
                                    </span>
                                </div>

                                <div className="test-io">
                                    <span>
                                        Expected: <code>{test.expected}</code>
                                    </span>
                                    <span>
                                        Output: <code>{test.actual || '(empty)'}</code>
                                    </span>
                                </div>

                                {test.error && <pre className="test-err">{test.error}</pre>}
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
