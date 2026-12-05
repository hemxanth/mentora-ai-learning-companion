import { useState } from 'react'
import { useDemo } from '../demo/store'
import { Gate } from './ParentPage'

const STEPS = ['Leave the depot', 'Indiranagar 100ft Road', 'Domlur Inner Circle', 'School gate']

export function DriverPage() {
  const demo = useDemo()
  const [emergencyOpen, setEmergencyOpen] = useState(false)
  const [step, setStep] = useState(0)
  const bus = demo.buses[0]
  const riders = demo.students.filter(student => student.busId === bus.id)

  if (demo.session?.role !== 'driver') {
    return (
      <Gate
        title="Driver view"
        copy="This phone layout is a demonstration for the assigned sample route SR-14."
        action={() => demo.login({ role: 'driver', name: 'Meera Krishnan', email: 'meera@fleet.demo' })}
        label="Continue as Meera Krishnan"
      />
    )
  }

  return (
    <div className="sr-page">
      <div className="sr-driver">
        <div className="sr-banner">
          Driver demonstration. Confirmations update the parent view in this browser. They are not sent to a school server.
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          <div>
            <div className="sr-kicker">{bus.code}</div>
            <h1 className="sr-display" style={{ fontSize: 34, margin: '6px 0' }}>{bus.route}</h1>
            <p className="sr-muted">{demo.session.name} · {bus.vehicle}</p>
          </div>
          <button type="button" className="sr-chip" onClick={demo.logout}>Exit</button>
        </div>
        <button
          type="button"
          className="sr-btn sr-btn-primary sr-big"
          style={{ marginTop: 16 }}
          onClick={() => demo.setJourney(!demo.journeyActive)}
        >
          {demo.journeyActive ? 'End journey' : 'Start journey'}
        </button>
        {demo.journeyActive && (
          <div className="sr-banner" style={{ marginTop: 12 }}>
            {demo.deviation
              ? 'Simulated deviation is on. The school demo list has a sample alert. No GPS system detected this.'
              : 'Simulated: no route deviation.'}
            <button type="button" className="sr-chip" style={{ marginLeft: 8 }} onClick={() => demo.setDeviation(!demo.deviation)}>
              {demo.deviation ? 'Clear sample' : 'Run deviation sample'}
            </button>
          </div>
        )}
        <div style={{ marginTop: 18, display: 'grid', gap: 10 }}>
          {riders.map(student => (
            <article key={student.id} className="sr-panel">
              <strong>{student.name}</strong>
              <p className="sr-muted">{student.stop}</p>
              <div className="sr-chip-row">
                <button
                  type="button"
                  className="sr-btn sr-btn-ghost sr-btn-tiny"
                  disabled={!demo.journeyActive}
                  onClick={() => demo.setPickup(student.id, student.pickup === 'confirmed' ? 'pending' : 'confirmed')}
                >
                  {student.pickup === 'confirmed' ? 'Pickup confirmed' : 'Confirm pickup'}
                </button>
                <button
                  type="button"
                  className="sr-btn sr-btn-ghost sr-btn-tiny"
                  disabled={!demo.journeyActive || student.pickup !== 'confirmed'}
                  onClick={() => demo.setDropoff(student.id, student.dropoff === 'confirmed' ? 'pending' : 'confirmed')}
                >
                  {student.dropoff === 'confirmed' ? 'Drop-off confirmed' : 'Confirm drop-off'}
                </button>
              </div>
            </article>
          ))}
          {riders.length === 0 && <p className="sr-muted">No students are assigned to SR-14 in this demo.</p>}
        </div>
        <article className="sr-panel" style={{ marginTop: 14 }}>
          <h3>Navigation sample</h3>
          <p>{STEPS[step]}</p>
          <button
            type="button"
            className="sr-btn sr-btn-ghost sr-btn-tiny"
            onClick={() => setStep(value => (value + 1) % STEPS.length)}
          >
            Next sample instruction
          </button>
        </article>
        <button
          type="button"
          className="sr-btn sr-big"
          style={{ marginTop: 14, background: '#3a1c1c', color: '#ffd0c8', border: '1px solid #6b3030' }}
          onClick={() => setEmergencyOpen(true)}
        >
          Emergency
        </button>
      </div>
      {emergencyOpen && (
        <div className="sr-modal-back" onClick={() => setEmergencyOpen(false)}>
          <div className="sr-modal" role="dialog" aria-modal="true" aria-labelledby="emergency-title" onClick={event => event.stopPropagation()}>
            <h3 id="emergency-title">This does not call for help</h3>
            <p className="sr-muted">
              Raising this alert only adds a row to the school demo. No parent, school phone, or emergency service is contacted.
            </p>
            <button
              type="button"
              className="sr-btn sr-btn-primary"
              onClick={() => {
                demo.addAlert({
                  tone: 'emergency',
                  title: 'Demo emergency mark from SR-14',
                  detail: 'Created by the driver view in this browser. No external notification was sent.',
                })
                setEmergencyOpen(false)
              }}
            >
              Add demo alert
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
