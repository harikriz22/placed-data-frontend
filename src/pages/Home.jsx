import { Link } from 'react-router-dom'
import { useApi } from '../api.js'
import StoryCard from '../components/StoryCard.jsx'

export default function Home() {
  const { data: stats, error } = useApi('/api/stats/')
  const { data: list } = useApi('/api/placements/')
  const recent = (list || []).slice(0, 6) // API is already sorted newest first
  const stories = (list || []).filter((p) => p.testimonial).slice(0, 3)
  const maxCourse = Math.max(1, ...(stats?.by_course || []).map((c) => c.count))

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>Our students, now building careers</h1>
          <p>Verified placement achievements of TechMindZ students across leading organisations.</p>
          <div className="hero-actions">
            <Link to="/leaderboard" className="btn">View Leaderboard</Link>
            <Link to="/submit" className="btn btn-ghost">Got placed? Tell us</Link>
          </div>
        </div>
      </section>

      <section className="wrap section">
        {error && <p className="alert error">Could not load data. Is the backend running?</p>}
        <div className="stats">
          <div className="stat"><b>{stats?.total_students ?? '–'}</b><span>Students placed</span></div>
          <div className="stat"><b>{stats?.total_companies ?? '–'}</b><span>Hiring companies</span></div>
          <div className="stat"><b>{stats?.by_course.length ?? '–'}</b><span>Courses with placements</span></div>
        </div>
      </section>

      {stats?.by_course.length > 0 && (
        <section className="wrap section">
          <h2>Placements by course</h2>
          <div className="card bars">
            {stats.by_course.map((c) => (
              <div className="bar-row" key={c.course}>
                <span className="bar-label">{c.course}</span>
                <span className="bar"><i style={{ width: `${(c.count / maxCourse) * 100}%` }} /></span>
                <span className="bar-val">{c.count}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="wrap section">
        <div className="section-head"><h2>Recent placements</h2><Link to="/leaderboard">Full leaderboard →</Link></div>
        {recent.length === 0 ? <p className="muted">No published placements yet.</p> : (
          <div className="grid">{recent.map((p) => <StoryCard key={p.id} p={{ ...p, testimonial: '' }} />)}</div>
        )}
      </section>

      {stories.length > 0 && (
        <section className="wrap section">
          <div className="section-head"><h2>Success stories</h2><Link to="/stories">All stories →</Link></div>
          <div className="grid">{stories.map((p) => <StoryCard key={p.id} p={p} />)}</div>
        </section>
      )}
    </>
  )
}
