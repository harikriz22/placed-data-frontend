function share(p) {
  const text = `${p.full_name} (${p.course}, TechMindZ) is now ${p.designation} at ${p.company}!`
  const url = `${location.origin}/stories`
  if (navigator.share) navigator.share({ title: 'TechMindZ Placements', text, url }).catch(() => {})
  else window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'noopener')
}

export default function StoryCard({ p }) {
  return (
    <article className="card story">
      <img className="avatar-lg" src={p.photo} alt={p.full_name} loading="lazy" />
      <h3>{p.full_name}</h3>
      <p className="role">{p.designation}</p>
      <p className="company">{p.company}</p>
      <div className="tags">
        <span className="tag">{p.course}</span>
        <span className="tag">{p.placement_type}</span>
        <span className="tag muted">{p.month_name} {p.placement_year}</span>
      </div>
      {p.testimonial && <blockquote>“{p.testimonial}”</blockquote>}
      <button type="button" className="btn btn-sm" style={{ marginTop: 12 }} onClick={() => share(p)}>Share</button>
    </article>
  )
}
