import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
    BookOpen,
    Brain,
    ChartNoAxesColumnIncreasing,
    Code2,
    FileCode2,
    Menu,
    RefreshCw,
    X,
} from 'lucide-react'
import { TutorWorkspace } from './components/TutorWorkspace'
import { VisualizerAndCodeLab } from './components/VisualizerAndCodeLab'
import { ConceptAndPromptView } from './components/ConceptAndPromptView'
import { SessionHistoryView } from './components/SessionHistoryView'
import { CinematicBackdrop } from './components/CinematicBackdrop'
import { FloatingAssistant } from './components/FloatingAssistant'
import {
    AboutView,
    DashboardView,
    ExploreView,
    LandingView,
    SignInDialog,
    loadCallsign,
    saveCallsign,
    type Surface,
} from './components/CommandViews'
import type {
    ChallengeSpec,
    ConceptCardData,
    HistoryEntry,
    TutorSession,
} from './types'
import './App.css'

type ActiveTab = 'tutor' | 'lab' | 'spec' | 'progress'

const HISTORY_STORAGE_KEY = 'mentora_history_v1'

const NAV: { id: Surface; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'explore', label: 'Explore AI' },
    { id: 'learning', label: 'My Learning' },
    { id: 'mentors', label: 'Mentors' },
    { id: 'about', label: 'About' },
]

