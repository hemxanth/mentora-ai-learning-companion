import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { LogoMark } from './Logo'

const LINKS = [
  { to: '/#features', label: 'Features' },
  { to: '/#how', label: 'How It Works' },
  { to: '/#schools', label: 'For Schools' },
  { to: '/#pricing', label: 'Pricing' },
]

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`sr-nav ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <Link to="/" className="sr-brand" onClick={() => setOpen(false)}>
        <span className="sr-mark">
          <LogoMark />
        </span>
        <span>
          SMARTROUTE AI
          <small>SCHOOL MOBILITY</small>
        </span>
      </Link>
      <nav className="sr-nav-links" aria-label="Primary">
        <NavLink to="/" end onClick={() => setOpen(false)}>
          Home
        </NavLink>
        {LINKS.map(link => (
          <Link key={link.to} to={link.to} onClick={() => setOpen(false)}>
            {link.label}
          </Link>
        ))}
        <Link className="sr-login-mobile" to="/login" onClick={() => setOpen(false)}>
          Login
        </Link>
      </nav>
      <div className="sr-nav-actions">
        <Link className="sr-login-link" to="/login" style={{ fontSize: 14, padding: '8px 10px' }}>
          Login
        </Link>
        <Link className="sr-btn sr-btn-primary sr-btn-tiny" to="/login" onClick={() => setOpen(false)}>
          Get Started
        </Link>
        <button
          type="button"
          className="sr-menu-btn"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(value => !value)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>
    </header>
  )
}
