import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Mic, Minus, Paperclip, Send, Sparkles, Trash2, Volume2 } from 'lucide-react'

interface ChatMessage {
    id: string
    role: 'user' | 'model'
    text: string
    sources?: Array<{ url: string; title: string }>
}

interface Preferences {
    callsign: string
    level: 'beginner' | 'intermediate' | 'advanced' | ''
    language: 'auto' | 'en' | 'hi' | 'kn' | 'hinglish'
}

interface Attachment {
    kind: 'text' | 'file'
    name: string
    mimeType?: string
    text?: string
    data?: string
}

const SESSION_KEY = 'mentora_assistant_session'
const MESSAGES_KEY = 'mentora_assistant_messages'
const PREFS_KEY = 'mentora_assistant_prefs'

const SUGGESTIONS = [
    'What is AI?',
    'Explain a binary search in simple Hindi.',
    'Debug this: for (let i = 0; i <= arr.length; i++)',
]

const VOICE_LANG: Record<Preferences['language'], string> = {
    auto: '',
    en: 'en-US',
    hi: 'hi-IN',
    kn: 'kn-IN',
    hinglish: 'en-IN',
}

type SpeechCtor = new () => {
    lang: string
    interimResults: boolean
    start: () => void
    onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
    onerror: (() => void) | null
    onend: (() => void) | null
}

type ReplyBlock =
    | { type: 'code'; lang: string; code: string }
    | { type: 'heading'; text: string }
    | { type: 'list'; ordered: boolean; items: string[] }
    | { type: 'paragraph'; text: string }

function safeHref(url: string) {
    try {
        const parsed = new URL(url)
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href
    } catch {
        return null
    }
    return null
}

function inlineNodes(text: string, keyPrefix: string): ReactNode[] {
    const pattern = /(`[^`\n]+`|\*\*[^*]+?\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g
    const nodes: ReactNode[] = []
    let last = 0
    let match: RegExpExecArray | null
    let index = 0
    while ((match = pattern.exec(text))) {
        if (match.index > last) nodes.push(text.slice(last, match.index))
        const token = match[0]
        const key = `${keyPrefix}-${index}`
        if (token.startsWith('`')) {
            nodes.push(<code key={key}>{token.slice(1, -1)}</code>)
        } else if (token.startsWith('**')) {
            nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>)
        } else {
            const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token)
            const href = link ? safeHref(link[2]) : null
            nodes.push(
                href && link ? (
                    <a key={key} href={href} target="_blank" rel="noreferrer">
                        {link[1]}
                    </a>
                ) : (
                    token
                ),
            )
        }
        last = match.index + token.length
        index += 1
    }
    if (last < text.length) nodes.push(text.slice(last))
    return nodes
}

function parseReply(source: string): ReplyBlock[] {
    const blocks: ReplyBlock[] = []
    const parts = source.replace(/\r\n/g, '\n').split('```')
    parts.forEach((part, partIndex) => {
        if (partIndex % 2 === 1) {
            const breakAt = part.indexOf('\n')
            const lang = (breakAt === -1 ? part : part.slice(0, breakAt)).trim().slice(0, 24)
            const code = (breakAt === -1 ? '' : part.slice(breakAt + 1)).replace(/\n$/, '')
            blocks.push({ type: 'code', lang, code })
            return
        }
        const lines = part.split('\n')
        let paragraph: string[] = []
        let list: { ordered: boolean; items: string[] } | null = null
        const flushParagraph = () => {
            const text = paragraph.join(' ').trim()
            if (text) blocks.push({ type: 'paragraph', text })
            paragraph = []
        }
        const flushList = () => {
            if (list?.items.length) blocks.push({ type: 'list', ordered: list.ordered, items: list.items })
            list = null
        }
        for (const line of lines) {
            const heading = /^(#{1,4})\s+(.+)$/.exec(line.trim())
            const bullet = /^[-*]\s+(.+)$/.exec(line.trim())
            const numbered = /^\d+[.)]\s+(.+)$/.exec(line.trim())
            if (heading) {
                flushList()
                flushParagraph()
                blocks.push({ type: 'heading', text: heading[2] })
            } else if (bullet || numbered) {
                flushParagraph()
                const ordered = Boolean(numbered)
                const item = (bullet || numbered)?.[1] || ''
                if (!list || list.ordered !== ordered) {
                    flushList()
                    list = { ordered, items: [item] }
                } else {
                    list.items.push(item)
                }
            } else if (!line.trim()) {
                flushList()
                flushParagraph()
            } else {
                flushList()
                paragraph.push(line.trim())
            }
        }
        flushList()
        flushParagraph()
    })
    return blocks
}

