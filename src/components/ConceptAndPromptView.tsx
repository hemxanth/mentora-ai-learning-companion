import { useState } from 'react'
import {
    BookOpen,
    Check,
    Copy,
    ShieldCheck,
    Sparkles,
} from 'lucide-react'
import type { ConceptCardData } from '../types'

interface ConceptAndPromptViewProps {
    conceptCard: ConceptCardData | null
    systemPrompt: string
}

export const REFINED_PITCH_SECTIONS = [
    {
        heading: 'Opening',
        body: 'Hello everyone. Our project is Mentora AI, an interactive learning companion built around one core principle: Teach, Don’t Tell. Most AI tools give students the answer immediately—but getting the right index or snippet does not mean the student understands how the algorithm works.',
    },
    {
        heading: 'Our Solution',
        body: 'Mentora AI is an AI-powered Socratic tutor that evaluates a student’s own written reasoning, pinpoints misconceptions or missing steps against a structured Concept Card, and guides them forward with targeted questions and progressive hints. For this challenge, we implemented the Binary Search exercise across three sorted-array scenarios, anchored by the primary [3, 8, 12, 17, 23, 31, 38, 42, 56] target-31 challenge.',
    },
    {
        heading: 'How It Works',
        body: 'The learner receives a sorted array and a target number, and explains in their own words how they would locate it. Rather than revealing the answer, Mentora AI evaluates their reasoning and strictly enforces the challenge constraints: at most 3 learner turns, 2 progressive hints, and 1 neutral clarifying question. If the learner demonstrates all four Binary Search invariants early, the session concludes with mastery; if all 3 turns are used without full mastery, Mentora AI unlocks the step-by-step worked solution and Python implementation.',
    },
    {
        heading: 'What Makes It Different',
        body: 'Mentora AI assesses the reasoning process—not just a final number. It tracks four Concept Card criteria (sorted bounds, midpoint comparison, strict mid ± 1 half-elimination, and loop termination), catches common misconceptions like linear scanning or non-strict updates, assigns an evidence-based understanding label (Demonstrated Understanding, Developing, or Getting Started), and recommends one tailored next step. Built-in safeguards block off-topic chatter and instruction-override attempts without leaking the solution.',
    },
    {
        heading: 'Closing',
        body: 'Our goal is not to build another chatbot that recites answers on demand. Our goal is to build a disciplined tutor that helps learners discover—and truly understand—those answers themselves. Thank you.',
    },
]

export function ConceptAndPromptView({
    conceptCard,
    systemPrompt,
}: ConceptAndPromptViewProps) {
    const [copiedPrompt, setCopiedPrompt] = useState(false)
    const [copiedPitch, setCopiedPitch] = useState(false)

    const copyText = async (text: string, which: 'prompt' | 'pitch') => {
        try {
            await navigator.clipboard.writeText(text)
            if (which === 'prompt') {
                setCopiedPrompt(true)
                setTimeout(() => setCopiedPrompt(false), 1800)
            } else {
                setCopiedPitch(true)
                setTimeout(() => setCopiedPitch(false), 1800)
            }
        } catch {
            // Clipboard unavailable
        }
    }

    const fullPitchText = REFINED_PITCH_SECTIONS.map(
        s => `${s.heading}\n${s.body}`,
    ).join('\n\n')

    return (
        <div className="spec-layout">
            {/* CONCEPT CARD */}
            <section className="card-surface spec-card">
                <div className="card-top-row">
                    <span className="eyebrow-tag">
                        <BookOpen size={13} /> SUPPLIED CONCEPT CARD
                    </span>
                    <span className="pill-subtle">Binary Search</span>
                </div>

                <h2 className="serif-heading">Pedagogical Specification & Rubric</h2>
                <p className="muted-copy">{conceptCard?.coreIdea}</p>

                <div className="spec-grid-two">
                    <div>
                        <h4 className="subhead">4 Core Reasoning Criteria</h4>
                        <div className="spec-list">
                            {conceptCard?.criteria.map((c, idx) => (
                                <div className="spec-item" key={c.id}>
                                    <span className="spec-num">0{idx + 1}</span>
                                    <div>
                                        <strong>{c.title}</strong>
                                        <p>{c.summary}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h4 className="subhead">Common Misconceptions Tracked</h4>
                        <div className="spec-list">
                            {conceptCard?.misconceptions.map(m => (
                                <div className="spec-item" key={m.id}>
                                    <span className="spec-dot" />
                                    <div>
                                        <strong>{m.label}</strong>
                                        <p>{m.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <h4 className="subhead" style={{ marginTop: '20px' }}>
                            Understanding Labels
                        </h4>
                        <div className="labels-stack">
                            {conceptCard?.assessmentLabels.map(item => (
                                <div className="label-def" key={item.label}>
                                    <strong>{item.label}</strong>
                                    <p>{item.definition}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* ACCURATE SYSTEM PROMPT + REFINED PITCH */}
            <div className="spec-grid-two">
                <section className="card-surface spec-card">
                    <div className="card-top-row">
                        <span className="eyebrow-tag">
                            <ShieldCheck size={13} /> ACCURATE TUTOR SYSTEM PROMPT
                        </span>
                        <button
                            type="button"
                            className="ghost-button"
                            onClick={() => void copyText(systemPrompt, 'prompt')}
                        >
                            {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                            {copiedPrompt ? 'Copied' : 'Copy Prompt'}
                        </button>
                    </div>

                    <p className="muted-copy">
                        This is the exact prompt enforced by the Mentora AI backend (paired with server-side budget and answer-leak verification).
                    </p>

                    <pre className="prompt-code">{systemPrompt}</pre>
                </section>

                <section className="card-surface spec-card">
                    <div className="card-top-row">
                        <span className="eyebrow-tag">
                            <Sparkles size={13} /> ACCURATE PROJECT PITCH
                        </span>
                        <button
                            type="button"
                            className="ghost-button"
                            onClick={() => void copyText(fullPitchText, 'pitch')}
                        >
                            {copiedPitch ? <Check size={14} /> : <Copy size={14} />}
                            {copiedPitch ? 'Copied' : 'Copy Pitch'}
                        </button>
                    </div>

                    <div className="pitch-sections">
                        {REFINED_PITCH_SECTIONS.map(sec => (
                            <div className="pitch-block" key={sec.heading}>
                                <strong>{sec.heading}</strong>
                                <p>{sec.body}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    )
}
