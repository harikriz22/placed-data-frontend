import { useEffect, useState } from 'react'
import { send } from '../api.js'
import Field from './Field.jsx'
import { PipelineStrip } from './Pipeline.jsx'

export const STATUSES = [['pending', 'Pending Verification'], ['approved', 'Approved'], ['rejected', 'Rejected']]
const pairs = (list = []) => list.map((v) => (typeof v === 'string' ? [v, v] : [v.value, v.label]))

// [field, label, type, choices, required]. type: text | email | tel | url | number | date | select | textarea | bool
const sections = (o) => [
  // Same order as the pipeline strip.
  ['Pipeline', [
    ['status', 'Verified by Placements', 'select', STATUSES, true],
    ['marketing_verified', 'Verified by Marketing', 'bool'],
    ['community_shared', 'Shared with community', 'bool'],
    ['is_published', 'Published', 'bool'],
    ['consent', 'Student agreed to public display', 'bool'],
  ]],
  ['Student', [
    ['full_name', 'Name', 'text', null, true],
    ['contact_number', 'Contact number', 'tel', null, true],
    ['course', 'Course at TechMindZ', 'select', pairs(o?.courses), true],
    ['batch_name', 'Batch name', 'text'],
    ['trainer_name', 'Trainer name', 'text'],
    ['qualification', 'Educational qualification', 'text', null, true],
    ['college', 'College name', 'text', null, true],
  ]],
  ['Placement', [
    ['company', 'Company / Organisation', 'text', null, true],
    ['designation', 'Designation / Job role', 'text', null, true],
    ['placement_type', 'Placement type', 'select', pairs(o?.placement_types)],
    ['placement_month', 'Placed month', 'select', pairs(o?.months), true],
    ['placement_year', 'Placed year', 'number', null, true],
    ['job_location', 'Job location', 'text'],
    ['joining_date', 'Joining date', 'date'],
    ['package', 'Package (amount or N/A if not applicable)', 'text'],
    ['placed_by_tmz', 'Placement team', 'text'],
  ]],
  ['Photo and design', [
    ['photo', 'Student photo', 'file'],
    ['marketing_photo', 'Completed design (uploading it finishes the design step)', 'file'],
    ['photo_link', 'Photo link', 'url'],
  ]],
  ['Links and testimonial', [
    ['journey_poster', 'Journey poster', 'textarea'],
    ['linkedin', 'LinkedIn link', 'url'],
    ['instagram', 'Instagram link', 'url'],
    ['testimonial', 'Testimonial (shown on Success Stories)', 'textarea'],
  ]],
]

export default function RecordDrawer({ record, opts, onClose, onSaved, onDeleted }) {
  const isNew = !record.id
  const [state, setState] = useState({ busy: false, errors: {} })
  const secs = sections(opts)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handle(res, done) {
    if (res.ok) return done(res.status === 204 ? null : await res.json())
    const errors = res.status === 400 ? await res.json()
      : { non_field_errors: [res.status === 403 ? 'You do not have permission to do this.' : `Server error (${res.status}).`] }
    setState({ busy: false, errors })
  }

  async function save(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    // Unticked checkboxes are left out of FormData; send explicit booleans.
    secs.flatMap(([, fs]) => fs).filter((f) => f[2] === 'bool').forEach(([k]) => fd.set(k, e.target[k].checked ? 'true' : 'false'))
    if (!fd.get('photo')?.size) fd.delete('photo') // keep the current photo
    if (!fd.get('marketing_photo')?.size) fd.delete('marketing_photo')
    // Imported records can have gaps. A gap left empty is not sent, so it does not block other edits.
    if (!isNew) [...fd.keys()].forEach((k) => { if (!fd.get(k) && !record[k]) fd.delete(k) })
    setState({ busy: true, errors: {} })
    try {
      await handle(await send(isNew ? 'POST' : 'PATCH', isNew ? '/api/staff/placements/' : `/api/staff/placements/${record.id}/`, fd), onSaved)
    } catch {
      setState({ busy: false, errors: { non_field_errors: ['Network error. Please try again.'] } })
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${record.full_name}'s record permanently? This also deletes the photo.`)) return
    setState({ busy: true, errors: {} })
    try {
      await handle(await send('DELETE', `/api/staff/placements/${record.id}/`), () => onDeleted(record.id))
    } catch {
      setState({ busy: false, errors: { non_field_errors: ['Network error. Please try again.'] } })
    }
  }

  const err = (k) => state.errors[k] && <small className="field-error">{[].concat(state.errors[k]).join(' ')}</small>

  function input([name, label, type, choices, required]) {
    const value = record[name]
    if (type === 'bool') {
      return (
        <label key={name} className="toggle">
          <input type="checkbox" name={name} defaultChecked={!!value} />
          <span>{label}</span>{err(name)}
        </label>
      )
    }
    const common = { name, required: required && (isNew || !!value), defaultValue: value ?? '' }
    let control
    if (type === 'select') {
      control = (
        <select {...common}>
          <option value="" disabled>Select…</option>
          {choices.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      )
    } else if (type === 'textarea') control = <textarea rows="3" {...common} />
    else if (type === 'file') {
      control = (
        <div className="photo-edit">
          {value && <img src={value} alt={record.full_name} />}
          <input type="file" name={name} accept="image/jpeg,image/png,image/webp" required={isNew && name === 'photo'} />
        </div>
      )
    } else control = <input type={type} {...common} {...(type === 'number' ? { min: 2000, max: 2100 } : {})} />
    return <Field key={name} label={label} required={required || (type === 'file' && isNew && name === 'photo')}>{control}{err(name)}</Field>
  }

  return (
    <div className="drawer-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="drawer" onSubmit={save} role="dialog" aria-modal="true" aria-label={isNew ? 'Add student' : `Edit ${record.full_name}`}>
        <header className="drawer-head">
          {record.photo && <img className="drawer-photo" src={record.photo} alt="" />}
          <div className="drawer-title">
            <h2>{isNew ? 'Add a placed student' : record.full_name}</h2>
            {!isNew && <p>{record.designation} at {record.company}</p>}
            {!isNew && <PipelineStrip p={record} />}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className="drawer-body">
          {state.errors.non_field_errors && <p className="alert error">{state.errors.non_field_errors.join(' ')}</p>}
          {secs.map(([title, fields]) => (
            <fieldset key={title} className="drawer-section">
              <legend>{title}</legend>
              <div className="drawer-grid">{fields.map(input)}</div>
            </fieldset>
          ))}
          {!isNew && (
            <p className="muted meta">
              Added by {record.created_by} on {new Date(record.created_at).toLocaleString()}.
              Last changed {new Date(record.updated_at).toLocaleString()}.
              {!record.declaration && ' Added by staff, so there is no student declaration.'}
            </p>
          )}
        </div>

        <footer className="drawer-foot">
          {!isNew && <button type="button" className="btn-danger" onClick={remove} disabled={state.busy}>Delete</button>}
          <span className="spacer" />
          <button type="button" className="btn-plain" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={state.busy}>{state.busy ? 'Saving…' : isNew ? 'Add student' : 'Save changes'}</button>
        </footer>
      </form>
    </div>
  )
}