function FormattedReply({ text }: { text: string }) {
    const blocks = parseReply(text)
    if (!blocks.length) return <p>{text}</p>
    return (
        <div className="reply-body">
            {blocks.map((block, index) => {
                if (block.type === 'code') {
                    return (
                        <figure key={index} className="reply-code">
                            {block.lang && <figcaption>{block.lang}</figcaption>}
                            <pre>
                                <code>{block.code}</code>
                            </pre>
                        </figure>
                    )
                }
                if (block.type === 'heading') {
                    return <h3 key={index}>{inlineNodes(block.text, `h${index}`)}</h3>
                }
                if (block.type === 'list') {
                    const ListTag = block.ordered ? 'ol' : 'ul'
                    return (
                        <ListTag key={index}>
                            {block.items.map((item, itemIndex) => (
                                <li key={itemIndex}>{inlineNodes(item, `l${index}-${itemIndex}`)}</li>
                            ))}
                        </ListTag>
                    )
                }
                return <p key={index}>{inlineNodes(block.text, `p${index}`)}</p>
            })}
        </div>
    )
}

function loadJson<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key)
        return raw ? (JSON.parse(raw) as T) : fallback
    } catch {
        return fallback
    }
}

function getSpeechCtor(): SpeechCtor | null {
    const w = window as Window & {
        SpeechRecognition?: SpeechCtor
        webkitSpeechRecognition?: SpeechCtor
    }
    return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

function speak(text: string, language: Preferences['language']) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 1200))
    const wanted = VOICE_LANG[language]
    if (wanted) {
        utterance.lang = wanted
        const voice = window.speechSynthesis
            .getVoices()
            .find(item => item.lang.toLowerCase().startsWith(wanted.slice(0, 2).toLowerCase()))
        if (voice) utterance.voice = voice
    }
    window.speechSynthesis.speak(utterance)
}

async function readAttachment(file: File): Promise<Attachment> {
    const textLike =
        file.type.startsWith('text/') ||
        /\.(txt|md|json|csv|js|ts|tsx|jsx|py|java|c|cpp|h|css|html|sql)$/i.test(file.name)
    if (textLike && file.size < 180_000) {
        return { kind: 'text', name: file.name, text: await file.text() }
    }
    if (!(file.type.startsWith('image/') || file.type === 'application/pdf')) {
        throw new Error('Attach a text file, image, or PDF.')
    }
    if (file.size > 1_500_000) throw new Error('That file is over 1.5 MB.')
    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Could not read that file.'))
        reader.readAsDataURL(file)
    })
    const data = dataUrl.split(',')[1] || ''
    return { kind: 'file', name: file.name, mimeType: file.type, data }
}

