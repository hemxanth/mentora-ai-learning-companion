import { type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
    ArrowRight,
    Brain,
    Code2,
    Compass,
    Gauge,
    ShieldCheck,
    Sparkles,
    Target,
} from 'lucide-react'
import { REFINED_PITCH_SECTIONS } from './ConceptAndPromptView'
import type { ChallengeSpec, HistoryEntry, TutorSession } from '../types'

export type Surface = 'home' | 'explore' | 'learning' | 'mentors' | 'about'

const CALLSIGN_KEY = 'mentora_callsign'

export function loadCallsign(): string {
    try {
        return localStorage.getItem(CALLSIGN_KEY)?.trim() || ''
    } catch {
        return ''
    }
}

export function saveCallsign(name: string) {
    try {
        localStorage.setItem(CALLSIGN_KEY, name.trim())
    } catch {
        // ignore quota
    }
}

function greeting(name: string) {
    const hour = new Date().getHours()
    const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
    return `${hello}, ${name || 'Operator'}`
}

function CommandButton({
    className,
    children,
    onClick,
}: {
    className: string
    children: ReactNode
    onClick: () => void
}) {
    return (
        <button type="button" className={className} onClick={onClick}>
            <span className="mag-face">{children}</span>
        </button>
    )
}

const fade = {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0 },
}

export function LandingView({
    onLaunch,
    onExplore,
    onOpenAssistant,
}: {
    onLaunch: () => void
    onExplore: () => void
    onOpenAssistant: () => void
}) {
    const reduce = useReducedMotion()
    return (
        <section className="landing">
            <motion.div
                className="landing-copy"
                initial={reduce ? false : 'hidden'}
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.08 } } }}
            >
                <motion.p className="eyebrow-tag" variants={fade}>
                    YOUR PERSONAL AI COMMAND CENTER
                </motion.p>
                <motion.h1 className="display" variants={fade}>
                    Your Future.
                    <br />
                    Your Mission.
                    <br />
                    Your AI Mentor.
                </motion.h1>
                <motion.p className="lede" variants={fade}>
                    Learn faster, think smarter, and achieve more with your personal AI-powered mentor.
                </motion.p>
                <motion.div className="cta-row" variants={fade}>
                    <CommandButton className="primary-button xl" onClick={onLaunch}>
                        Launch Mentors AI <ArrowRight size={16} />
                    </CommandButton>
                    <CommandButton className="secondary-button xl" onClick={onExplore}>
                        Explore Features
                    </CommandButton>
                </motion.div>
            </motion.div>

            <motion.aside
                className="preview-card glass glow-border"
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.45 }}
            >
                <div className="preview-top">
                    <span className="live-row">
                        <i className="live-dot" /> AI online
                    </span>
                    <span className="mono-label">MENTOR LINK</span>
                </div>
                <div className="preview-orb-wrap">
                    <span className="ai-orb ai-orb-lg" aria-hidden="true" />
                </div>
                <h2>How can I help you today?</h2>
                <div className="preview-prompts">
                    {[
                        'Walk me through binary search before I write code.',
                        'Check my reasoning, don’t give me the index.',
                        'Show the next gap in my explanation.',
                    ].map(prompt => (
                        <button key={prompt} type="button" onClick={onOpenAssistant}>
                            {prompt}
                        </button>
                    ))}
                </div>
                <button type="button" className="ghost-button wide" onClick={onOpenAssistant}>
                    <Sparkles size={14} /> Open live mentor
                </button>
            </motion.aside>
        </section>
    )
}

const FEATURES = [
    {
        icon: Brain,
        kicker: '01  GUIDED MENTOR',
        title: 'Socratic reasoning, not answers',
        body: 'Explain binary search in your own words. Mentors AI scores four concept-card criteria and answers with a question or a progressive hint.',
        tab: 'tutor' as const,
    },
    {
        icon: Compass,
        kicker: '02  TRACE',
        title: 'Watch the search space collapse',
        body: 'Step through low, mid, and high on the live array. Auto-play the trace, then jump into the same challenge in the code lab.',
        tab: 'lab' as const,
    },
    {
        icon: Code2,
        kicker: '03  CODE LAB',
        title: 'Run Python against real tests',
        body: 'The sandbox executes your binary search against the challenge cases through the existing execution API and reports each result.',
        tab: 'lab' as const,
    },
    {
        icon: ShieldCheck,
        kicker: '04  GUARDRAILS',
        title: 'Teach, don’t tell — enforced',
        body: 'Three learner turns, two hints, one clarifying question. Off-topic prompts and “just give me the answer” attempts are blocked without leaking the solution.',
        tab: 'spec' as const,
    },
]

