import { useEffect, useState } from 'react'
import { getJSON, send, useApi } from '../api.js'
import '../staff.css'
import ImportPanel from '../components/ImportPanel.jsx'
import RecordDrawer, { STATUSES } from '../components/RecordDrawer.jsx'
import { PipelineStrip, STAGES, inStep } from '../components/Pipeline.jsx'
import CapMark from '../components/CapMark.jsx'

const yesNo = (v) => (v ? 'True' : 'False')
const abs = (url) => (url && url.startsWith('/') ? location.origin + url : url || '')
const link = (url, text = 'Open') => (url ? <a href={url} target="_blank" rel="noopener noreferrer">{text}</a> : <span className="muted">–</span>)

function BoolSelect({ value, label, onSave }) {
  return (
    <select
      className={`cell-select ${value ? 'is-true' : 'is-false'}`}
      value={value ? 'true' : 'false'}
      aria-label={label}
      onChange={(e) => onSave(e.target.value === 'true')}
    >
      <option value="true">True</option>
      <option value="false">False</option>
    </select>
  )
}

function InlineText({ value, label, placeholder = 'Write…', onSave }) {
  const [val, setVal] = useState(value ?? '')
  useEffect(() => { setVal(value ?? '') }, [value])
  return (
    <textarea
      rows="1"
      className="cell-input"
      value={val}
      placeholder={placeholder}
      aria-label={label}
      onChange={(e) => setVal(e.target.value)}
      onBlur={() => { if (val !== (value ?? '')) onSave(val) }}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur() } }}
    />
  )
}

function DesignCell({ p, onUpload }) {
  return (
    <div className="cell-photo-upload">
      {p.marketing_photo && (
        <a href={p.marketing_photo} target="_blank" rel="noopener noreferrer" title="View completed design">
          <img className="avatar" src={p.marketing_photo} alt="" loading="lazy" />
        </a>
      )}
      <label className="cell-upload-btn">
        {p.marketing_photo ? 'Replace' : 'Upload'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            const fd = new FormData()
            fd.append('marketing_photo', file)
            onUpload(fd)
            e.target.value = ''
          }}
        />
      </label>
    </div>
  )
}