export function FloatingAssistant({
    open,
    onOpenChange,
    callsign,
    onOpenLearning,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    callsign: string
    onOpenLearning: () => void
}) {
    const reduce = useReducedMotion()
    const [sessionId, setSessionId] = useState(() => {
        const existing = localStorage.getItem(SESSION_KEY)
        if (existing) return existing
        const id = crypto.randomUUID()
        localStorage.setItem(SESSION_KEY, id)
        return id
    })
    const [messages, setMessages] = useState<ChatMessage[]>(() =>
        loadJson<ChatMessage[]>(MESSAGES_KEY, []),
    )
    const [prefs, setPrefs] = useState<Preferences>(() =>
        loadJson<Preferences>(PREFS_KEY, { callsign: '', level: '', language: 'auto' }),
    )
    const [draft, setDraft] = useState('')
    const [attachment, setAttachment] = useState<Attachment | null>(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [listening, setListening] = useState(false)
    const [voiceNote, setVoiceNote] = useState<string | null>(null)
    const [speakReplies, setSpeakReplies] = useState(false)
    const endRef = useRef<HTMLDivElement | null>(null)
    const fileRef = useRef<HTMLInputElement | null>(null)

    useEffect(() => {
        localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages.slice(-24)))
    }, [messages])

    useEffect(() => {
        const next = { ...prefs, callsign: prefs.callsign || callsign }
        localStorage.setItem(PREFS_KEY, JSON.stringify(next))
    }, [prefs, callsign])

    useEffect(() => {
        if (!open) return
        endRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' })
    }, [messages, busy, open, reduce])

    const send = async (text: string) => {
        const clean = text.trim()
        if (!clean || busy) return
        setError(null)
        setDraft('')
        const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', text: clean }
        const history = [...messages, userMessage]
        const pendingId = crypto.randomUUID()
        setMessages([...history, { id: pendingId, role: 'model', text: '' }])
        setBusy(true)
        const sentAttachment = attachment
        setAttachment(null)

        try {
            const response = await fetch('/api/assistant/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId,
                    message: clean,
                    history: messages.slice(-16).map(item => ({ role: item.role, text: item.text })),
                    preferences: { ...prefs, callsign: prefs.callsign || callsign },
                    attachment: sentAttachment,
                }),
            })

            if (!response.ok || !response.body) {
                const data = await response.json().catch(() => ({}))
                throw new Error(
                    (data as { message?: string }).message || 'The assistant could not reply.',
                )
            }

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ''
            let finalText = ''
            let sources: Array<{ url: string; title: string }> = []

            while (true) {
                const { done, value } = await reader.read()
                if (done) break
                buffer += decoder.decode(value, { stream: true })
                const chunks = buffer.split('\n\n')
                buffer = chunks.pop() || ''
                for (const chunk of chunks) {
                    const line = chunk.split('\n').find(item => item.startsWith('data:'))
                    if (!line) continue
                    const event = JSON.parse(line.slice(5).trim()) as {
                        type: string
                        text?: string
                        message?: string
                        sources?: Array<{ url: string; title: string }>
                    }
                    if (event.type === 'delta' && event.text) {
                        finalText = event.text
                        setMessages(current =>
                            current.map(item =>
                                item.id === pendingId ? { ...item, text: event.text || '' } : item,
                            ),
                        )
                    }
                    if (event.type === 'error') throw new Error(event.message || 'The model failed.')
                    if (event.type === 'done') {
                        finalText = event.text || finalText
                        sources = event.sources || []
                    }
                }
            }

            if (!finalText.trim()) throw new Error('The model returned an empty reply.')
            setMessages(current =>
                current.map(item =>
                    item.id === pendingId ? { ...item, text: finalText, sources } : item,
                ),
            )
            if (speakReplies) speak(finalText, prefs.language)
        } catch (err) {
            const messageText = err instanceof Error ? err.message : 'The assistant could not reply.'
            setError(messageText)
            setMessages(current => current.filter(item => item.id !== pendingId || item.text))
        } finally {
            setBusy(false)
        }
    }

    const startVoice = () => {
        const Ctor = getSpeechCtor()
        if (!Ctor) {
            setVoiceNote('Voice input is not available in this browser.')
            return
        }
        const rec = new Ctor()
        rec.lang = VOICE_LANG[prefs.language] || ''
        rec.interimResults = false
        rec.onresult = event => {
            const text = event.results[0]?.[0]?.transcript || ''
            setDraft(prev => (prev ? `${prev} ${text}` : text))
            setVoiceNote(null)
        }
        rec.onerror = () => {
            setListening(false)
            setVoiceNote('Microphone could not capture audio.')
        }
        rec.onend = () => setListening(false)
        setListening(true)
        setVoiceNote('Listening…')
        try {
            rec.start()
        } catch {
            setListening(false)
            setVoiceNote('Microphone could not start.')
        }
    }

    const clearMemory = async () => {
        window.speechSynthesis?.cancel()
        await fetch(`/api/assistant/session/${sessionId}`, { method: 'DELETE' }).catch(() => undefined)
        const nextId = crypto.randomUUID()
        localStorage.setItem(SESSION_KEY, nextId)
        setSessionId(nextId)
        setMessages([])
        setError(null)
    }

    const clearSaved = () => {
        const blank: Preferences = { callsign: '', level: '', language: 'auto' }
        setPrefs(blank)
        localStorage.removeItem(PREFS_KEY)
    }

    return (
        <div className={`assistant-dock ${open ? 'is-open' : ''}`}>
            <AnimatePresence>
                {open && (
                    <motion.section
                        className="assistant-panel"
                        role="dialog"
                        aria-label="Mentors AI assistant"
                        initial={reduce ? false : { opacity: 0, y: 18, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <header className="assistant-head">
                            <div className="assistant-id">
                                <span className="ai-orb ai-orb-sm" aria-hidden="true" />
                                <div>
                                    <strong>Mentors AI</strong>
                                    <span className="live-row">
                                        <i className="live-dot" /> Model link
                                    </span>
                                </div>
                            </div>
                            <div className="assist-actions">
                                <button
                                    type="button"
                                    className={`icon-btn ${speakReplies ? 'is-hot' : ''}`}
                                    aria-pressed={speakReplies}
                                    aria-label="Speak replies"
                                    onClick={() => {
                                        setSpeakReplies(value => !value)
                                        if (speakReplies) window.speechSynthesis?.cancel()
                                    }}
                                >
                                    <Volume2 size={16} />
                                </button>
                                <button
                                    type="button"
                                    className="icon-btn"
                                    onClick={() => void clearMemory()}
                                    aria-label="Clear conversation"
                                >
                                    <Trash2 size={15} />
                                </button>
                                <button
                                    type="button"
                                    className="icon-btn"
                                    onClick={() => onOpenChange(false)}
                                    aria-label="Minimize assistant"
                                >
                                    <Minus size={16} />
                                </button>
                            </div>
                        </header>

                        <details className="assist-memory">
                            <summary>Saved preferences</summary>
                            <div className="assist-memory-grid">
                                <label>
                                    Level
                                    <select
                                        value={prefs.level}
                                        onChange={event =>
                                            setPrefs(current => ({
                                                ...current,
                                                level: event.target.value as Preferences['level'],
                                            }))
                                        }
                                    >
                                        <option value="">Infer</option>
                                        <option value="beginner">Beginner</option>
                                        <option value="intermediate">Intermediate</option>
                                        <option value="advanced">Advanced</option>
                                    </select>
                                </label>
                                <label>
                                    Language
                                    <select
                                        value={prefs.language}
                                        onChange={event =>
                                            setPrefs(current => ({
                                                ...current,
                                                language: event.target.value as Preferences['language'],
                                            }))
                                        }
                                    >
                                        <option value="auto">Match me</option>
                                        <option value="en">English</option>
                                        <option value="hi">Hindi</option>
                                        <option value="kn">Kannada</option>
                                        <option value="hinglish">Hinglish</option>
                                    </select>
                                </label>
                                <button type="button" className="ghost-button" onClick={clearSaved}>
                                    Clear saved info
                                </button>
                                <button type="button" className="ghost-button" onClick={onOpenLearning}>
                                    Learning desk
                                </button>
                            </div>
                        </details>

                        <div className="assistant-stream">
                            {messages.length === 0 && (
                                <p className="assistant-note">
                                    Ask in English, Hindi, Kannada, or Hinglish. I keep this conversation
                                    so follow-ups like “explain simply” still make sense.
                                </p>
                            )}
                            {error && <p className="assistant-note warn">{error}</p>}
                            {messages.map(msg => (
                                <article key={msg.id} className={`assist-bubble ${msg.role}`}>
                                    <span>{msg.role === 'model' ? 'MENTOR' : 'YOU'}</span>
                                    {msg.role === 'model' && msg.text ? (
                                        <FormattedReply text={msg.text} />
                                    ) : (
                                        <p>{msg.text || (busy ? 'Generating answer…' : '…')}</p>
                                    )}
                                    {msg.sources && msg.sources.length > 0 && (
                                        <ul className="assist-sources">
                                            {msg.sources.map(source => (
                                                <li key={source.url}>
                                                    <a href={source.url} target="_blank" rel="noreferrer">
                                                        {source.title || source.url}
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </article>
                            ))}
                            {busy && (
                                <div className="typing" aria-live="polite" aria-label="Generating answer">
                                    <span />
                                    <span />
                                    <span />
                                </div>
                            )}
                            <div ref={endRef} />
                        </div>

                        {messages.length === 0 && (
                            <div className="assist-suggestions">
                                {SUGGESTIONS.map(prompt => (
                                    <button key={prompt} type="button" onClick={() => void send(prompt)} disabled={busy}>
                                        {prompt}
                                    </button>
                                ))}
                            </div>
                        )}

                        <form
                            className="assist-composer"
                            onSubmit={event => {
                                event.preventDefault()
                                void send(draft)
                            }}
                        >
                            {attachment && <p className="file-chip">{attachment.name}</p>}
                            <label className="sr-only" htmlFor="assist-input">
                                Message Mentors AI
                            </label>
                            <textarea
                                id="assist-input"
                                rows={2}
                                value={draft}
                                placeholder="Ask anything. Follow-ups stay in context."
                                disabled={busy}
                                onChange={event => setDraft(event.target.value)}
                                onKeyDown={event => {
                                    if (event.key === 'Enter' && !event.shiftKey) {
                                        event.preventDefault()
                                        void send(draft)
                                    }
                                }}
                            />
                            <div className="assist-actions">
                                <input
                                    ref={fileRef}
                                    className="sr-only"
                                    type="file"
                                    accept=".pdf,.txt,.md,.json,.csv,.py,.js,.ts,.tsx,.jsx,.java,.c,.cpp,.h,.css,.html,.sql,image/*"
                                    onChange={event => {
                                        const file = event.target.files?.[0]
                                        event.target.value = ''
                                        if (!file) return
                                        void readAttachment(file)
                                            .then(setAttachment)
                                            .catch(err =>
                                                setError(err instanceof Error ? err.message : 'Could not read that file.'),
                                            )
                                    }}
                                />
                                <button
                                    type="button"
                                    className="icon-btn"
                                    aria-label="Attach a file"
                                    onClick={() => fileRef.current?.click()}
                                >
                                    <Paperclip size={16} />
                                </button>
                                <button
                                    type="button"
                                    className={`icon-btn ${listening ? 'is-hot' : ''}`}
                                    onClick={startVoice}
                                    aria-label="Voice input"
                                    disabled={busy}
                                >
                                    <Mic size={16} />
                                </button>
                                <button type="submit" className="primary-button compact" disabled={!draft.trim() || busy}>
                                    <Send size={14} /> Send
                                </button>
                            </div>
                            {voiceNote && <p className="voice-note">{voiceNote}</p>}
                        </form>
                    </motion.section>
                )}
            </AnimatePresence>

            <button
                type="button"
                className="assistant-launcher"
                onClick={() => onOpenChange(!open)}
                aria-expanded={open}
                aria-label={open ? 'Hide AI assistant' : 'Open AI assistant'}
            >
                <span className="ai-orb" aria-hidden="true" />
                <span className="launcher-copy">
                    <Sparkles size={14} />
                    {open ? 'Minimize' : 'Ask Mentors AI'}
                </span>
            </button>
        </div>
    )
}
