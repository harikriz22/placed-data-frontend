// The placement team's workflow for each record, in order. A rejected record is out of the pipeline.
// [key, label, done?, short name for the pipeline bar]
export const STAGES = [
  ['verified', 'Verified by Placements', (p) => p.status === 'approved', 'Placements check'],
  ['marketing', 'Verified by Marketing', (p) => p.marketing_verified, 'Marketing check'],
  ['design', 'Design completed', (p) => !!p.marketing_photo, 'Design'],
  ['shared', 'Shared with community', (p) => p.community_shared, 'Community post'],
  ['live', 'Published', (p) => p.is_published, 'Website'],
]

// Is this record counted under a pipeline step? Steps are independent: a record counts under every step it still needs.
export function inStep(p, key) {
  if (p.status === 'rejected' || key === 'rejected') return p.status === key
  if (key === 'done') return STAGES.every(([, , ok]) => ok(p))
  return !STAGES.find(([k]) => k === key)[2](p)
}

export function PipelineStrip({ p }) {
  if (p.status === 'rejected') return <span className="strip-rejected">Rejected</span>
  const done = STAGES.map(([, label, ok]) => [label, !!ok(p)])
  const text = done.map(([l, d]) => `${l}: ${d ? 'done' : 'waiting'}`).join(', ')
  return (
    <span className="strip" role="img" aria-label={text} title={text}>
      {done.map(([l, d]) => <i key={l} className={d ? 'on' : ''} />)}
    </span>
  )
}
