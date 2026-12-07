import React, { useId, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { useData } from '../../context/DataContext.jsx'

const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'Other']

export default function AskDoubt() {
  const { user } = useAuth()
  const { addDoubt, doubts } = useData()
  const navigate = useNavigate()
  const titleId = useId()
  const bodyId = useId()
  const subjectId = useId()
  const tagsId = useId()
  const fileId = useId()

  const [form, setForm] = useState({ title: '', body: '', subject: 'Mathematics', tags: '' })
  const [attachment, setAttachment] = useState(null) // {type,name,url}
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')

  function set(field, value) {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  const duplicates = useMemo(() => {
    const q = form.title.trim().toLowerCase()
    if (q.length < 8) return []
    return doubts.filter((d) => d.title.toLowerCase().includes(q) || q.includes(d.title.toLowerCase().slice(0, 20))).slice(0, 3)
  }, [form.title, doubts])

  function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')
    const isPdf = file.type === 'application/pdf'
    if (!isImage && !isVideo && !isPdf) { setErrors((p) => ({ ...p, attachment: 'Please choose an image, video, or PDF file.' })); return }
    const max = isVideo ? 5 * 1024 * 1024 : 1.5 * 1024 * 1024
    if (file.size > max) { setErrors((p) => ({ ...p, attachment: `File is too large. Max ${isVideo ? '5 MB' : '1.5 MB'} for ${isVideo ? 'videos' : 'images/PDFs'}.` })); return }
    const reader = new FileReader()
    reader.onload = () => {
      const type = isImage ? 'image' : isVideo ? 'video' : 'pdf'
      setAttachment({ type, name: file.name, url: String(reader.result) })
      setErrors((p) => ({ ...p, attachment: '' }))
    }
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
      image: attachment?.type === 'image' ? attachment.url : '',
      attachment,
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
            {duplicates.length > 0 && (
              <div className="notice notice-info" style={{ marginTop: 10 }}>
                <strong>Possible duplicate doubts:</strong>
                <ul style={{ marginTop: 8, paddingLeft: 18 }}>
                  {duplicates.map((d) => <li key={d.id}><Link to={`/questions/${d.id}`}>{d.title}</Link></li>)}
                </ul>
              </div>
            )}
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
            <label htmlFor={fileId}>Attach image, video, or PDF (optional)</label>
            <input id={fileId} className="input" type="file" accept="image/*,video/*,application/pdf" onChange={onFile} style={{ paddingTop: 10 }} />
            <p className="field-hint">Supports image, video, or PDF. Keep files small for demo mode (image/PDF up to 1.5 MB, video up to 5 MB).</p>
            {errors.attachment && <p className="field-error">{errors.attachment}</p>}
            {attachment && (
              <div style={{ marginTop: 12 }}>
                {attachment.type === 'image' && <img src={attachment.url} alt="Selected attachment preview" style={{ maxHeight: 240, borderRadius: 14, border: '2px solid #c7d2fe' }} />}
                {attachment.type === 'video' && <video src={attachment.url} controls style={{ maxHeight: 240, width: '100%', borderRadius: 14, border: '2px solid #c7d2fe' }} />}
                {attachment.type === 'pdf' && <div className="notice notice-info">PDF attached: <strong>{attachment.name}</strong></div>}
                <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => setAttachment(null)}>Remove attachment</button>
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
              <li><strong style={{ color: '#312e81' }}>Add an attachment.</strong> A photo, video, or PDF saves time.</li>
              <li><strong style={{ color: '#312e81' }}>Check duplicates.</strong> If a similar doubt exists, open it first.</li>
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
