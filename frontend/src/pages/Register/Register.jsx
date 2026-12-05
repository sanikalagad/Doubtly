import React, { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import '../Login/Login.css'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const nameId = useId()
  const emailId = useId()
  const passId = useId()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const [notice, setNotice] = useState('')

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Enter your full name.'
    if (!form.email.trim()) e.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address.'
    if (!form.password) e.password = 'Create a password.'
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters.'
    return e
  }

  async function onSubmit(e) {
    e.preventDefault()
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length) { setNotice('Please fix the highlighted fields.'); return }
    setStatus('loading')
    try {
      await register(form)
      navigate('/')
    } catch (err) {
      setStatus('error')
      setNotice(err.message || 'Could not create your account.')
    }
  }

  function set(field, value) {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  return (
    <div className="login-page">
      <aside className="login-showcase" aria-label="About Doubtly">
        <div className="login-showcase__glow login-showcase__glow--one" aria-hidden="true" />
        <div className="login-showcase__glow login-showcase__glow--two" aria-hidden="true" />
        <div className="login-showcase__content">
          <span className="login-brand">
            <svg className="login-brand__icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M8 9.5A4.5 4.5 0 0 1 12.5 5h15A4.5 4.5 0 0 1 32 9.5v14a4.5 4.5 0 0 1-4.5 4.5H19l-8 6v-6h-.5A4.5 4.5 0 0 1 6 23.5V9.5Z" fill="currentColor" /><path d="M20 11.5a4.5 4.5 0 0 0-4.35 5.65l1.7-.45a2.7 2.7 0 1 1 3.8 2.6c-.7.33-1.15.95-1.15 1.7v.5h1.8v-.4c0-.35.2-.6.6-.8a4.5 4.5 0 0 0-2.4-8.6Z" fill="var(--color-primary)" /><circle cx="20" cy="23.7" r="1.3" fill="var(--color-primary)" /></svg>
            <span className="login-brand__name">Doubtly</span>
          </span>
          <h1>Join a community that loves to help.</h1>
          <p>Create your account, ask your first doubt, and start earning points by helping others.</p>
          <ul className="login-showcase__features" style={{ marginTop: 40 }}>
            <li>Free for students</li>
            <li>Ask with text & images</li>
            <li>Earn points & badges</li>
          </ul>
        </div>
      </aside>

      <main className="login-panel">
        <div className="login-card">
          <div className="login-card__mobile-brand">
            <span className="login-brand"><span className="login-brand__name" style={{ color: '#312e81' }}>Doubtly</span></span>
          </div>
          <header className="login-card__header">
            <h2>Create your account</h2>
            <p>It takes less than a minute.</p>
          </header>

          {notice && <div className="login-alert" role="alert"><div><strong>There is a problem</strong><p>{notice}</p></div></div>}

          <form className="login-form" onSubmit={onSubmit} noValidate>
            <div className="login-field">
              <label htmlFor={nameId}>Full name</label>
              <div className="login-input-wrap">
                <input className="input" id={nameId} name="name" type="text" autoComplete="name" placeholder="Your name" value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={Boolean(errors.name)} style={{ paddingLeft: 16 }} />
              </div>
              {errors.name && <p className="login-field-error">{errors.name}</p>}
            </div>
            <div className="login-field">
              <label htmlFor={emailId}>Email address</label>
              <div className="login-input-wrap">
                <input className="input" id={emailId} name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => set('email', e.target.value)} aria-invalid={Boolean(errors.email)} style={{ paddingLeft: 16 }} />
              </div>
              {errors.email && <p className="login-field-error">{errors.email}</p>}
            </div>
            <div className="login-field">
              <label htmlFor={passId}>Password</label>
              <div className="login-input-wrap">
                <input className="input" id={passId} name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={(e) => set('password', e.target.value)} aria-invalid={Boolean(errors.password)} style={{ paddingLeft: 16 }} />
              </div>
              <p className="login-hint">Use at least 8 characters. A password manager is recommended.</p>
              {errors.password && <p className="login-field-error">{errors.password}</p>}
            </div>

            <button className="login-submit" type="submit" disabled={status === 'loading'}>
              {status === 'loading' ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="login-footer">Already have an account? <Link className="login-link" to="/login">Sign in</Link></p>
        </div>
      </main>
    </div>
  )
}
