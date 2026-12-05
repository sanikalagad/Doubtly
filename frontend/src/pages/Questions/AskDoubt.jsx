import React, { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'

const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'Other']

export default function AskDoubt() {
  const { user } = useAuth()
  const { addDoubt } = useData()
  const navigate = useNavigate()
  const titleId = useId()
  const bodyId = useId()
  const subjectId = useId()
  const tagsId = useId()
  const imageId = useId()

  const [form, setForm] = useState({ title: '', body: '', subject: 'Mathematics', tags: '', image: '' })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [preview, setPreview] = useState('')

  function set(field, value) {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  function onImage(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setErrors((p) => ({ ...p, image: 'Please choose an image file (PNG, JPG, etc.).' })); return }
    if (file.size > 1.5 * 1024 * 1024) { setErrors((p) => ({ ...p, image: 'Image is too large. Please use an image under 1.5 MB.' })); return }
    const reader = new FileReader()
    reader.onload = () => { set('image', String(reader.result)); setPreview(String(reader.result)) }
    reader.readAsDataURL(file)
  }

  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Enter a clear title for your doubt.'
    else if (form.title.trim().length < 10) e.title = 'Title should be at least 10 characters.'
    if (!form.body.trim()) e.body = 'Describe your doubt so others can help.'
    else if (form.body.trim().length < 20) e.body = 'Please add a bit more detail (at least 20 characters).'
    if (!form.subject) e.subject = 'Choose a subject.'
    return e
  }

  function onSubmit(e) {
    e.preventDefault()
    if (!user) { setNotice('Please sign in to ask a doubt. Guest browsing is view-only.'); return }
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length) { setNotice('Please fix the highlighted fields.'); return }
    const doubt = addDoubt({
      title: form.title.trim(),
      body: form.body.trim(),
      subject: form.subject,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5),
      image: form.image,
    })
    navigate(`/questions/${doubt.id}`)
  }

  return (
    <div>
      <Link to="/questions" className="back-link">← Back to doubts</Link>
      <div className="page-header">
        <div>
          <p className="eyebrow">Ask the community</p>
          <h1>Ask a doubt</h1>
          <p>Be specific. A clear question gets better answers.</p>
        </div>
      </div>

      <div className="grid-2">
        <form className="card card-pad form-stack" onSubmit={onSubmit} noValidate>
          {notice && <div className="notice notice-error" role="alert">{notice}</div>}

          <div className="field">
            <label htmlFor={titleId}>Doubt title</label>
            <input id={titleId} className="input" type="text" placeholder="e.g. How do I solve quadratic equations by factoring?" value={form.title} onChange={(e) => set('title', e.target.value)} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? `${titleId}-err` : undefined} />
            {errors.title ? <p className="field-error" id={`${titleId}-err`}>{errors.title}</p> : <p className="field-hint">Write a short, clear question.</p>}
          </div>

          <div className="field">
            <label htmlFor={subjectId}>Subject</label>
            <select id={subjectId} className="input" value={form.subject} onChange={(e) => set('subject', e.target.value)} aria-invalid={Boolean(errors.subject)}>
              {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            {errors.subject && <p className="field-error">{errors.subject}</p>}
          </div>

          <div className="field">
            <label htmlFor={bodyId}>Describe your doubt</label>
            <textarea id={bodyId} className="input" placeholder="Explain what you tried, where you're stuck, and what you expected." value={form.body} onChange={(e) => set('body', e.target.value)} aria-invalid={Boolean(errors.body)} aria-describedby={errors.body ? `${bodyId}-err` : undefined} />
            {errors.body ? <p className="field-error" id={`${bodyId}-err`}>{errors.body}</p> : <p className="field-hint">Include steps you tried and the exact point of confusion.</p>}
          </div>

          <div className="field">
            <label htmlFor={tagsId}>Tags (optional)</label>
            <input id={tagsId} className="input" type="text" placeholder="algebra, equations, exam" value={form.tags} onChange={(e) => set('tags', e.target.value)} />
            <p className="field-hint">Comma-separated. Up to 5 tags.</p>
          </div>

          <div className="field">
            <label htmlFor={imageId}>Add an image (optional)</label>
            <input id={imageId} className="input" type="file" accept="image/*" onChange={onImage} style={{ paddingTop: 10 }} />
            <p className="field-hint">Useful for diagrams, handwritten steps, or screenshots. Max 1.5 MB.</p>
            {errors.image && <p className="field-error">{errors.image}</p>}
            {preview && (
              <div style={{ marginTop: 12 }}>
                <img src={preview} alt="Selected doubt attachment preview" style={{ maxHeight: 240, borderRadius: 14, border: '2px solid #c7d2fe' }} />
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => { set('image', ''); setPreview('') }}>Remove image</button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary">Post doubt</button>
            <Link to="/questions" className="btn btn-secondary">Cancel</Link>
          </div>
        </form>

        <aside className="stack">
          <div className="card-soft card-pad">
            <h2 className="section-title">Tips for a good doubt</h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 12, color: 'var(--color-muted)', fontSize: 14 }}>
              <li><strong style={{ color: '#312e81' }}>Be specific.</strong> “How do I factor x² - 5x + 6?” is better than “Help with math”.</li>
              <li><strong style={{ color: '#312e81' }}>Show your attempt.</strong> People can spot the exact mistake.</li>
              <li><strong style={{ color: '#312e81' }}>Add an image.</strong> A photo of the problem saves time.</li>
              <li><strong style={{ color: '#312e81' }}>Pick the right subject.</strong> It helps the right students find it.</li>
            </ul>
          </div>
          {!user && (
            <div className="notice notice-info" role="status">
              You're browsing as a guest. <Link to="/login">Sign in</Link> to post a doubt.
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
