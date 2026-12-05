import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RouteMap } from '../components/RouteMap'
import { useDemo } from '../demo/store'

export function TrackingPage() {
  const { buses, pausedBuses } = useDemo()
  const [busId, setBusId] = useState(buses[0].id)
  const [progress, setProgress] = useState(0.2)
  const bus = buses.find(item => item.id === busId) ?? buses[0]
  const paused = pausedBuses.includes(bus.id)

  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      if (!paused) setProgress(((now - start) / 18000) % 1)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [busId, paused])

  return (
    <div className="sr-page">
      <div className="sr-wrap">
        <div className="sr-banner" style={{ marginBottom: 16 }}>
          Simulated demo map. The bus marker loops a drawn route. Speed, ETA, and completion are fixed sample values, not live GPS.
        </div>
        <div className="sr-page-head">
          <div>
            <div className="sr-kicker">Tracking</div>
            <h1 className="sr-display">Fleet, in one glance.</h1>
          </div>
          <Link className="sr-btn sr-btn-ghost sr-btn-tiny" to="/parent">Open as a parent</Link>
        </div>
        <div className="sr-layout">
          <div className="sr-map-shell">
            <RouteMap progress={paused ? bus.progress / 100 : progress} />
          </div>
          <aside className="sr-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="sr-chip-row">
              {buses.map(item => (
                <button
                  key={item.id}
                  type="button"
                  className={`sr-chip ${item.id === bus.id ? 'is-on' : ''}`}
                  onClick={() => setBusId(item.id)}
                >
                  {item.code}
                </button>
              ))}
            </div>
            <div>
              <div className="sr-kicker">{paused ? 'Paused in demo' : 'Sample route'}</div>
              <h2 className="sr-display" style={{ fontSize: 32, margin: '6px 0' }}>{bus.route}</h2>
              <p className="sr-muted">{bus.area}</p>
            </div>
            <div className="sr-stat-row">
              <div className="sr-stat"><strong>{bus.speedKmh}</strong><span>km/h sample</span></div>
              <div className="sr-stat"><strong>{bus.progress}%</strong><span>completion</span></div>
              <div className="sr-stat"><strong>{bus.eta}</strong><span>arrival window</span></div>
            </div>
            <p className="sr-muted">Traffic in the sample model: {bus.traffic}. {bus.delayMin ? `${bus.delayMin} min delay.` : 'No delay listed.'}</p>
            <div className="sr-bar"><span style={{ width: `${bus.progress}%` }} /></div>
            <div>
              <strong>{bus.driver}</strong>
              <p className="sr-muted">{bus.vehicle} · {bus.plate}</p>
              <p className="sr-muted">{bus.verified ? 'Driver marked verified in sample records.' : 'Unverified'} Licence {bus.license}.</p>
            </div>
            <p className="sr-muted">{bus.students} students assigned on this sample route. Stops shown: depot, Indiranagar, Domlur, school gate.</p>
          </aside>
        </div>
      </div>
    </div>
  )
}