export function ExploreView({
    onOpen,
}: {
    onOpen: (tab: 'tutor' | 'lab' | 'spec' | 'progress') => void
}) {
    return (
        <section className="page-block">
            <header className="page-head">
                <p className="eyebrow-tag">EXPLORE AI</p>
                <h1>Four systems. One mentor.</h1>
                <p>
                    Every panel below opens a working surface of Mentors AI — the tutor, the visualizer, the code lab, and the concept card.
                </p>
            </header>
            <div className="feature-grid">
                {FEATURES.map((feature, index) => {
                    const Icon = feature.icon
                    return (
                        <motion.article
                            key={feature.kicker}
                            className="glass feature-card"
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.06 }}
                        >
                            <span className="mono-label">{feature.kicker}</span>
                            <Icon size={20} />
                            <h2>{feature.title}</h2>
                            <p>{feature.body}</p>
                            <button type="button" className="text-link" onClick={() => onOpen(feature.tab)}>
                                Enter system <ArrowRight size={14} />
                            </button>
                        </motion.article>
                    )
                })}
            </div>
        </section>
    )
}

export function DashboardView({
    callsign,
    session,
    history,
    challenges,
    onOpenTutor,
    onOpenLab,
    onOpenSpec,
    onStartChallenge,
}: {
    callsign: string
    session: TutorSession | null
    history: HistoryEntry[]
    challenges: ChallengeSpec[]
    onOpenTutor: () => void
    onOpenLab: () => void
    onOpenSpec: () => void
    onStartChallenge: (id: string) => void
}) {
    const met = session
        ? Object.values(session.criteria).filter(c => c.status === 'met').length
        : 0
    const mastery = history.filter(h => h.label === 'Demonstrated Understanding').length
    const recent = [...(session?.messages || [])].slice(-4).reverse()
    const goals = [
        {
            label: 'Submit a reasoning turn',
            done: (session?.turnsUsed ?? 0) > 0 || history.length > 0,
        },
        {
            label: 'Demonstrate midpoint comparison',
            done: session?.criteria.midpointComparison.status === 'met',
        },
        {
            label: 'Complete a scored session',
            done: session?.status === 'completed' || history.length > 0,
        },
    ]

    return (
        <section className="page-block">
            <header className="page-head">
                <p className="eyebrow-tag">MY LEARNING</p>
                <h1>{greeting(callsign)}</h1>
                <p>
                    {session
                        ? `Your mentor is live on ${session.engineMode === 'gemini' ? 'Gemini with rubric guardrails' : 'the concept-card rubric engine'}.`
                        : 'Connecting to your mentor session.'}
                </p>
            </header>

            <div className="dash-grid">
                <article className="glass dash-hero">
                    <div className="card-top-row">
                        <span className="eyebrow-tag">PERSONALIZED AI MENTOR</span>
                        <span className="live-row">
                            <i className="live-dot" /> {session ? 'Session active' : 'Linking'}
                        </span>
                    </div>
                    <h2>{session?.assessment?.label || 'Binary Search reasoning'}</h2>
                    <p>
                        {session?.assessment?.nextStep ||
                            'Explain how you would find the target without scanning one element at a time. The mentor evaluates evidence, not a final index.'}
                    </p>
                    <div className="meter-track" aria-hidden="true">
                        <span style={{ width: `${(met / 4) * 100}%` }} />
                    </div>
                    <small className="mono-label">{met} / 4 concept criteria covered</small>
                    <div className="cta-row">
                        <button type="button" className="primary-button" onClick={onOpenTutor}>
                            Continue mission
                        </button>
                        <button type="button" className="ghost-button" onClick={onOpenLab}>
                            Open code lab
                        </button>
                    </div>
                </article>

                <article className="glass dash-card">
                    <span className="eyebrow-tag">DAILY GOALS</span>
                    <ul className="goal-list">
                        {goals.map(goal => (
                            <li key={goal.label} className={goal.done ? 'done' : ''}>
                                <Target size={14} />
                                {goal.label}
                            </li>
                        ))}
                    </ul>
                </article>

                <article className="glass dash-card">
                    <span className="eyebrow-tag">PERFORMANCE INSIGHTS</span>
                    <div className="insight-row">
                        <div>
                            <strong>{history.length}</strong>
                            <small>Sessions logged</small>
                        </div>
                        <div>
                            <strong>{mastery}</strong>
                            <small>Mastery labels</small>
                        </div>
                        <div>
                            <strong>{session ? `${session.turnsUsed}/${session.maxTurns}` : '—'}</strong>
                            <small>Turns used</small>
                        </div>
                        <div>
                            <strong>{session ? `${session.hintsUsed}/${session.maxHints}` : '—'}</strong>
                            <small>Hints used</small>
                        </div>
                    </div>
                </article>

                <article className="glass dash-card">
                    <span className="eyebrow-tag">RECENT CONVERSATION</span>
                    {recent.length === 0 ? (
                        <p>Your mentor’s first message will appear as soon as the session connects.</p>
                    ) : (
                        <ul className="recent-list">
                            {recent.map(msg => (
                                <li key={msg.id}>
                                    <span>{msg.role === 'tutor' ? 'Mentor' : 'You'}</span>
                                    <p>{msg.text}</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </article>

                <article className="glass dash-card span-2">
                    <div className="card-top-row">
                        <span className="eyebrow-tag">RECOMMENDED LEARNING PATHS</span>
                        <button type="button" className="ghost-button" onClick={onOpenSpec}>
                            <Gauge size={14} /> Concept card
                        </button>
                    </div>
                    <div className="path-grid">
                        {challenges.map(challenge => (
                            <button
                                key={challenge.id}
                                type="button"
                                className="path-card"
                                onClick={() => onStartChallenge(challenge.id)}
                            >
                                <span className="mono-label">{challenge.difficulty}</span>
                                <strong>{challenge.title}</strong>
                                <small>Target {challenge.target}</small>
                            </button>
                        ))}
                    </div>
                </article>

                <article className="glass dash-card span-2">
                    <span className="eyebrow-tag">QUICK ACTIONS</span>
                    <div className="cta-row">
                        <button type="button" className="secondary-button" onClick={onOpenTutor}>
                            <Brain size={15} /> Guided tutor
                        </button>
                        <button type="button" className="secondary-button" onClick={onOpenLab}>
                            <Code2 size={15} /> Visualizer & code lab
                        </button>
                        <button type="button" className="secondary-button" onClick={onOpenSpec}>
                            <ShieldCheck size={15} /> Rubric & prompt
                        </button>
                    </div>
                    {history.length > 0 && (
                        <p className="dash-footnote">
                            Latest result: {history[0].label} on {history[0].challengeTitle}. Next step — {history[0].nextStep}
                        </p>
                    )}
                </article>
            </div>
        </section>
    )
}

export function AboutView() {
    return (
        <section className="page-block about-layout">
            <header className="page-head">
                <p className="eyebrow-tag">ABOUT</p>
                <h1>A mentor that refuses to hand you the answer.</h1>
                <p>
                    Mentors AI is an interactive learning companion built around one rule: teach, don’t tell. The interface is new. The tutor, rubric, safeguards, and code lab are the same working system.
                </p>
            </header>
            <div className="about-grid">
                {REFINED_PITCH_SECTIONS.map(section => (
                    <article key={section.heading} className="glass about-card">
                        <span className="mono-label">{section.heading}</span>
                        <p>{section.body}</p>
                    </article>
                ))}
            </div>
        </section>
    )
}

export function SignInDialog({
    callsign,
    onClose,
    onSave,
}: {
    callsign: string
    onClose: () => void
    onSave: (name: string) => void
}) {
    return (
        <div className="modal-back" role="presentation" onClick={onClose}>
            <form
                className="glass modal-card"
                role="dialog"
                aria-labelledby="signin-title"
                onClick={event => event.stopPropagation()}
                onSubmit={event => {
                    event.preventDefault()
                    const data = new FormData(event.currentTarget)
                    onSave(String(data.get('callsign') || ''))
                }}
            >
                <p className="eyebrow-tag">SIGN IN</p>
                <h2 id="signin-title">Enter your callsign</h2>
                <p>
                    This name stays on this device and personalizes your command center. Mentors AI does not use a remote account.
                </p>
                <label className="sr-only" htmlFor="callsign">
                    Callsign
                </label>
                <input
                    id="callsign"
                    name="callsign"
                    defaultValue={callsign}
                    placeholder="Operator name"
                    autoComplete="nickname"
                    maxLength={32}
                />
                <div className="cta-row">
                    <button type="submit" className="primary-button">
                        Enter command center
                    </button>
                    <button type="button" className="ghost-button" onClick={onClose}>
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    )
}