// Columns after the sticky Name column, in the Placement team's sheet order: [header, csv text, optional cell].
const COLUMNS = [
  ['Contact Number', (p) => p.contact_number],
  ['Placed Month', (p) => `${p.month_name} ${p.placement_year}`],
  ['Company', (p) => p.company],
  ['Designation / Job Role', (p) => p.designation],
  ['Course at TechMindZ', (p) => p.course],
  ['Batch Name', (p) => p.batch_name, (p, patch) => <InlineText value={p.batch_name} label="Batch Name" onSave={(v) => patch(p.id, { batch_name: v })} />],
  ['Trainer Name', (p) => p.trainer_name, (p, patch) => <InlineText value={p.trainer_name} label="Trainer Name" onSave={(v) => patch(p.id, { trainer_name: v })} />],
  ['Educational Qualification', (p) => p.qualification],
  ['College Name', (p) => p.college],
  ['Photo 1', (p) => abs(p.photo), (p) => p.photo && <a href={p.photo} target="_blank" rel="noopener noreferrer"><img className="avatar" src={p.photo} alt="" loading="lazy" /></a>],
  ['Photo Link', (p) => abs(p.photo_link || p.photo), (p) => link(p.photo_link || p.photo)],
  ['Verified by Placements', (p) => p.status_label, (p, patch) => (
    <select className={`cell-select status-${p.status}`} value={p.status} aria-label="Verified by Placements"
      onChange={(e) => patch(p.id, { status: e.target.value })}>
      {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )],
  ['Published', (p) => yesNo(p.is_published), (p, patch) => (
    <>
      <BoolSelect value={p.is_published} label="Published" onSave={(v) => patch(p.id, { is_published: v })} />
      {p.is_published && (p.status !== 'approved' || !p.consent) && (
        <small className="muted cell-note">Hidden until {p.status !== 'approved' ? 'approved' : 'the student consents'}</small>
      )}
    </>
  )],
  ['Post Verified by Marketing', (p) => yesNo(p.marketing_verified), (p, patch) => <BoolSelect value={p.marketing_verified} label="Post Verified by Marketing" onSave={(v) => patch(p.id, { marketing_verified: v })} />],
  ['Placement Team', (p) => p.placed_by_tmz, (p, patch) => <InlineText value={p.placed_by_tmz} label="Placement Team" onSave={(v) => patch(p.id, { placed_by_tmz: v })} />],
  ['Package', (p) => p.package, (p, patch) => <InlineText value={p.package} label="Package" onSave={(v) => patch(p.id, { package: v })} />],
  ['Journey Poster', (p) => p.journey_poster, (p, patch) => <InlineText value={p.journey_poster} label="Journey Poster" onSave={(v) => patch(p.id, { journey_poster: v })} />],
  ['Completed Design', (p) => abs(p.marketing_photo), (p, patch) => <DesignCell p={p} onUpload={(fd) => patch(p.id, fd)} />],
  ['Community Shared', (p) => yesNo(p.community_shared), (p, patch) => <BoolSelect value={p.community_shared} label="Community Shared" onSave={(v) => patch(p.id, { community_shared: v })} />],
  ['Created By', (p) => p.created_by],
  ['LinkedIn Link', (p) => p.linkedin, (p) => link(p.linkedin)],
  ['Instagram Link', (p) => p.instagram, (p) => link(p.instagram)],
]

function downloadCsv(rows, name) {
  const cell = (v) => {
    let s = String(v ?? '')
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s // stop Excel running formulas typed into the form
    return `"${s.replace(/"/g, '""')}"`
  }
  const lines = [['SL', 'Name', ...COLUMNS.map((c) => c[0])],
    ...rows.map((p, idx) => [idx + 1, p.full_name, ...COLUMNS.map((c) => c[1](p))])]
  const url = URL.createObjectURL(new Blob(['﻿' + lines.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  URL.revokeObjectURL(url)
}

function TopBar({ user, tab, setTab, pendingUsers, adminOnly, onLogout }) {
  return (
    <header className="staff-bar">
      <div className="staff-bar-left">
        <a href="/" className="brand-link" title="Placement Portal">
          <img src="/techmindz-logo.png" alt="TechMindZ" className="brand-logo" />
        </a>
        {user && user.is_user_admin && !adminOnly && (
          <nav className="staff-nav" aria-label="Staff sections">
            <button type="button" className={`staff-nav-btn ${tab === 'placements' ? 'active' : ''}`} onClick={() => setTab('placements')}>
              Placements
            </button>
            <button type="button" className={`staff-nav-btn ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
              Staff accounts
              {pendingUsers > 0 && <span className="nav-badge">{pendingUsers}</span>}
            </button>
          </nav>
        )}
        {user && adminOnly && (
          <nav className="staff-nav" aria-label="Admin navigation">
            <a href="/staff" className="staff-nav-btn">Placements</a>
            <span className="staff-nav-btn active">
              Staff accounts
              {pendingUsers > 0 && <span className="nav-badge">{pendingUsers}</span>}
            </span>
          </nav>
        )}
      </div>
      {user && (
        <div className="staff-user">
          <span className="hide-sm">{user.username}</span>
          <button type="button" className="btn-plain" onClick={onLogout}>Sign out</button>
        </div>
      )}
    </header>
  )
}

function AuthFormCard({ onLogin }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [successMsg, setSuccessMsg] = useState('')
  const [busy, setBusy] = useState(false)

  // Ensure csrftoken cookie is set before login/register POSTs even on Home.
  useEffect(() => {
    getJSON('/api/staff/me/').catch(() => {})
  }, [])

  async function submitLogin(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const r = await send('POST', '/api/staff/login/', Object.fromEntries(new FormData(e.target)))
      const d = await r.json().catch(() => ({}))
      if (r.ok) return onLogin({ username: d.username, is_user_admin: !!d.is_user_admin })
      setError(d.error || `Sign-in failed (${r.status}).`)
    } catch {
      setError('No connection to the server. Check your internet and try again.')
    }
    setBusy(false)
  }

  async function submitRegister(e) {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    setSuccessMsg('')
    const data = Object.fromEntries(new FormData(e.target))
    if (data.password !== data.confirm_password) {
      setFieldErrors({ confirm_password: 'Passwords do not match.' })
      return
    }
    setBusy(true)
    try {
      const r = await send('POST', '/api/staff/register/', data)
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        setSuccessMsg(d.message || 'Registration submitted for admin approval.')
        e.target.reset()
        setBusy(false)
        return
      }
      if (d.errors) setFieldErrors(d.errors)
      else setError(d.error || `Registration failed (${r.status}).`)
    } catch {
      setError('No connection to the server. Check your internet and try again.')
    }
    setBusy(false)
  }

  function switchMode(next) {
    setMode(next)
    setError('')
    setFieldErrors({})
    setSuccessMsg('')
  }

  return (
    <div className="login-card">
      <div className="auth-mobile-logo">
        <img src="/techmindz-logo.png" alt="TechMindZ" />
      </div>
      <div className="auth-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>
          Sign in
        </button>
        <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>
          Register
        </button>
      </div>

      {mode === 'login' ? (
        <form onSubmit={submitLogin}>
          <h1>Placement team sign in</h1>
          {error && <p className="alert error">{error}</p>}
          <label className="field"><span>Username</span><input name="username" autoComplete="username" required autoFocus /></label>
          <label className="field"><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="btn-primary wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <p className="muted small">Need an account? <button type="button" className="link-btn" onClick={() => switchMode('register')}>Request staff access</button></p>
        </form>
      ) : (
        <form onSubmit={submitRegister}>
          <h1>Request staff access</h1>
          <p className="muted">An administrator has to approve your account before you can sign in.</p>
          {error && <p className="alert error">{error}</p>}
          {successMsg && (
            <div className="alert success">
              {successMsg}{' '}
              <button type="button" className="link-btn" onClick={() => switchMode('login')}>Go to Sign in</button>
            </div>
          )}
          <label className="field">
            <span>Full name</span>
            <input name="full_name" required maxLength={120} autoComplete="name" />
            {fieldErrors.full_name && <small className="field-error">{fieldErrors.full_name}</small>}
          </label>
          <div className="row2">
            <label className="field">
              <span>Username</span>
              <input name="username" required minLength={3} maxLength={150} autoComplete="username" />
              {fieldErrors.username && <small className="field-error">{fieldErrors.username}</small>}
            </label>
            <label className="field">
              <span>Email address</span>
              <input name="email" type="email" required autoComplete="email" />
              {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
            </label>
          </div>
          <div className="row2">
            <label className="field">
              <span>Password</span>
              <input name="password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="pw-hint" />
              <small id="pw-hint" className="muted">At least 8 characters, not a common password.</small>
              {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
            </label>
            <label className="field">
              <span>Confirm password</span>
              <input name="confirm_password" type="password" required minLength={8} />
              {fieldErrors.confirm_password && <small className="field-error">{fieldErrors.confirm_password}</small>}
            </label>
          </div>
          <button className="btn-primary wide" disabled={busy}>{busy ? 'Sending…' : 'Request access'}</button>
          <p className="muted small">Already approved? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Sign in here</button></p>
        </form>
      )}
    </div>
  )
}

function AuthScreen({ onLogin }) {
  return (
    <div className="auth-split">
      <aside className="auth-brand-panel"><CapMark /></aside>
      <div className="auth-form-panel">
        <AuthFormCard onLogin={onLogin} />
        <p className="muted small">Placed student? <a href="/">Submit your placement details</a></p>
      </div>
    </div>
  )
}

function UserVerification({ users, error, onRefresh, onUpdated }) {
  const [filter, setFilter] = useState('pending')
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  const counts = {
    pending: users.filter((u) => u.status === 'pending').length,
    approved: users.filter((u) => u.status === 'approved').length,
    rejected: users.filter((u) => u.status === 'rejected').length,
    all: users.length,
  }
  const q = search.trim().toLowerCase()
  const visible = (filter === 'all' ? users : users.filter((u) => u.status === filter))
    .filter((u) => !q || [u.full_name, u.username, u.email].some((v) => (v || '').toLowerCase().includes(q)))

  async function decide(id, action) {
    setActionError('')
    setBusyId(id)
    try {
      const r = await send('POST', `/api/staff/users/${id}/${action}/`)
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        onUpdated(d)
      } else {
        setActionError(d.error || `Action failed (${r.status}).`)
      }
    } catch {
      setActionError('Network error while updating user.')
    }
    setBusyId(null)
  }

  return (
    <main className="staff-main">
      <div className="staff-head">
        <div>
          <h1>Staff accounts</h1>
          <p className="muted">Accepted accounts can sign in and edit every student record. Rejected accounts cannot sign in.</p>
        </div>
        <div className="staff-actions">
          <button type="button" className="btn-plain" onClick={onRefresh}>Refresh</button>
        </div>
      </div>

      <div className="year-tabs" role="group" aria-label="Filter by account status">
        {[['pending', 'Pending'], ['approved', 'Accepted'], ['rejected', 'Rejected'], ['all', 'All']].map(([key, label]) => (
          <button key={key} type="button" className="year-tab" aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {label} <span className="tab-count">{counts[key]}</span>
          </button>
        ))}
      </div>

      <div className="toolbar toolbar-users">
        <input
          type="search"
          placeholder="Search by name, username or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search registered users"
        />
        <span className="result-count">{visible.length} of {users.length} users</span>
      </div>

      {error && <p className="alert error">Could not load users: {error}</p>}
      {actionError && <p className="alert error">{actionError}</p>}

      <div className="staff-table-wrap">
        <table className="staff-table">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Username</th>
              <th>Email</th>
              <th>Requested</th>
              <th>Status</th>
              <th>Reviewed By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((u) => (
              <tr key={u.id}>
                <td><strong>{u.full_name}</strong></td>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>{new Date(u.created_at).toLocaleDateString()}</td>
                <td><span className={`status ${u.status}`}>{u.status_label}</span></td>
                <td>{u.reviewed_by || <span className="muted">–</span>}</td>
                <td>
                  <div className="user-actions">
                    <button
                      type="button"
                      className="btn-accept"
                      disabled={busyId === u.id || u.status === 'approved'}
                      onClick={() => decide(u.id, 'approve')}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="btn-reject"
                      disabled={busyId === u.id || u.status === 'rejected' || u.is_superuser}
                      onClick={() => decide(u.id, 'reject')}
                    >
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr><td colSpan={7} className="muted">No {filter === 'all' ? '' : filter + ' '}registration requests.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}

function Dashboard() {
  const { data: opts } = useApi('/api/options/')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [rowError, setRowError] = useState('')
  const [f, setF] = useState({ year: '', month: '', stage: '', status: '', course: '', q: '' })
  const [editing, setEditing] = useState(null) // a record, {} for new, or null
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const [importing, setImporting] = useState(false)

  const load = (yearOf) => getJSON('/api/staff/placements/')
    .then((d) => { setRows(d); setF((x) => ({ ...x, year: yearOf(d) })) })
    .catch((e) => setError(e.message))
  useEffect(() => { load((d) => String(d[0]?.placement_year ?? '')) }, []) // newest year first

  const all = rows || []
  const years = [...new Set(all.map((p) => p.placement_year))].sort((a, b) => b - a)
  const inYear = all.filter((p) => !f.year || p.placement_year === +f.year)
  const q = f.q.trim().toLowerCase()
  const shown = inYear.filter((p) =>
    (!f.stage || inStep(p, f.stage)) && (!f.status || p.status === f.status) &&
    (!f.course || p.course === f.course) && (!f.month || p.placement_month === +f.month) &&
    (!q || [p.full_name, p.company, p.college, p.contact_number, p.batch_name, p.trainer_name].some((v) => (v || '').toLowerCase().includes(q))))
  const waiting = (stage) => inYear.filter((p) => inStep(p, stage)).length

  function saved(rec) {
    setRows((rs) => (rs.some((r) => r.id === rec.id) ? rs.map((r) => (r.id === rec.id ? rec : r)) : [rec, ...rs]))
    setEditing(null)
  }

  async function patchRow(id, data) {
    setRowError('')
    try {
      const r = await send('PATCH', `/api/staff/placements/${id}/`, data)
      if (r.ok) {
        const updated = await r.json()
        setRows((rs) => rs.map((row) => (row.id === id ? updated : row)))
        return
      }
      const errData = await r.json().catch(() => ({}))
      setRowError(Object.values(errData).flat().join(' ') || `Could not save (${r.status}).`)
    } catch {
      setRowError('Network error while saving.')
    }
  }

  // Pipeline bar: how many records still need each step, then finished and rejected.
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
          <h1>Congrats Post_ &amp; Leader Board -Social Media 2025_2026</h1>
          <p className="total-students-count">Total students: {all.length}</p>
          <div className="year-tabs" role="tablist" aria-label="Placement year">
            {years.map((y) => tab(String(y), y))}
            {tab('', 'All years')}
          </div>
        </div>
        <div className="staff-actions">
          <button type="button" className="btn-plain" aria-expanded={importing} onClick={() => setImporting(!importing)}>Import CSV</button>
          <button type="button" className="btn-plain" onClick={() => downloadCsv(shown, `placements-${f.year || 'all'}.csv`)} disabled={!shown.length}>Export CSV</button>
          <button type="button" className="btn-primary" onClick={() => setEditing({ status: 'pending', placement_year: f.year || new Date().getFullYear() })}>Add student</button>
        </div>
      </div>

      {importing && (
        <ImportPanel year={f.year || new Date().getFullYear()} onImported={() => load(() => '')} onClose={() => setImporting(false)} />
      )}

      <p className="track-help">Students who still need each step. Select a step to list them.</p>
      <div className="track" aria-label="Filter by pipeline step">
        {track.map(([key, label]) => (
          <button key={key} type="button" className={`track-step ${key} ${f.stage === key ? 'active' : ''} ${waiting(key) ? '' : 'empty'}`}
            aria-pressed={f.stage === key} onClick={() => setF({ ...f, stage: f.stage === key ? '' : key })}>
            <b>{waiting(key)}</b><span>{label}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Search by name, company, college, phone, batch or trainer" value={f.q} onChange={set('q')} aria-label="Search" />
        <select value={f.month} onChange={set('month')} aria-label="Placed month">
          <option value="">All months</option>{opts?.months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select value={f.course} onChange={set('course')} aria-label="Course">
          <option value="">All courses</option>{opts?.courses.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={f.status} onChange={set('status')} aria-label="Verification status">
          <option value="">Any status</option>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <span className="result-count">{shown.length} of {inYear.length} shown (Total: {all.length})</span>
      </div>

      {error && <p className="alert error">Could not load records: {error}</p>}
      {rowError && <p className="alert error">{rowError}</p>}

      <div className="staff-table-wrap">
        <table className="staff-table">
          <thead>
            <tr><th className="sl-col">SL</th><th className="sticky">Name</th>{COLUMNS.map(([h]) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((p, idx) => (
              <tr key={p.id}>
                <td className="sl-col">{idx + 1}</td>
                <td className="sticky">
                  <button type="button" className="name-btn" onClick={() => setEditing(p)} aria-label={`Open ${p.full_name}`}>
                    {p.photo ? <img src={p.photo} alt="" loading="lazy" /> : <span className="no-photo" aria-hidden="true" />}
                    <span className="name-text">{p.full_name}<PipelineStrip p={p} /></span>
                  </button>
                </td>
                {COLUMNS.map(([h, text, render]) => <td key={h}>{render ? render(p, patchRow) : text(p) || <span className="muted">–</span>}</td>)}
              </tr>
            ))}
            {rows && shown.length === 0 && (
              <tr><td className="sl-col" /><td className="sticky muted">No records match.</td><td colSpan={COLUMNS.length} /></tr>
            )}
            {!rows && !error && <tr><td className="sl-col" /><td className="sticky muted">Loading…</td><td colSpan={COLUMNS.length} /></tr>}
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

export default function Staff({ adminOnly = false }) {
  const [user, setUser] = useState(undefined) // undefined = checking, null = signed out, { username, is_user_admin }
  const [tab, setTab] = useState(adminOnly ? 'users' : 'placements')
  const [users, setUsers] = useState([])
  const [usersError, setUsersError] = useState('')

  function loadUsers() {
    setUsersError('')
    getJSON('/api/staff/users/')
      .then((d) => setUsers(d))
      .catch((e) => setUsersError(e.message))
  }

  useEffect(() => {
    document.title = adminOnly ? 'Staff accounts, TechMindZ' : 'Congrats Post_ & Leader Board -Social Media 2025_2026, TechMindZ'
    getJSON('/api/staff/me/')
      .then((d) => setUser(d.username ? { username: d.username, is_user_admin: !!d.is_user_admin } : null))
      .catch(() => setUser(null))
  }, [adminOnly])

  useEffect(() => {
    if (user?.is_user_admin) loadUsers()
  }, [user])

  async function logout() {
    await send('POST', '/api/staff/logout/').catch(() => {})
    setUser(null)
    setUsers([])
    setTab(adminOnly ? 'users' : 'placements')
  }

  const pendingUsers = users.filter((u) => u.status === 'pending').length

  return (
    <div className="staff-app">
      {user !== null && <TopBar user={user} tab={tab} setTab={setTab} pendingUsers={pendingUsers} adminOnly={adminOnly} onLogout={logout} />}
      {user === undefined ? <p className="muted staff-main">Loading…</p>
        : !user ? <AuthScreen onLogin={setUser} />
        : adminOnly && !user.is_user_admin ? (
          <main className="staff-main">
            <div className="login-card">
              <h1>Admin access required</h1>
              <p className="muted">Only administrators can accept or reject staff accounts.</p>
              <a href="/staff" className="btn-primary">Go to placements</a>
            </div>
          </main>
        )
        : (adminOnly || tab === 'users') && user.is_user_admin ? (
          <UserVerification
            users={users}
            error={usersError}
            onRefresh={loadUsers}
            onUpdated={(updated) => setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)))}
          />
        ) : <Dashboard />}
    </div>
  )
}
