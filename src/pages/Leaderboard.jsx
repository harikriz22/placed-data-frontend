import { useMemo, useState } from 'react'
import { useApi } from '../api.js'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December']

export default function Leaderboard() {
  const { data, error } = useApi('/api/placements/')
  const [f, setF] = useState({ year: '', course: '', month: '', company: '', name: '', sort: 'recent' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const all = data || []
  const years = [...new Set(all.map((p) => p.placement_year))].sort((a, b) => b - a)
  const courses = [...new Set(all.map((p) => p.course))].sort()

  const rows = useMemo(() => {
    const has = (v, q) => v.toLowerCase().includes(q.trim().toLowerCase())
    const out = all.filter((p) =>
      (!f.year || p.placement_year === +f.year) &&
      (!f.course || p.course === f.course) &&
      (!f.month || p.placement_month === +f.month) &&
      has(p.company, f.company) && has(p.full_name, f.name))
    const byDate = (a, b) => b.placement_year - a.placement_year || b.placement_month - a.placement_month
    const byName = (a, b) => a.full_name.localeCompare(b.full_name)
    return out.sort(f.sort === 'name' ? byName : f.sort === 'oldest' ? (a, b) => -byDate(a, b) : byDate)
  }, [all, f])

  return (
    <section className="wrap section">
      <h1>Placement leaderboard</h1>
      <div className="filters card">
        <select value={f.year} onChange={set('year')} aria-label="Year">
          <option value="">All years</option>{years.map((y) => <option key={y}>{y}</option>)}
        </select>
        <select value={f.course} onChange={set('course')} aria-label="Course">
          <option value="">All courses</option>{courses.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={f.month} onChange={set('month')} aria-label="Month">
          <option value="">All months</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <input placeholder="Search company" value={f.company} onChange={set('company')} aria-label="Search company" />
        <input placeholder="Search student" value={f.name} onChange={set('name')} aria-label="Search student" />
        <select value={f.sort} onChange={set('sort')} aria-label="Sort">
          <option value="recent">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      {error && <p className="alert error">Could not load the leaderboard.</p>}
      <p className="muted">{rows.length} student{rows.length === 1 ? '' : 's'}</p>

      <div className="table-wrap card">
        <table className="board">
          <thead>
            <tr><th>#</th><th>Student</th><th>Placed</th><th>Company</th><th>Designation</th>
              <th>Course</th><th>Qualification</th><th>College</th></tr>
          </thead>
          <tbody>
            {rows.map((p, i) => (
              <tr key={p.id}>
                <td data-label="#">{i + 1}</td>
                <td data-label="Student" className="who">
                  <img className="avatar" src={p.photo} alt="" loading="lazy" /> <b>{p.full_name}</b>
                </td>
                <td data-label="Placed">{p.month_name} {p.placement_year}</td>
                <td data-label="Company">{p.company}</td>
                <td data-label="Designation">{p.designation} <small className="muted">· {p.placement_type}</small></td>
                <td data-label="Course"><span className="tag">{p.course}</span></td>
                <td data-label="Qualification">{p.qualification}</td>
                <td data-label="College">{p.college}</td>
              </tr>
            ))}
            {data && rows.length === 0 && <tr><td colSpan="8" className="muted">No matching placements.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  )
}
