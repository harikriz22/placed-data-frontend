import { useEffect, useState } from 'react'
import { getJSON, send, useApi } from '../api.js'
import '../staff.css'
import RecordDrawer, { STATUSES } from '../components/RecordDrawer.jsx'
import { PipelineStrip, STAGES, stageOf } from '../components/Pipeline.jsx'

const yesNo = (v) => (v ? 'Yes' : 'No')
const abs = (url) => (url && url.startsWith('/') ? location.origin + url : url || '')
const link = (url, text = 'Open') => (url ? <a href={url} target="_blank" rel="noopener noreferrer">{text}</a> : <span className="muted">–</span>)
const Flag = ({ on }) => <span className={`flag ${on ? 'on' : ''}`}>{yesNo(on)}</span>

// Columns after the sticky Name column, in the Placement team's sheet order: [header, csv text, optional cell].
const COLUMNS = [
  ['Contact Number', (p) => p.contact_number],
  ['Placed Month', (p) => `${p.month_name} ${p.placement_year}`],
  ['Company', (p) => p.company],
  ['Designation / Job Role', (p) => p.designation],
  ['Course at TechMindZ', (p) => p.course],
  ['Educational Qualification', (p) => p.qualification],
  ['College Name', (p) => p.college],
  ['Photo 1', (p) => abs(p.photo), (p) => p.photo && <a href={p.photo} target="_blank" rel="noopener noreferrer"><img className="avatar" src={p.photo} alt="" loading="lazy" /></a>],
  ['Photo Link', (p) => abs(p.photo_link || p.photo), (p) => link(p.photo_link || p.photo)],
  ['Verified by Placements', (p) => p.status_label, (p) => <span className={`status ${p.status}`}>{p.status_label}</span>],
  ['Published', (p) => yesNo(p.is_published), (p) => <Flag on={p.is_published} />],
  ['Post Verified by Marketing', (p) => yesNo(p.marketing_verified), (p) => <Flag on={p.marketing_verified} />],
  ['Photo To Be ETA', (p) => p.photo_eta],
  ['Placement by TMZ', (p) => yesNo(p.placed_by_tmz), (p) => <Flag on={p.placed_by_tmz} />],
  ['Package', (p) => p.package],
  ['Journey Poster', (p) => p.journey_poster, (p) => link(p.journey_poster)],
  ['Completed Design', (p) => yesNo(p.design_completed), (p) => <Flag on={p.design_completed} />],
  ['Community Shared', (p) => yesNo(p.community_shared), (p) => <Flag on={p.community_shared} />],
  ['Created By', (p) => p.created_by],
  ['LinkedIn Link', (p) => p.linkedin, (p) => link(p.linkedin)],
  ['Instagram Link', (p) => p.instagram, (p) => link(p.instagram)],
]

function downloadCsv(rows, name) {
  const cell = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@]/.test(s)) s = "'" + s // stop Excel running formulas typed into the form
    return `"${s.replace(/"/g, '""')}"`
  }
  const lines = [['Name', 'Email', ...COLUMNS.map((c) => c[0])],
    ...rows.map((p) => [p.full_name, p.email, ...COLUMNS.map((c) => c[1](p))])]
  const url = URL.createObjectURL(new Blob(['﻿' + lines.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  URL.revokeObjectURL(url)
}

function TopBar({ user, onLogout }) {
  return (
    <header className="staff-bar">
      <div className="brand">TECH<span>MINDZ</span> <small className="hide-sm">Placement Team</small></div>
      {user && (
        <div className="staff-user">
          <span className="avatar-initial" aria-hidden="true">{user[0].toUpperCase()}</span>
          <span className="hide-sm">{user}</span>
          <button type="button" className="btn-plain light" onClick={onLogout}>Sign out</button>
        </div>
      )}
    </header>
  )
}

function Login({ onLogin }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const r = await send('POST', '/api/staff/login/', Object.fromEntries(new FormData(e.target)))
      const d = await r.json().catch(() => ({}))
      if (r.ok) return onLogin(d.username)
      setError(d.error || `Sign-in failed (${r.status}).`)
    } catch {
      setError('Network error. Is the backend running?')
    }
    setBusy(false)
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <div className="brand dark">TECH<span>MINDZ</span></div>
        <h1>Placement team sign in</h1>
        <p className="muted">Review submissions, track each student through verification, marketing and publishing.</p>
        {error && <p className="alert error">{error}</p>}
        <label className="field"><span>Username</span><input name="username" autoComplete="username" required autoFocus /></label>
        <label className="field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn-primary wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="muted small">No account? Ask your Placement Department administrator.</p>
      </form>
    </div>
  )
}

