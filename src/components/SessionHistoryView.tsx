import { ArrowRight, Award, Clock, Trash2 } from 'lucide-react'
import type { HistoryEntry } from '../types'

interface SessionHistoryViewProps {
    history: HistoryEntry[]
    onClearHistory: () => void
    onStartChallenge: (challengeId: string) => void
}

export function SessionHistoryView({
    history,
    onClearHistory,
    onStartChallenge,
}: SessionHistoryViewProps) {
    const masteryCount = history.filter(
        h => h.label === 'Demonstrated Understanding',
    ).length

    return (
        <section className="card-surface history-card">
            <div className="card-top-row">
                <div>
                    <span className="eyebrow-tag">LEARNER PROGRESS</span>
                    <h2 className="serif-heading">Completed Reasoning Sessions</h2>
                </div>

                {history.length > 0 && (
                    <button
                        type="button"
                        className="ghost-button"
                        onClick={onClearHistory}
                    >
                        <Trash2 size={14} /> Clear History
                    </button>
                )}
            </div>

            <div className="history-stats">
                <div className="stat-box">
                    <small>SESSIONS COMPLETED</small>
                    <strong>{history.length}</strong>
                </div>
                <div className="stat-box">
                    <small>DEMONSTRATED UNDERSTANDING</small>
                    <strong>{masteryCount}</strong>
                </div>
                <div className="stat-box">
                    <small>CONCEPT FOCUS</small>
                    <strong>Binary Search</strong>
                </div>
            </div>

            {history.length === 0 ? (
                <div className="history-empty">
                    <Award size={28} />
                    <strong>Your learning evidence will appear here.</strong>
                    <p>
                        Complete a Binary Search reasoning session in the Guided Tutor to record your understanding label and next step.
                    </p>
                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => onStartChallenge('binary-search-right')}
                    >
                        Start Primary Challenge <ArrowRight size={15} />
                    </button>
                </div>
            ) : (
                <div className="history-list">
                    {history.map(item => {
                        const badgeClass =
                            item.label === 'Demonstrated Understanding'
                                ? 'badge-mastery'
                                : item.label === 'Developing'
                                  ? 'badge-developing'
                                  : 'badge-started'

                        return (
                            <article className="history-item" key={item.id}>
                                <div className="history-item-top">
                                    <div>
                                        <strong>
                                            {item.challengeTitle} (Target {item.target})
                                        </strong>
                                        <span className="history-meta">
                                            <Clock size={12} />{' '}
                                            {new Date(item.completedAt).toLocaleString()} ·{' '}
                                            {item.turnsUsed}/3 turns · {item.hintsUsed}/2 hints
                                        </span>
                                    </div>
                                    <span className={`understanding-badge ${badgeClass}`}>
                                        {item.label}
                                    </span>
                                </div>
                                <p className="history-next">
                                    <strong>Next Step:</strong> {item.nextStep}
                                </p>
                            </article>
                        )
                    })}
                </div>
            )}
        </section>
    )
}
