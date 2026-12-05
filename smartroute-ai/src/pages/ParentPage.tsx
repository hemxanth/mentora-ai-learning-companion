import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDemo } from '../demo/store'

export function ParentPage() {
  const demo = useDemo()
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('')
  const [stop, setStop] = useState('')
  const [busId, setBusId] = useState(demo.buses[0].id)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [noteError, setNoteError] = useState('')
  const mine = demo.students.slice(0, 6)
  const selected = mine[0]
  const bus = demo.buses.find(item => item.id === selected?.busId)

  if (demo.session?.role !== 'parent') {
    return (
      <Gate
        title="Parent workspace"
        copy="Sign in with the sample parent flow. The account stays in this browser and is not a real login."
        action={() => demo.login({ role: 'parent', name: 'Priya Sharma', email: 'priya@demo.school' })}
        label="Continue as Priya Sharma"
      />
    )
  }

  return (
    <div className="sr-page">
      <div className="sr-wrap">
        <div className="sr-banner" style={{ marginBottom: 16 }}>
          Signed in as {demo.session.name}. Demonstration account — not connected to a school identity system.
        </div>
        <div className="sr-page-head">
          <div>
            <div className="sr-kicker">Parent</div>
            <h1 className="sr-display">Good morning.</h1>
          </div>
          <button type="button" className="sr-btn sr-btn-ghost sr-btn-tiny" onClick={demo.logout}>Sign out</button>
        </div>
        <div className="sr-layout">
          <div style={{ display: 'grid', gap: 14 }}>
            {mine.map(student => {
              const assigned = demo.buses.find(item => item.id === student.busId)
              return (
                <article key={student.id} className="sr-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <strong>{student.name}</strong>
                      <p className="sr-muted">{student.grade} · {student.stop}</p>
                    </div>
                    <span className="sr-demo-tag">{student.pickup === 'confirmed' ? 'Pickup confirmed' : 'Waiting for pickup'}</span>
                  </div>
                  <p className="sr-muted">
                    {assigned?.code} · {assigned?.route} · sample ETA {assigned?.eta} · drop-off {student.dropoff}
                  </p>
                  <label className="sr-field">
                    <span>Assigned bus</span>
                    <select
                      className="sr-select"
                      value={student.busId}
                      onChange={event => demo.assignBus(student.id, event.target.value)}
                    >
                      {demo.buses.map(item => (
                        <option key={item.id} value={item.id}>{item.code} · {item.route}</option>
                      ))}
                    </select>
                  </label>
                </article>
              )
            })}
            <form
              className="sr-panel"
              onSubmit={event => {
                event.preventDefault()
                if (name.trim().length < 2 || grade.trim().length < 2 || stop.trim().length < 3) {
                  setError('Add a name, grade, and stop.')
                  return
                }
                demo.addStudent({ name: name.trim(), grade: grade.trim(), stop: stop.trim(), busId })
                setName('')
                setGrade('')
                setStop('')
                setError('')
              }}
            >
              <h3>Add a student</h3>
              <div className="sr-field" style={{ marginTop: 10 }}><span>Name</span><input className="sr-input" value={name} onChange={event => setName(event.target.value)} /></div>
              <div className="sr-field" style={{ marginTop: 8 }}><span>Grade</span><input className="sr-input" value={grade} onChange={event => setGrade(event.target.value)} /></div>
              <div className="sr-field" style={{ marginTop: 8 }}><span>Stop</span><input className="sr-input" value={stop} onChange={event => setStop(event.target.value)} /></div>
              <div className="sr-field" style={{ marginTop: 8 }}>
                <span>Bus</span>
                <select className="sr-select" value={busId} onChange={event => setBusId(event.target.value)}>
                  {demo.buses.map(item => <option key={item.id} value={item.id}>{item.code}</option>)}
                </select>
              </div>
              {error && <p className="sr-error">{error}</p>}
              <button className="sr-btn sr-btn-primary" style={{ marginTop: 12 }} type="submit">Save student</button>
            </form>
          </div>
          <aside style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
            <article className="sr-panel">
              <div className="sr-kicker">Journey</div>
              <h3>{bus ? `${bus.code} · ${bus.eta}` : 'No bus'}</h3>
              <p>{bus ? `${bus.traffic} traffic in the sample model. ${bus.delayMin ? `${bus.delayMin} min delay.` : 'On the sample window.'}` : ''}</p>
              <Link to="/track">Open the tracking demo</Link>
              <div style={{ marginTop: 12 }}>
                {demo.history.slice(0, 5).map(item => (
                  <p key={item.id} className="sr-muted">{item.time} — {item.label}</p>
                ))}
              </div>
            </article>
            <article className="sr-panel">
              <h3>Notices</h3>
              {demo.alerts.slice(0, 3).map(alert => (
                <p key={alert.id} className="sr-muted"><strong style={{ color: '#f4f7fb' }}>{alert.title}.</strong> {alert.detail}</p>
              ))}
            </article>
            <form
              className="sr-panel"
              onSubmit={event => {
                event.preventDefault()
                if (note.trim().length < 8) {
                  setNoteError('Write at least a short message.')
                  return
                }
                demo.addMessage({ from: demo.session!.name, role: 'Parent', body: note.trim() })
                setNote('')
                setNoteError('')
              }}
            >
              <h3>Contact the transport desk</h3>
              <textarea className="sr-textarea" value={note} onChange={event => setNote(event.target.value)} placeholder="This stays in the demo inbox." />
              {noteError && <p className="sr-error">{noteError}</p>}
              <button className="sr-btn sr-btn-ghost" type="submit">Send to demo inbox</button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  )
}

export function Gate({
  title,
  copy,
  action,
  label,
}: {
  title: string
  copy: string
  action: () => void
  label: string
}) {
  return (
    <div className="sr-page">
      <div className="sr-wrap" style={{ maxWidth: 640 }}>
        <div className="sr-panel">
          <div className="sr-demo-tag">Demonstration</div>
          <h1 className="sr-display" style={{ fontSize: 48 }}>{title}</h1>
          <p className="sr-muted">{copy}</p>
          <div className="sr-cta-row">
            <button type="button" className="sr-btn sr-btn-primary" onClick={action}>{label}</button>
            <Link className="sr-btn sr-btn-ghost" to="/login">Use the sign-in form</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
