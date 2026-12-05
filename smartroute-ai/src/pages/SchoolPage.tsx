import { useMemo, useState } from 'react'
import { ON_TIME_WEEK, ROUTE_OPTIONS } from '../demo/data'
import { useDemo } from '../demo/store'
import { Gate } from './ParentPage'

export function SchoolPage() {
  const demo = useDemo()
  const [filter, setFilter] = useState<'all' | 'delayed' | 'clear'>('all')
  const [reportNote, setReportNote] = useState('')

  const rows = useMemo(
    () =>
      demo.buses.filter(bus => {
        if (filter === 'delayed') return bus.delayMin > 0
        if (filter === 'clear') return bus.delayMin === 0
        return true
      }),
    [demo.buses, filter],
  )

  if (demo.session?.role !== 'school') {
    return (
      <Gate
        title="School transport office"
        copy="Open the sample administrator session. Fleet numbers are demonstration data."
        action={() => demo.login({ role: 'school', name: 'Northlight Admin', email: 'admin@northlight.demo' })}
        label="Continue as Northlight Admin"
      />
    )
  }

  const boarded = demo.students.filter(student => student.pickup === 'confirmed').length
  const activeBuses = demo.buses.filter(bus => !demo.pausedBuses.includes(bus.id)).length

  const downloadReport = () => {
    const lines = [
      'SMARTROUTE AI — sample daily transport report',
      'This file is generated in the browser. It is not an official school record.',
      '',
      `Active buses: ${activeBuses}`,
      `Students with pickup confirmation: ${boarded} of ${demo.students.length}`,
      `Applied route sample: ${demo.appliedRoute}`,
      '',
      ...demo.alerts.map(alert => `${alert.at} ${alert.title} — ${alert.detail}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'smartroute-demo-report.txt'
    link.click()
    URL.revokeObjectURL(url)
    setReportNote('Downloaded a text report from the current demo state.')
  }

  return (
    <div className="sr-page">
      <div className="sr-wrap" style={{ display: 'grid', gap: 16 }}>
        <div className="sr-banner">
          School demonstration for a fictional campus. Charts and alerts use sample fleet data.
        </div>
        <div className="sr-page-head">
          <div>
            <div className="sr-kicker">School admin · {demo.session.name}</div>
            <h1 className="sr-display">This morning’s fleet.</h1>
          </div>
          <button type="button" className="sr-btn sr-btn-ghost sr-btn-tiny" onClick={demo.logout}>Sign out</button>
        </div>
        <div className="sr-stat-row">
          <article className="sr-panel sr-stat"><strong>{demo.students.length}</strong><span>Students in demo</span></article>
          <article className="sr-panel sr-stat"><strong>{demo.buses.length}</strong><span>Buses</span></article>
          <article className="sr-panel sr-stat"><strong>{activeBuses}</strong><span>Routes running</span></article>
          <article className="sr-panel sr-stat"><strong>{demo.buses.length}</strong><span>Drivers assigned</span></article>
        </div>
        <div className="sr-layout">
          <article className="sr-panel">
            <h3>On-time sample, this week</h3>
            <svg viewBox="0 0 360 140" role="img" aria-label="Sample on-time chart" style={{ width: '100%', height: 160 }}>
              {ON_TIME_WEEK.map((item, index) => (
                <g key={item.day} transform={`translate(${20 + index * 56} 10)`}>
                  <rect x="10" y={110 - item.value} width="24" height={item.value} rx="6" fill="#7ee7f0" opacity="0.85" />
                  <text x="14" y="126" fill="#93a0b5" fontSize="11">{item.day}</text>
                </g>
              ))}
            </svg>
            <p className="sr-muted">Illustrative percentages, not measured arrivals.</p>
          </article>
          <article className="sr-panel">
            <h3>Exceptions</h3>
            {demo.alerts.slice(0, 4).map(alert => (
              <p key={alert.id}><strong>{alert.title}</strong><br /><span className="sr-muted">{alert.detail}</span></p>
            ))}
          </article>
        </div>
        <article className="sr-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <h3>Live fleet monitor</h3>
            <div className="sr-chip-row">
              {(['all', 'delayed', 'clear'] as const).map(item => (
                <button key={item} type="button" className={`sr-chip ${filter === item ? 'is-on' : ''}`} onClick={() => setFilter(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>
          <table className="sr-table">
            <thead>
              <tr><th>Bus</th><th>Route</th><th>Driver</th><th>Traffic</th><th>Docs</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map(bus => (
                <tr key={bus.id}>
                  <td>{bus.code}</td>
                  <td>{bus.route}{demo.pausedBuses.includes(bus.id) ? ' · paused' : ''}</td>
                  <td>{bus.driver}</td>
                  <td>{bus.traffic}{bus.delayMin ? ` · +${bus.delayMin}m` : ''}</td>
                  <td>{bus.docs}</td>
                  <td>
                    <button type="button" className="sr-chip" onClick={() => demo.toggleBus(bus.id)}>
                      {demo.pausedBuses.includes(bus.id) ? 'Resume' : 'Pause'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
        <div className="sr-layout">
          <article className="sr-panel">
            <h3>Route intelligence</h3>
            <p className="sr-muted">Applied in this demo: {demo.appliedRoute}. These options are sample comparisons, not a live optimizer.</p>
            {ROUTE_OPTIONS.map(option => (
              <div key={option.id} style={{ marginTop: 12 }}>
                <strong>{option.name}</strong>
                <p className="sr-muted">{option.minutes} min · {option.km} km · {option.note}</p>
                <button type="button" className="sr-chip" onClick={() => demo.setAppliedRoute(option.name)}>Use this sample</button>
              </div>
            ))}
          </article>
          <article className="sr-panel">
            <h3>Drivers and vehicles</h3>
            {demo.buses.map(bus => (
              <p key={bus.id}>
                <strong>{bus.driver}</strong> · {bus.vehicle}<br />
                <span className="sr-muted">{bus.verified ? 'Verified in sample records' : 'Needs review'} · {bus.license} · {bus.docs}</span>
              </p>
            ))}
          </article>
        </div>
        <div className="sr-layout">
          <article className="sr-panel">
            <h3>Parent messages</h3>
            {demo.messages.map(message => (
              <p key={message.id}><strong>{message.from}</strong> · {message.role}<br /><span className="sr-muted">{message.body}</span></p>
            ))}
          </article>
          <article className="sr-panel">
            <h3>Daily report</h3>
            <p className="sr-muted">Attendance in this demo: {boarded} pickups confirmed of {demo.students.length} listed students.</p>
            <button type="button" className="sr-btn sr-btn-primary" onClick={downloadReport}>Download sample report</button>
            {reportNote && <p className="sr-muted">{reportNote}</p>}
          </article>
        </div>
      </div>
    </div>
  )
}
