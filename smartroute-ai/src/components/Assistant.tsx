import { useMemo, useState } from 'react'
import { Send, Sparkles, X } from 'lucide-react'
import { useDemo } from '../demo/store'

interface ChatMessage {
  role: 'bot' | 'me'
  text: string
}

const SUGGESTIONS = ['When does the bus arrive?', 'Was pickup confirmed?', 'Is the route delayed?']

export function Assistant() {
  const demo = useDemo()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'bot',
      text: 'I can answer from the sample fleet in this browser. I am not connected to live GPS, a school database, or an AI operations service.',
    },
  ])

  const bus = useMemo(() => {
    const student = demo.students[0]
    return demo.buses.find(item => item.id === student?.busId) ?? demo.buses[0]
  }, [demo.buses, demo.students])

  const ask = (value: string) => {
    const question = value.trim()
    if (!question) return
    const answer = respond(question, demo.students, bus, demo.deviation, demo.journeyActive)
    setMessages(current => [
      ...current,
      { role: 'me', text: question },
      { role: 'bot', text: answer },
    ])
    setText('')
  }

  return (
    <div className="sr-assistant">
      {open && (
        <section className="sr-chat" aria-label="Sample AI assistant">
          <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>Route assistant</strong>
              <div className="sr-demo-tag" style={{ marginTop: 6 }}>Sample replies</div>
            </div>
            <button type="button" className="sr-chip" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X size={14} />
            </button>
          </header>
          <div className="sr-chat-log">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`sr-bubble ${message.role}`}>
                {message.text}
              </div>
            ))}
            <div className="sr-chip-row">
              {SUGGESTIONS.map(item => (
                <button key={item} type="button" className="sr-chip" onClick={() => ask(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <form
            onSubmit={event => {
              event.preventDefault()
              ask(text)
            }}
          >
            <input
              className="sr-input"
              value={text}
              onChange={event => setText(event.target.value)}
              placeholder="Ask about the sample route"
              aria-label="Message the sample assistant"
            />
            <button className="sr-btn sr-btn-primary sr-btn-tiny" type="submit" aria-label="Send">
              <Send size={14} />
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        className="sr-assistant-btn"
        aria-label="Open sample route assistant"
        onClick={() => setOpen(value => !value)}
      >
        <Sparkles size={22} />
      </button>
    </div>
  )
}

function respond(
  question: string,
  students: { name: string; pickup: string; dropoff: string; busId: string }[],
  bus: { code: string; route: string; eta: string; delayMin: number; traffic: string },
  deviation: boolean,
  journeyActive: boolean,
) {
  const q = question.toLowerCase()
  const lead = students[0]
  if (q.includes('pickup') || q.includes('board')) {
    const confirmed = students.filter(student => student.pickup === 'confirmed')
    return `Sample: ${confirmed.length} of ${students.length} listed students have a pickup confirmation. ${lead?.name ?? 'The first student'} is ${lead?.pickup === 'confirmed' ? 'confirmed' : 'still pending'}. This reads the demo state in your browser.`
  }
  if (q.includes('delay') || q.includes('traffic') || q.includes('deviat')) {
    return deviation
      ? 'Sample: a route deviation flag is on for SR-14. It was created inside this demo and is not a live GPS alert.'
      : `Sample: ${bus.code} on ${bus.route} shows ${bus.delayMin ? `${bus.delayMin} minutes late` : 'no delay'} with ${bus.traffic.toLowerCase()} traffic in the sample model.`
  }
  if (q.includes('safe') || q.includes('emergency')) {
    return 'Sample: safety status comes from pickup and drop-off marks in this demo. The emergency control does not call a school, parent, or emergency service.'
  }
  if (q.includes('driver') || q.includes('journey')) {
    return `Sample: the driver view journey is ${journeyActive ? 'started' : 'not started'}. Assigned demonstration bus is ${bus.code}.`
  }
  return `Sample: ${bus.code} on the ${bus.route} is listed with an arrival window of ${bus.eta}. That time is demonstration data, not a live prediction.`
}
