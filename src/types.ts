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

export interface TraceStep {
    step: number
    low: number
    high: number
    mid: number
    midValue: number
    comparison: 'equal' | 'less' | 'greater'
    action: string
    nextLow: number
    nextHigh: number
}

export interface ChallengeSpec {
    id: string
    title: string
    subtitle: string
    difficulty: 'Beginner' | 'Intermediate'
    array: number[]
    target: number
    expectedIndex: number
    description: string
    starterCode: string
    traceSteps?: TraceStep[]
    testCases: Array<{
        name: string
        input: string
        expected: string
    }>
}

export interface ConceptCriterion {
    id: CriterionId
    title: string
    summary: string
    evidenceExamples: string[]
}

export interface ConceptCardData {
    topic: string
    coreIdea: string
    rules: {
        maxLearnerTurns: number
        maxHints: number
        maxClarifyingQuestions: number
        revealSolutionPolicy: string
    }
    criteria: ConceptCriterion[]
    misconceptions: Array<{
        id: string
        label: string
        description: string
    }>
    assessmentLabels: Array<{
        label: UnderstandingLabel
        definition: string
    }>
}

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

export interface WorkedSolution {
    steps: TraceStep[]
    summaryLines: string[]
    pythonCode: string
    timeComplexity: string
    spaceComplexity: string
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
    workedSolution: WorkedSolution | null
    engineMode: 'gemini' | 'rubric-engine'
}

export interface ExecutionResult {
    success: boolean
    passed: number
    total: number
    allPassed: boolean
    provider?: string
    feedback: string
    results: Array<{
        name: string
        passed: boolean
        expected: string
        actual: string
        status: string
        error: string | null
        time: string | null
    }>
}

export interface HistoryEntry {
    id: string
    challengeId: string
    challengeTitle: string
    target: number
    label: UnderstandingLabel
    turnsUsed: number
    hintsUsed: number
    nextStep: string
    completedAt: string
}
