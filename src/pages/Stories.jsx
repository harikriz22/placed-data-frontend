import { useApi } from '../api.js'
import StoryCard from '../components/StoryCard.jsx'

export default function Stories() {
  const { data, error } = useApi('/api/placements/')
  return (
    <section className="wrap section">
      <h1>Student success stories</h1>
      {error && <p className="alert error">Could not load stories.</p>}
      {data && data.length === 0 && <p className="muted">No published stories yet.</p>}
      <div className="grid">{(data || []).map((p) => <StoryCard key={p.id} p={p} />)}</div>
    </section>
  )
}
