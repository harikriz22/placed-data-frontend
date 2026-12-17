import { useState } from 'react'
import { send } from '../api.js'
import Field from './Field.jsx'

export default function ImportPanel({ year, onImported, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  // The server takes a few rows per request because it also downloads their photos; keep going until it has them all.
  async function submit(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    const sum = { added: 0, duplicates: 0, filled: 0, errors: [], notes: [], unused: [], total: 0, done: 0 }
    setBusy(true)
    setError('')
    setResult(null)
    try {
      for (let start = 0; start !== null;) {
        fd.set('start', start)
        const r = await send('POST', '/api/staff/placements/import/', fd)
        const d = await r.json().catch(() => ({}))
        if (!r.ok) {
          setError(r.status === 403 ? 'You do not have permission to add students.'
            : d.error || `The import stopped (error ${r.status}). Import the file again to continue.`)
          break
        }
        for (const k of ['added', 'duplicates', 'filled']) sum[k] += d[k]
        sum.errors.push(...d.errors)
        sum.notes.push(...d.notes)
        Object.assign(sum, { unused: d.unused, total: d.total, done: d.next ?? d.total })
        setResult({ ...sum })
        start = d.next
      }
    } catch {
      setError('The connection was lost. Import the file again to continue; students already added are skipped.')
    }
    if (sum.added || sum.filled) onImported()
    setBusy(false)
  }

  const list = (items) => (
    <ul className="import-errors">
      {items.map((x) => <li key={x.row}><b>Row {x.row}{x.name && `, ${x.name}`}:</b> {x.error}</li>)}
    </ul>
  )

  return (
    <form className="import-panel" onSubmit={submit} aria-label="Import students">
      <p>
        Import your placement sheet as a CSV file, from Airtable, Excel or Google Sheets. All years can be in one file.
        Every row needs a name and a placed month. Airtable photos and designs are downloaded too, but their links expire
        within hours, so export the file just before importing it.
      </p>
      <div className="import-fields">
        <Field label="CSV file" required><input type="file" name="file" accept=".csv,text/csv" required /></Field>
        <Field label="Year, for rows that only give a month">
          <input type="number" name="year" min="2000" max="2100" defaultValue={year} />
        </Field>
      </div>
      {error && <p className="alert error" role="alert">{error}</p>}
      {result && (
        <div>
          <p role="status" className={`alert ${result.added || result.filled ? 'success' : ''}`}>
            {result.done < result.total && `Row ${result.done} of ${result.total}. `}
            {result.added} added. {result.duplicates} already in the list
            {result.filled > 0 && `, ${result.filled} of them got a missing photo or design`}. {result.errors.length} not imported.
          </p>
          {result.errors.length > 0 && <><p><b>Not imported.</b> Correct these in your sheet and import it again.</p>{list(result.errors)}</>}
          {result.notes.length > 0 && <><p><b>Please check.</b> These students are in the list, but something needs attention.</p>{list(result.notes)}</>}
          {result.unused.length > 0 && <p className="muted">Columns not used: {result.unused.join(', ')}.</p>}
        </div>
      )}
      <div className="staff-actions">
        <button className="btn-primary" disabled={busy}>{busy ? 'Importing, keep this page open…' : 'Import students'}</button>
        <button type="button" className="btn-plain" onClick={onClose}>Close</button>
      </div>
    </form>
  )
}
