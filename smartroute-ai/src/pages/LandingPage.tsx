import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Bell,
  Bus,
  Clock3,
  Play,
  Radio,
  Route,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react'
import { VideoBackdrop } from '../components/VideoBackdrop'
import { RouteMap } from '../components/RouteMap'
import { FEATURES, PLANS } from '../demo/data'
import { useDemo } from '../demo/store'

const ICONS = {
  radio: Radio,
  route: Route,
  clock: Clock3,
  shield: ShieldCheck,
  badge: BadgeCheck,
  bell: Bell,
  alert: TriangleAlert,
  fleet: Bus,
}

export function LandingPage() {
  const { hash } = useLocation()
  const demo = useDemo()
  const [progress, setProgress] = useState(0.42)
  const [plan, setPlan] = useState<(typeof PLANS)[number] | null>(null)
  const [sent, setSent] = useState('')
  const [contactError, setContactError] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [email, setEmail] = useState('')

  useEffect(() => {
    if (!hash) return
    document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      setProgress(((now - start) / 16000) % 1)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const submitInquiry = (event: FormEvent) => {
    event.preventDefault()
    if (schoolName.trim().length < 2) {
      setContactError('Enter the school name.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setContactError('Enter a valid email address.')
      return
    }
    setContactError('')
    demo.addMessage({
      from: schoolName.trim(),
      role: 'Inquiry',
      body: `Demo inquiry from ${email.trim()}. Not sent to a server.`,
    })
    setSent(`Saved in this browser for ${schoolName.trim()}. Nothing was emailed.`)
    setSchoolName('')
    setEmail('')
  }

  return (
    <div>
      <section className="sr-hero">
        <VideoBackdrop />
        <div className="sr-wrap sr-hero-grid">
          <div>
            <div className="sr-kicker">
              <span className="sr-pill"><i /> AI-powered school mobility</span>
            </div>
            <h1 className="sr-display">
              Every School Journey, <span className="sr-grad">Smarter & Safer.</span>
            </h1>
            <p className="lede">
              Real-time school bus tracking, intelligent route optimization, and proactive student safety. Bringing parents, schools, and drivers together in one intelligent platform.
            </p>
            <div className="sr-cta-row">
              <Link className="sr-btn sr-btn-primary" to="/#features">
                Explore Platform <ArrowRight size={16} />
              </Link>
              <Link className="sr-btn sr-btn-ghost" to="/track">
                <Play size={15} /> Watch Live Demo
              </Link>
            </div>
            <p className="sr-live-note">
              Sample fleet in this demo: 3 buses, 93 students. Marker motion is simulated.
            </p>
          </div>
          <div className="sr-stage" aria-label="Product preview cards">
            <article className="sr-card span-2">
              <div className="sr-card-label">
                Live bus tracking
                <span className="sr-pill"><i /> Live</span>
              </div>
              <div style={{ marginTop: 10, borderRadius: 12, overflow: 'hidden', height: 92 }}>
                <RouteMap progress={progress} compact />
              </div>
              <strong>SR-14 · Indiranagar Loop</strong>
              <div className="sr-bar"><span style={{ width: '64%' }} /></div>
              <p>Sample arrival 08:25 AM · route snapshot 64% complete</p>
            </article>
            <article className="sr-card">
              <div className="sr-card-label">Student safety <ShieldCheck size={14} color="#5ee0a0" /></div>
              <strong>Pickup confirmed</strong>
              <p>Kabir Mehta is marked boarded. Ananya Sharma is still at the stop in this sample.</p>
            </article>
            <article className="sr-card">
              <div className="sr-card-label">Arrival prediction <Clock3 size={14} /></div>
              <strong>08:25 AM</strong>
              <p>AI sample window. No delay on SR-14. Countdown below is decorative.</p>
              <Countdown />
            </article>
            <article className="sr-card">
              <div className="sr-card-label">Driver verification <BadgeCheck size={14} /></div>
              <strong>Meera Krishnan</strong>
              <p>Force Traveller · KA 03 EM 4418 · identity marked verified in sample records.</p>
            </article>
            <article className="sr-card">
              <div className="sr-card-label">AI intelligence <Activity size={14} /></div>
              <strong>Moderate traffic</strong>
              <p>Sample model suggests keeping the current loop. Recommendations are not live traffic.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="sr-section" id="features" style={{ scrollMarginTop: 100 }}>
        <div className="sr-wrap">
          <div className="sr-kicker">Platform</div>
          <h2 className="sr-display">The morning, made visible.</h2>
          <p className="intro">
            Eight capabilities schools ask for, shown with sample routes instead of a generic feature grid.
          </p>
          <div className="sr-feature-grid">
            {FEATURES.map(feature => {
              const Icon = ICONS[feature.icon]
              return (
                <article key={feature.title} className="sr-panel">
                  <div className="sr-icon"><Icon size={18} /></div>
                  <h3>{feature.title}</h3>
                  <p>{feature.copy}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="sr-section" id="how" style={{ scrollMarginTop: 100, paddingTop: 20 }}>
        <div className="sr-wrap">
          <div className="sr-kicker">How it works</div>
          <h2 className="sr-display">Connect. Track. Protect.</h2>
          <div className="sr-steps">
            <article className="sr-step">
              <em>01</em>
              <h3>Connect</h3>
              <p className="sr-muted">Schools register buses, drivers, routes, and students in one transport office.</p>
            </article>
            <article className="sr-step">
              <em>02</em>
              <h3>Track</h3>
              <p className="sr-muted">Parents follow the assigned bus and receive pickup, delay, and drop-off updates.</p>
            </article>
            <article className="sr-step">
              <em>03</em>
              <h3>Protect</h3>
              <p className="sr-muted">Sample intelligence flags delays, document gaps, and unusual route changes for review.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="sr-section" id="schools" style={{ scrollMarginTop: 100, paddingTop: 10 }}>
        <div className="sr-wrap sr-split">
          <div>
            <div className="sr-kicker">For schools</div>
            <h2 className="sr-display">A transport office that stays calm at 7:40.</h2>
            <p className="intro">
              See which buses are moving, which students have boarded, and which documents need a look — before the phone starts ringing.
            </p>
            <Link className="sr-btn sr-btn-primary" to="/school" style={{ marginTop: 22 }}>
              Open school demo <ArrowRight size={16} />
            </Link>
          </div>
          <div className="sr-panel">
            <div className="sr-demo-tag">Sample network</div>
            <div className="sr-stat-row" style={{ marginTop: 16 }}>
              <div className="sr-stat"><strong>93</strong><span>Students on routes</span></div>
              <div className="sr-stat"><strong>3</strong><span>Active buses</span></div>
              <div className="sr-stat"><strong>1</strong><span>Delay to review</span></div>
            </div>
            <p style={{ marginTop: 16 }}>Northlight Public School is a fictional campus used only for this demonstration.</p>
          </div>
        </div>
      </section>

      <section className="sr-section" id="safety" style={{ scrollMarginTop: 100, paddingTop: 10 }}>
        <div className="sr-wrap">
          <div className="sr-kicker">Trust</div>
          <h2 className="sr-display">Safety isn’t an option. It’s the product.</h2>
          <div className="sr-safety-grid">
            {[
              ['Verified drivers', 'Each bus shows the assigned driver and a sample licence reference.'],
              ['Pickup confirmation', 'Boarding is a deliberate tap, visible to the parent in this demo.'],
              ['Route deviation', 'Unexpected changes can be flagged. The control here is simulated.'],
              ['Emergency path', 'The driver can raise a demo alert. It does not dial emergency services.'],
              ['Parent accounts', 'Sign-in stays in this browser. There is no live identity provider.'],
              ['Student information', 'Names you add never leave this device.'],
            ].map(([title, copy]) => (
              <article key={title} className="sr-panel">
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sr-section" id="pricing" style={{ scrollMarginTop: 100, paddingTop: 10 }}>
        <div className="sr-wrap">
          <div className="sr-kicker">Pricing</div>
          <h2 className="sr-display">Illustrative plans.</h2>
          <p className="intro">
            These figures can be edited later. They are not actual commercial prices and choosing a plan does not create a subscription.
          </p>
          <div className="sr-price-grid">
            {PLANS.map(item => (
              <article key={item.id} className={`sr-panel sr-price ${'featured' in item && item.featured ? 'is-featured' : ''}`}>
                <div className="sr-kicker">{item.audience}</div>
                <h3 style={{ fontSize: 24 }}>{item.name}</h3>
                <div className="amount">{item.price}<span style={{ fontSize: 16, color: '#93a0b5' }}>{item.cadence}</span></div>
                <ul>
                  {item.points.map(point => <li key={point}>{point}</li>)}
                </ul>
                <button type="button" className="sr-btn sr-btn-primary" onClick={() => setPlan(item)}>
                  Request {item.name}
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sr-section" style={{ paddingTop: 10 }}>
        <div className="sr-wrap">
          <div className="sr-kicker">Voices</div>
          <h2 className="sr-display">What a morning could sound like.</h2>
          <p className="intro">Demo testimonials. These are not quotes from customers.</p>
          <div className="sr-quote-grid">
            {[
              ['Parent', 'Priya S.', 'I stopped refreshing three different chats. The pickup mark was enough.'],
              ['School administrator', 'Northlight office', 'The delay on Whitefield was visible before the first parent called.'],
              ['Transport manager', 'Fleet desk', 'Documents and live exceptions finally sit on the same screen.'],
            ].map(([role, name, quote]) => (
              <article key={name} className="sr-panel sr-quote">
                <span className="sr-demo-tag">Demo</span>
                <p style={{ color: '#f4f7fb', fontSize: 16, marginTop: 16 }}>“{quote}”</p>
                <strong style={{ display: 'block', marginTop: 16 }}>{name}</strong>
                <span className="sr-muted">{role}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="sr-section" id="about" style={{ scrollMarginTop: 100, paddingTop: 0 }}>
        <div className="sr-wrap sr-split">
          <div>
            <div className="sr-kicker">About</div>
            <h2 className="sr-display">Built for the school run.</h2>
            <p className="intro">
              SMARTROUTE AI is a product demonstration of how parents, schools, and drivers can share one calm picture of the journey. It is not connected to a city’s buses.
            </p>
          </div>
          <form id="contact" className="sr-panel" style={{ scrollMarginTop: 100 }} onSubmit={submitInquiry}>
            <h3>Contact the demo desk</h3>
            <div className="sr-field" style={{ marginTop: 12 }}>
              <span>School name</span>
              <input className="sr-input" value={schoolName} onChange={event => setSchoolName(event.target.value)} />
            </div>
            <div className="sr-field" style={{ marginTop: 10 }}>
              <span>Email</span>
              <input className="sr-input" value={email} onChange={event => setEmail(event.target.value)} />
            </div>
            {contactError && <p className="sr-error">{contactError}</p>}
            {sent && <p className="sr-muted">{sent}</p>}
            <button className="sr-btn sr-btn-primary" style={{ marginTop: 14 }} type="submit">
              Save inquiry
            </button>
          </form>
        </div>
      </section>

      {plan && (
        <div className="sr-modal-back" onClick={() => setPlan(null)}>
          <div className="sr-modal" role="dialog" aria-modal="true" aria-labelledby="plan-title" onClick={event => event.stopPropagation()}>
            <div className="sr-demo-tag">Not a purchase</div>
            <h3 id="plan-title" style={{ fontSize: 28 }} className="sr-display">{plan.name}</h3>
            <p className="sr-muted">
              {plan.price} is illustrative. Confirming here only stores a note in this browser.
            </p>
            <button
              type="button"
              className="sr-btn sr-btn-primary"
              onClick={() => {
                demo.addMessage({
                  from: 'Pricing desk',
                  role: 'Plan interest',
                  body: `Demo interest recorded for the ${plan.name} plan.`,
                })
                setPlan(null)
                setSent(`${plan.name} interest saved in this demo only.`)
              }}
            >
              Record interest
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Countdown() {
  const [seconds, setSeconds] = useState(12 * 60 + 40)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds(value => (value > 0 ? value - 1 : 12 * 60 + 40))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0')
  const secs = String(seconds % 60).padStart(2, '0')
  return <p>Demo countdown {mins}:{secs}</p>
}
