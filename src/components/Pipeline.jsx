// The placement team's workflow for each record, in order. A rejected record is out of the pipeline.
// [key, label, done?, short name for the pipeline bar]
export const STAGES = [
  ['verified', 'Verified by Placements', (p) => p.status === 'approved', 'Placements check'],
  ['marketing', 'Verified by Marketing', (p) => p.marketing_verified, 'Marketing check'],
  ['design', 'Design completed', (p) => p.design_completed, 'Design'],
  ['shared', 'Shared with community', (p) => p.community_shared, 'Community post'],
  ['live', 'Live on website', (p) => p.is_published, 'Website'],
]

// The first stage a record is still waiting on, or 'done'.
export const stageOf = (p) => (p.status === 'rejected' ? 'rejected' : STAGES.find(([, , ok]) => !ok(p))?.[0] || 'done')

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
