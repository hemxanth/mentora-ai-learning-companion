import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogoMark } from './Logo'
import { useDemo } from '../demo/store'

export function Footer() {
  const { reset } = useDemo()
  const [note, setNote] = useState('')

  return (
    <footer className="sr-footer">
      <div className="sr-wrap sr-footer-grid">
        <div>
          <div className="sr-brand">
            <span className="sr-mark">
              <LogoMark />
            </span>
            SMARTROUTE AI
          </div>
          <p className="sr-muted" style={{ maxWidth: 320, lineHeight: 1.6 }}>
            A school transportation demonstration. Tracking, accounts, and predictions on this site are sample data stored in your browser.
          </p>
          <div className="sr-socials" aria-label="Social placeholders">
            {['X', 'In', 'Ig'].map(label => (
              <button
                key={label}
                type="button"
                onClick={() =>
                  setNote('Demo only. SMARTROUTE AI does not have a public social account in this prototype.')
                }
              >
                {label}
              </button>
            ))}
          </div>
          {note && <p className="sr-muted" style={{ fontSize: 12 }}>{note}</p>}
        </div>
        <div>
          <h4>Product</h4>
          <Link to="/#about">About Us</Link>
          <Link to="/#features">Features</Link>
          <Link to="/parent">For Parents</Link>
          <Link to="/#schools">For Schools</Link>
          <Link to="/#contact">Contact</Link>
        </div>
        <div>
          <h4>Workspaces</h4>
          <Link to="/track">Live tracking</Link>
          <Link to="/parent">Parent dashboard</Link>
          <Link to="/school">School dashboard</Link>
          <Link to="/driver">Driver view</Link>
        </div>
        <div>
          <h4>Legal</h4>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms and Conditions</Link>
          <button type="button" className="linkish" onClick={reset}>
            Reset demo data
          </button>
        </div>
      </div>
      <div className="sr-wrap" style={{ marginTop: 28, color: '#93a0b5', fontSize: 12 }}>
        Background footage: city traffic at night, Pexels. Illustrative pricing is not a commercial offer.
      </div>
    </footer>
  )
}