function loadHistory(): HistoryEntry[] {
    try {
        const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
        if (!raw) return []
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

export default function App() {
    const [surface, setSurface] = useState<Surface>('home')
    const [activeTab, setActiveTab] = useState<ActiveTab>('tutor')
    const [menuOpen, setMenuOpen] = useState(false)
    const [signInOpen, setSignInOpen] = useState(false)
    const [assistantOpen, setAssistantOpen] = useState(false)
    const [callsign, setCallsign] = useState(loadCallsign)
    const [challenges, setChallenges] = useState<ChallengeSpec[]>([])
    const [selectedChallengeId, setSelectedChallengeId] = useState('binary-search-right')
    const [conceptCard, setConceptCard] = useState<ConceptCardData | null>(null)
    const [systemPrompt, setSystemPrompt] = useState('')
    const [session, setSession] = useState<TutorSession | null>(null)
    const [loadingInit, setLoadingInit] = useState(true)
    const [loadingSession, setLoadingSession] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [initError, setInitError] = useState<string | null>(null)
    const [tutorError, setTutorError] = useState<string | null>(null)
    const [codeLabInitialCode, setCodeLabInitialCode] = useState<string | undefined>(
        undefined,
    )
    const [history, setHistory] = useState<HistoryEntry[]>(loadHistory)
    const recordedSessionsRef = useRef<Set<string>>(new Set())

    const recordSessionHistory = (
        completedSession: TutorSession,
        loadedChallenges: ChallengeSpec[],
    ) => {
        if (
            completedSession.status !== 'completed' ||
            !completedSession.assessment ||
            recordedSessionsRef.current.has(completedSession.id)
        ) {
            return
        }

        recordedSessionsRef.current.add(completedSession.id)
        const challenge = loadedChallenges.find(
            c => c.id === completedSession.challengeId,
        )
        const entry: HistoryEntry = {
            id: completedSession.id,
            challengeId: completedSession.challengeId,
            challengeTitle: challenge?.title || 'Binary Search',
            target: challenge?.target ?? 31,
            label: completedSession.assessment.label,
            turnsUsed: completedSession.turnsUsed,
            hintsUsed: completedSession.hintsUsed,
            nextStep: completedSession.assessment.nextStep,
            completedAt: new Date().toISOString(),
        }

        setHistory(prev => {
            const updated = [entry, ...prev].slice(0, 20)
            try {
                localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated))
            } catch {
                // Ignore storage quota errors
            }
            return updated
        })
    }

    const startSession = useCallback(async (challengeId: string) => {
        setLoadingSession(true)
        setTutorError(null)
        try {
            const response = await fetch('/api/tutor/session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ challengeId }),
            })
            const data = await response.json()
            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Could not start tutoring session.')
            }
            const next = data.session as TutorSession
            setSession(next)
            return next
        } catch (err) {
            setTutorError(
                err instanceof Error ? err.message : 'Unable to reach Mentors AI backend.',
            )
            return null
        } finally {
            setLoadingSession(false)
        }
    }, [])

    const loadAppData = useCallback(async () => {
        setLoadingInit(true)
        setInitError(null)
        try {
            const response = await fetch('/api/challenges')
            const data = await response.json()
            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Failed to load Mentors AI challenges.')
            }
            const loadedChallenges = data.challenges as ChallengeSpec[]
            setChallenges(loadedChallenges)
            setConceptCard(data.conceptCard as ConceptCardData)
            setSystemPrompt(data.systemPrompt || '')

            const defaultId = loadedChallenges[0]?.id || 'binary-search-right'
            setSelectedChallengeId(defaultId)
            await startSession(defaultId)
        } catch (err) {
            setInitError(
                err instanceof Error
                    ? err.message
                    : 'Could not connect to the Mentors AI backend on port 4000.',
            )
        } finally {
            setLoadingInit(false)
        }
    }, [startSession])

    useEffect(() => {
        let active = true
        ;(async () => {
            try {
                const response = await fetch('/api/challenges')
                const data = await response.json()
                if (!response.ok || !data.success) {
                    throw new Error(data.message || 'Failed to load Mentors AI challenges.')
                }
                if (!active) return
                const loadedChallenges = data.challenges as ChallengeSpec[]
                setChallenges(loadedChallenges)
                setConceptCard(data.conceptCard as ConceptCardData)
                setSystemPrompt(data.systemPrompt || '')

                const defaultId = loadedChallenges[0]?.id || 'binary-search-right'
                setSelectedChallengeId(defaultId)

                const sessRes = await fetch('/api/tutor/session', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ challengeId: defaultId }),
                })
                const sessData = await sessRes.json()
                if (!sessRes.ok || !sessData.success) {
                    throw new Error(sessData.message || 'Could not start tutoring session.')
                }
                if (active) {
                    setSession(sessData.session as TutorSession)
                }
            } catch (err) {
                if (active) {
                    setInitError(
                        err instanceof Error
                            ? err.message
                            : 'Could not connect to the Mentors AI backend on port 4000.',
                    )
                }
            } finally {
                if (active) setLoadingInit(false)
            }
        })()

        return () => {
            active = false
        }
    }, [])

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMenuOpen(false)
                setSignInOpen(false)
                setAssistantOpen(false)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    const handleSelectChallenge = async (id: string) => {
        setSelectedChallengeId(id)
        setCodeLabInitialCode(undefined)
        await startSession(id)
    }

    useEffect(() => {
        if (!session) return
        const knownId = session.id
        const challengeId = session.challengeId
        let cancelled = false
        ;(async () => {
            const response = await fetch(`/api/tutor/session/${knownId}`)
            if (cancelled || response.ok) return
            if (response.status === 404) await startSession(challengeId)
        })().catch(() => undefined)
        return () => {
            cancelled = true
        }
    }, [session?.id, session?.challengeId, startSession])

    const postTutorTurn = async (
        sessionId: string,
        body: { message?: string; action: 'explain' | 'request_hint' },
    ) => {
        const response = await fetch('/api/tutor/respond', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, ...body }),
        })
        const data = await response.json().catch(() => ({}))
        return { response, data: data as { success?: boolean; message?: string; session?: TutorSession } }
    }

    const handleSubmitExplanation = async (text: string) => {
        if (!session) return
        setSubmitting(true)
        setTutorError(null)
        try {
            let active = session
            let { response, data } = await postTutorTurn(active.id, {
                message: text,
                action: 'explain',
            })
            if (response.status === 404) {
                const fresh = await startSession(active.challengeId)
                if (!fresh) return
                active = fresh
                ;({ response, data } = await postTutorTurn(active.id, {
                    message: text,
                    action: 'explain',
                }))
            }
            if (!response.ok || !data.success || !data.session) {
                throw new Error(data.message || 'Could not evaluate explanation.')
            }
            setSession(data.session)
            recordSessionHistory(data.session, challenges)
        } catch (err) {
            setTutorError(
                err instanceof Error ? err.message : 'Tutor evaluation failed.',
            )
        } finally {
            setSubmitting(false)
        }
    }

    const handleRequestHint = async () => {
        if (!session) return
        setSubmitting(true)
        setTutorError(null)
        try {
            let active = session
            let { response, data } = await postTutorTurn(active.id, { action: 'request_hint' })
            if (response.status === 404) {
                const fresh = await startSession(active.challengeId)
                if (!fresh) return
                active = fresh
                ;({ response, data } = await postTutorTurn(active.id, { action: 'request_hint' }))
            }
            if (!response.ok || !data.success || !data.session) {
                throw new Error(data.message || 'Could not request hint.')
            }
            setSession(data.session)
            recordSessionHistory(data.session, challenges)
        } catch (err) {
            setTutorError(err instanceof Error ? err.message : 'Hint request failed.')
        } finally {
            setSubmitting(false)
        }
    }

    const openWorkspace = (tab: ActiveTab) => {
        setActiveTab(tab)
        setSurface('mentors')
        setMenuOpen(false)
    }

    const go = (next: Surface) => {
        setSurface(next)
        setMenuOpen(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const activeChallenge =
        challenges.find(c => c.id === selectedChallengeId) || challenges[0]

    return (
        <div className="mentora-shell">
            <CinematicBackdrop />
            <a className="skip-link" href="#main">
                Skip to content
            </a>

            <header className="top-nav">
                <div className="nav-inner">
                    <button type="button" className="brand-lockup" onClick={() => go('home')}>
                        <span className="brand-mark">
                            <BookOpen size={18} />
                        </span>
                        <span>
                            <span className="brand-name">
                                MENTORS<span> AI</span>
                            </span>
                            <small className="brand-tag">TEACH, DON’T TELL</small>
                        </span>
                    </button>

                    <nav className={`site-nav ${menuOpen ? 'open' : ''}`} aria-label="Primary">
                        {NAV.map(item => (
                            <button
                                key={item.id}
                                type="button"
                                className={surface === item.id ? 'site-link active' : 'site-link'}
                                onClick={() => go(item.id)}
                            >
                                {item.label}
                            </button>
                        ))}
                        <div className="nav-actions mobile-only">
                            <button type="button" className="ghost-button" onClick={() => setSignInOpen(true)}>
                                Sign In
                            </button>
                            <button type="button" className="primary-button" onClick={() => go('mentors')}>
                                Get Started
                            </button>
                        </div>
                    </nav>

                    <div className="nav-actions desktop-only">
                        <button type="button" className="ghost-button" onClick={() => setSignInOpen(true)}>
                            Sign In
                        </button>
                        <button type="button" className="primary-button" onClick={() => go('mentors')}>
                            Get Started
                        </button>
                    </div>

                    <button
                        type="button"
                        className="icon-btn menu-toggle"
                        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen(v => !v)}
                    >
                        {menuOpen ? <X size={18} /> : <Menu size={18} />}
                    </button>
                </div>
            </header>

            {initError && (
                <div className="status-banner" role="alert">
                    <p>{initError}</p>
                    <p className="hint-cmd">
                        Start both services with <code>npm run dev:all</code>
                    </p>
                    <button type="button" className="primary-button" onClick={() => void loadAppData()}>
                        <RefreshCw size={15} /> Retry Connection
                    </button>
                </div>
            )}

            <main id="main" className="main-container">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={surface}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {surface === 'home' && (
                            <LandingView
                                onLaunch={() => go('mentors')}
                                onExplore={() => go('explore')}
                                onOpenAssistant={() => setAssistantOpen(true)}
                            />
                        )}

                        {surface === 'explore' && <ExploreView onOpen={openWorkspace} />}

                        {surface === 'learning' && (
                            <DashboardView
                                callsign={callsign}
                                session={session}
                                history={history}
                                challenges={challenges}
                                onOpenTutor={() => openWorkspace('tutor')}
                                onOpenLab={() => openWorkspace('lab')}
                                onOpenSpec={() => openWorkspace('spec')}
                                onStartChallenge={id => {
                                    void handleSelectChallenge(id)
                                    openWorkspace('tutor')
                                }}
                            />
                        )}

                        {surface === 'about' && <AboutView />}

                        {surface === 'mentors' && (
                            <>
                                <section className="hero-strip">
                                    <div className="hero-strip-inner">
                                        <div>
                                            <span className="eyebrow-tag">
                                                {loadingInit
                                                    ? 'LINKING MENTOR ENGINE'
                                                    : 'SOCRATIC ALGORITHM COMPANION · BINARY SEARCH'}
                                            </span>
                                            <h1 className="hero-title">
                                                Learn how to <em>reason</em>, not just copy an answer.
                                            </h1>
                                        </div>
                                        <div className="hero-rules-summary">
                                            <span>Max 3 Learner Turns</span>
                                            <span>Max 2 Progressive Hints</span>
                                            <span>Max 1 Clarifying Q</span>
                                            <span>Safeguards Active</span>
                                        </div>
                                    </div>
                                </section>

                                <nav className="nav-tabs" aria-label="Mentor workspace">
                                    <button
                                        type="button"
                                        className={activeTab === 'tutor' ? 'nav-tab active' : 'nav-tab'}
                                        onClick={() => setActiveTab('tutor')}
                                    >
                                        <Brain size={15} /> Guided Tutor
                                    </button>
                                    <button
                                        type="button"
                                        className={activeTab === 'lab' ? 'nav-tab active' : 'nav-tab'}
                                        onClick={() => setActiveTab('lab')}
                                    >
                                        <Code2 size={15} /> Visualizer & Code Lab
                                    </button>
                                    <button
                                        type="button"
                                        className={activeTab === 'spec' ? 'nav-tab active' : 'nav-tab'}
                                        onClick={() => setActiveTab('spec')}
                                    >
                                        <FileCode2 size={15} /> Concept Card & Prompt
                                    </button>
                                    <button
                                        type="button"
                                        className={activeTab === 'progress' ? 'nav-tab active' : 'nav-tab'}
                                        onClick={() => setActiveTab('progress')}
                                    >
                                        <ChartNoAxesColumnIncreasing size={15} /> Progress
                                        {history.length > 0 && (
                                            <span className="nav-count">{history.length}</span>
                                        )}
                                    </button>
                                </nav>

                                {loadingInit ? (
                                    <div className="glass loading-card">
                                        <span className="ai-orb ai-orb-sm" />
                                        <h2>Preparing Mentors AI...</h2>
                                        <p>Loading the Binary Search concept card and Socratic tutor.</p>
                                    </div>
                                ) : (
                                    <>
                                        {activeTab === 'tutor' && (
                                            <TutorWorkspace
                                                challenges={challenges}
                                                selectedChallengeId={selectedChallengeId}
                                                onSelectChallenge={id => void handleSelectChallenge(id)}
                                                conceptCard={conceptCard}
                                                session={session}
                                                loadingSession={loadingSession}
                                                submitting={submitting}
                                                error={tutorError}
                                                onSubmitExplanation={handleSubmitExplanation}
                                                onRequestHint={handleRequestHint}
                                                onResetSession={async id => {
                                                    await startSession(id || selectedChallengeId)
                                                }}
                                                onOpenCodeLab={starter => {
                                                    setCodeLabInitialCode(starter)
                                                    setActiveTab('lab')
                                                }}
                                            />
                                        )}

                                        {activeTab === 'lab' && (
                                            <VisualizerAndCodeLab
                                                key={`${activeChallenge?.id || 'none'}-${codeLabInitialCode ?? ''}`}
                                                challenge={activeChallenge}
                                                initialCode={codeLabInitialCode}
                                            />
                                        )}

                                        {activeTab === 'spec' && (
                                            <ConceptAndPromptView
                                                conceptCard={conceptCard}
                                                systemPrompt={systemPrompt}
                                            />
                                        )}

                                        {activeTab === 'progress' && (
                                            <SessionHistoryView
                                                history={history}
                                                onClearHistory={() => {
                                                    setHistory([])
                                                    try {
                                                        localStorage.removeItem(HISTORY_STORAGE_KEY)
                                                    } catch {
                                                        // ignore
                                                    }
                                                }}
                                                onStartChallenge={id => {
                                                    void handleSelectChallenge(id)
                                                    setActiveTab('tutor')
                                                }}
                                            />
                                        )}
                                    </>
                                )}
                            </>
                        )}
                    </motion.div>
                </AnimatePresence>
            </main>

            <footer className="app-footer">
                <div className="footer-inner">
                    <span>MENTORS AI · TEACH, DON’T TELL</span>
                    <span>ATMOSPHERE · PEXELS / AMAR PRECIADO</span>
                </div>
            </footer>

            <FloatingAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
                callsign={callsign}
                onOpenLearning={() => go('learning')}
            />

            {signInOpen && (
                <SignInDialog
                    callsign={callsign}
                    onClose={() => setSignInOpen(false)}
                    onSave={name => {
                        saveCallsign(name)
                        setCallsign(name.trim())
                        setSignInOpen(false)
                        go('learning')
                    }}
                />
            )}
        </div>
    )
}
