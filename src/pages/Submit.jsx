import { useState } from 'react'
import { useApi } from '../api.js'
import Field from '../components/Field.jsx'

const thisYear = new Date().getFullYear()

export default function Submit() {
  const { data: opts } = useApi('/api/options/')
  const [status, setStatus] = useState({ state: 'idle', errors: {} })

  async function onSubmit(e) {
    e.preventDefault()
    const fd = new FormData(e.target)
    // Checkboxes: send explicit booleans DRF understands.
    fd.set('declaration', fd.get('declaration') ? 'true' : 'false')
    if (!fd.get('joining_date')) fd.delete('joining_date')
    setStatus({ state: 'sending', errors: {} })
    try {
      const r = await fetch('/api/submissions/', { method: 'POST', body: fd })
      if (r.ok) { setStatus({ state: 'done', errors: {} }); window.scrollTo(0, 0); return }
      const errors = r.status === 400 ? await r.json()
        : { non_field_errors: [r.status === 429 ? 'Too many submissions from this connection. Try again in an hour.'
          : `The form could not be sent (error ${r.status}). Try again in a few minutes.`] }
      setStatus({ state: 'idle', errors })
    } catch {
      setStatus({ state: 'idle', errors: { non_field_errors: ['No connection to the server. Check your internet and try again.'] } })
    }
  }

  if (status.state === 'done') {
    return (
      <section className="wrap submitted">
        <div>
          <h1>Your details are with the Placement Department</h1>
          <p>They will check your company and job role before anything is published. If something needs correcting,
            contact the department directly; the form accepts one submission per student.</p>
        </div>
      </section>
    )
  }

  const err = (k) => status.errors[k] && <small className="field-error">{status.errors[k].join(' ')}</small>

  return (
    <section className="wrap submit-page">
      <div className="submit-intro">
        <h1>You got the job. Tell us about it.</h1>
        <p>Fill in your placement details and the Placement Department will check them before they are published.
          Your contact number is never shown publicly.</p>
      </div>

      <form onSubmit={onSubmit} className="form">
        <p className="muted">Fields marked <em>*</em> are required.</p>
        <fieldset>
          <legend>About you</legend>
          <Field label="Full name" required hint="As it should appear on the website."><input name="full_name" required maxLength={120} />{err('full_name')}</Field>
          <div className="row2">
            <Field label="Contact number" required><input name="contact_number" type="tel" required pattern="[0-9+\- ]{7,20}" />{err('contact_number')}</Field>
            <Field label="Course completed at TechMindZ" required>
              <select name="course" required defaultValue=""><option value="" disabled>Select course</option>
                {opts?.courses.map((c) => <option key={c}>{c}</option>)}</select>{err('course')}
            </Field>
          </div>
          <div className="row2">
            <Field label="Batch name"><input name="batch_name" maxLength={120} />{err('batch_name')}</Field>
            <Field label="Trainer name"><input name="trainer_name" maxLength={120} />{err('trainer_name')}</Field>
          </div>
          <div className="row2">
            <Field label="Educational qualification" required><input name="qualification" required placeholder="e.g. B.Tech CSE" />{err('qualification')}</Field>
            <Field label="College / University name" required><input name="college" required />{err('college')}</Field>
          </div>
          <div className="row2">
            <Field label="LinkedIn profile link"><input name="linkedin" type="url" placeholder="https://www.linkedin.com/in/…" />{err('linkedin')}</Field>
            <Field label="Instagram profile link"><input name="instagram" type="url" placeholder="https://www.instagram.com/…" />{err('instagram')}</Field>
          </div>
        </fieldset>

        <fieldset>
          <legend>Your placement</legend>
          <div className="row2">
            <Field label="Placement type" required>
              <select name="placement_type" required defaultValue=""><option value="" disabled>Select type</option>
                {opts?.placement_types.map((t) => <option key={t}>{t}</option>)}</select>{err('placement_type')}
            </Field>
            <Field label="Company / Organisation name" required><input name="company" required />{err('company')}</Field>
          </div>
          <div className="row2">
            <Field label="Designation / Job role" required><input name="designation" required />{err('designation')}</Field>
            <Field label="Job location" required><input name="job_location" required />{err('job_location')}</Field>
          </div>
          <Field label="Package details" hint="Mention the package amount or enter N/A if not applicable. For the Placement Department only, never shown publicly.">
            <input name="package" maxLength={40} placeholder="e.g. 4.5 LPA or N/A" />{err('package')}
          </Field>
          <div className="row3">
            <Field label="Placement month" required>
              <select name="placement_month" required defaultValue=""><option value="" disabled>Month</option>
                {opts?.months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>{err('placement_month')}
            </Field>
            <Field label="Placement year" required>
              <input name="placement_year" type="number" required min="2000" max="2100" defaultValue={thisYear} />{err('placement_year')}
            </Field>
            <Field label="Joining date"><input name="joining_date" type="date" />{err('joining_date')}</Field>
          </div>
        </fieldset>

        <fieldset>
          <legend>Your photo and message</legend>
          <Field label="Recent professional photograph" required
            hint="Clear, good-quality photo. No group photos; your face should be clearly visible. JPG, PNG or WebP, up to 5 MB.">
            <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required />{err('photo')}
          </Field>
          <Field label="A short message about your journey" hint="May be published with your name. Up to 500 characters.">
            <textarea name="testimonial" rows="3" maxLength={500} />{err('testimonial')}
          </Field>
        </fieldset>

        <fieldset>
          <legend>Declaration</legend>
          <label className="choice">
            <input type="checkbox" name="declaration" required />
            <span>I confirm that the information provided in this form is accurate and genuine. I understand that the TechMindZ
              Placement Department will verify the submitted details before publishing them on the official website or using
              them for promotional purposes.</span>
          </label>
          {err('declaration')}
        </fieldset>

        {Object.keys(status.errors).length > 0 && (
          <p className="alert error" role="alert">
            {status.errors.non_field_errors?.join(' ') || 'Some details need correcting. Check the messages above.'}
          </p>
        )}
        <button className="btn" disabled={status.state === 'sending'}>
          {status.state === 'sending' ? 'Sending…' : 'Submit placement details'}
        </button>
      </form>
    </section>
  )
}