function Dashboard() {
  const { data: opts } = useApi('/api/options/')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [f, setF] = useState({ year: '', stage: '', status: '', course: '', q: '' })
  const [editing, setEditing] = useState(null) // a record, {} for new, or null
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    getJSON('/api/staff/placements/')
      .then((d) => { setRows(d); setF((x) => ({ ...x, year: String(d[0]?.placement_year ?? '') })) }) // newest year first
      .catch((e) => setError(e.message))
  }, [])

  const all = rows || []
  const years = [...new Set(all.map((p) => p.placement_year))].sort((a, b) => b - a)
  const inYear = all.filter((p) => !f.year || p.placement_year === +f.year)
  const q = f.q.trim().toLowerCase()
  const shown = inYear.filter((p) =>
    (!f.stage || stageOf(p) === f.stage) && (!f.status || p.status === f.status) && (!f.course || p.course === f.course) &&
    (!q || [p.full_name, p.company, p.college, p.contact_number, p.email].some((v) => v.toLowerCase().includes(q))))
  const waiting = (stage) => inYear.filter((p) => stageOf(p) === stage).length

  function saved(rec) {
    setRows((rs) => (rs.some((r) => r.id === rec.id) ? rs.map((r) => (r.id === rec.id ? rec : r)) : [rec, ...rs]))
    setEditing(null)
  }

  // Pipeline bar: how many records are waiting at each stage, then finished and rejected.
  const track = [
    ...STAGES.map(([key, , , short]) => [key, short]),
    ['done', 'Finished'],
    ['rejected', 'Rejected'],
  ]
  const tab = (value, label) => (
    <button key={label} type="button" role="tab" aria-selected={f.year === value} className="year-tab" onClick={() => setF({ ...f, year: value })}>{label}</button>
  )

  return (
    <main className="staff-main">
      <div className="staff-head">
        <div>
          <h1>Placed students</h1>
          <div className="year-tabs" role="tablist" aria-label="Placement year">
            {years.map((y) => tab(String(y), y))}
            {tab('', 'All years')}
          </div>
        </div>
        <div className="staff-actions">
          <button type="button" className="btn-plain" onClick={() => downloadCsv(shown, `placements-${f.year || 'all'}.csv`)} disabled={!shown.length}>Export CSV</button>
          <button type="button" className="btn-primary" onClick={() => setEditing({ status: 'pending', placement_year: f.year || new Date().getFullYear() })}>Add student</button>
        </div>
      </div>

      <p className="track-help">Students waiting at each step. Click a step to list them.</p>
      <div className="track" aria-label="Filter by pipeline step">
        {track.map(([key, label]) => (
          <button key={key} type="button" className={`track-step ${key} ${f.stage === key ? 'active' : ''}`}
            aria-pressed={f.stage === key} onClick={() => setF({ ...f, stage: f.stage === key ? '' : key })}>
            <b>{waiting(key)}</b><span>{label}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by name, company, college, phone or email" value={f.q} onChange={set('q')} aria-label="Search" />
        <select value={f.course} onChange={set('course')} aria-label="Course">
          <option value="">All courses</option>{opts?.courses.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={f.status} onChange={set('status')} aria-label="Verification status">
          <option value="">Any status</option>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <span className="result-count">{shown.length} of {inYear.length}</span>
      </div>

      {error && <p className="alert error">Could not load records: {error}</p>}

      <div className="staff-table-wrap">
        <table className="staff-table">
          <thead>
            <tr><th className="sticky">Name</th>{COLUMNS.map(([h]) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td className="sticky">
                  <button type="button" className="name-btn" onClick={() => setEditing(p)} aria-label={`Open ${p.full_name}`}>
                    <img src={p.photo} alt="" loading="lazy" />
                    <span>{p.full_name}<PipelineStrip p={p} /></span>
                  </button>
                </td>
                {COLUMNS.map(([h, text, render]) => <td key={h}>{render ? render(p) : text(p) || <span className="muted">–</span>}</td>)}
              </tr>
            ))}
            {rows && shown.length === 0 && (
              <tr><td className="sticky muted">No records match.</td><td colSpan={COLUMNS.length} /></tr>
            )}
            {!rows && !error && <tr><td className="sticky muted">Loading…</td><td colSpan={COLUMNS.length} /></tr>}
          </tbody>
        </table>
      </div>

      {editing && (
        <RecordDrawer key={editing.id ?? 'new'} record={editing} opts={opts} onClose={() => setEditing(null)} onSaved={saved}
          onDeleted={(id) => { setRows((rs) => rs.filter((r) => r.id !== id)); setEditing(null) }} />
      )}
    </main>
  )
}

export default function Staff() {
  const [user, setUser] = useState(undefined) // undefined = checking, null = signed out

  useEffect(() => {
    document.title = 'Placement Team · TechMindZ'
    getJSON('/api/staff/me/').then((d) => setUser(d.username)).catch(() => setUser(null))
  }, [])

  async function logout() {
    await send('POST', '/api/staff/logout/').catch(() => {})
    setUser(null)
  }

  return (
    <div className="staff-app">
      <TopBar user={user} onLogout={logout} />
      {user === undefined ? <p className="muted staff-main">Loading…</p>
        : user ? <Dashboard /> : <Login onLogin={setUser} />}
    </div>
  )
}
