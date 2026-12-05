import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Role } from '../demo/data'
import { useDemo } from '../demo/store'
import { VideoBackdrop } from '../components/VideoBackdrop'

const ROLES: Array<{ id: Role; label: string }> = [
  { id: 'parent', label: 'Parent' },
  { id: 'school', label: 'School' },
  { id: 'driver', label: 'Driver' },
]

const SAMPLES: Record<Role, { name: string; email: string }> = {
  parent: { name: 'Priya Sharma', email: 'priya@demo.school' },
  school: { name: 'Northlight Admin', email: 'admin@northlight.demo' },
  driver: { name: 'Meera Krishnan', email: 'meera@fleet.demo' },
}

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useDemo()
  const [role, setRole] = useState<Role>('parent')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const enter = (nextRole: Role, nextName: string, nextEmail: string) => {
    login({ role: nextRole, name: nextName, email: nextEmail })
    navigate(nextRole === 'parent' ? '/parent' : nextRole === 'school' ? '/school' : '/driver')
  }

  return (
    <div className="sr-login">
      <VideoBackdrop />
      <form
        className="sr-panel sr-login-card"
        style={{ position: 'relative' }}
        onSubmit={event => {
          event.preventDefault()
          const next: Record<string, string> = {}
          if (name.trim().length < 2) next.name = 'Enter your name.'
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email.'
          if (password.length < 6) next.password = 'Use at least 6 characters.'
          setErrors(next)
          if (Object.keys(next).length) return
          enter(role, name.trim(), email.trim())
        }}
      >
        <div className="sr-demo-tag">Demonstration sign-in</div>
        <h1 className="sr-display" style={{ fontSize: 42, margin: '12px 0' }}>Get started</h1>
        <p className="sr-muted">
          Nothing is sent to a server. Any password of 6 or more characters opens the sample workspace.
        </p>
        <div className="sr-chip-row" style={{ margin: '14px 0' }}>
          {ROLES.map(item => (
            <button
              key={item.id}
              type="button"
              className={`sr-chip ${role === item.id ? 'is-on' : ''}`}
              onClick={() => setRole(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="sr-field"><span>Name</span><input className="sr-input" value={name} onChange={event => setName(event.target.value)} /></label>
        {errors.name && <p className="sr-error">{errors.name}</p>}
        <label className="sr-field" style={{ marginTop: 10 }}><span>Email</span><input className="sr-input" value={email} onChange={event => setEmail(event.target.value)} /></label>
        {errors.email && <p className="sr-error">{errors.email}</p>}
        <label className="sr-field" style={{ marginTop: 10 }}><span>Password</span><input className="sr-input" type="password" value={password} onChange={event => setPassword(event.target.value)} /></label>
        {errors.password && <p className="sr-error">{errors.password}</p>}
        <button className="sr-btn sr-btn-primary" style={{ marginTop: 16, width: '100%' }} type="submit">
          Enter {role} demo
        </button>
        <button
          className="sr-btn sr-btn-ghost"
          style={{ marginTop: 8, width: '100%' }}
          type="button"
          onClick={() => enter(role, SAMPLES[role].name, SAMPLES[role].email)}
        >
          Use sample {role} account
        </button>
      </form>
    </div>
  )
}
