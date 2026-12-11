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
    // Checkboxes/radios: send explicit booleans DRF understands.
    fd.set('consent', fd.get('consent') === 'yes' ? 'true' : 'false')
    fd.set('declaration', fd.get('declaration') ? 'true' : 'false')
    if (!fd.get('joining_date')) fd.delete('joining_date')
    setStatus({ state: 'sending', errors: {} })
    try {
      const r = await fetch('/api/submissions/', { method: 'POST', body: fd })
      if (r.ok) { setStatus({ state: 'done', errors: {} }); window.scrollTo(0, 0); return }
      const errors = r.status === 400 ? await r.json() : { non_field_errors: [`Server error (${r.status}).`] }
      setStatus({ state: 'idle', errors })
    } catch {
      setStatus({ state: 'idle', errors: { non_field_errors: ['Network error. Please try again.'] } })
    }
  }

  if (status.state === 'done') {
    return (
      <section className="wrap section narrow">
        <div className="card success-box">
          <h1>Thank you! 🎉</h1>
          <p>Your placement details were submitted and are <b>pending verification</b> by the TechMindZ Placement Department.
            Once approved, your achievement will appear on the leaderboard.</p>
        </div>
      </section>
    )
  }

  const err = (k) => status.errors[k] && <small className="field-error">{status.errors[k].join(' ')}</small>

  return (
    <section className="wrap section narrow">
      <h1>Student Placement Details Submission Form</h1>
      <div className="card intro">
        <p><b>Congratulations on your placement!</b></p>
        <p>TechMindZ is updating its official Student Placement Leaderboard to showcase our students' career achievements.
          Your details will be reviewed and verified by the Placement Department before being published.
          Your contact number and email are never shown publicly.</p>
      </div>

      {status.errors.non_field_errors && <p className="alert error">{status.errors.non_field_errors.join(' ')}</p>}

      <form onSubmit={onSubmit} className="form">
        <fieldset className="card">
          <legend>1. Student information</legend>
          <Field label="Full name (as it should appear on the website)" required><input name="full_name" required maxLength={120} />{err('full_name')}</Field>
          <div className="row2">
            <Field label="Contact number" required><input name="contact_number" type="tel" required pattern="[0-9+\- ]{7,20}" />{err('contact_number')}</Field>
            <Field label="Email address" required><input name="email" type="email" required />{err('email')}</Field>
          </div>
          <Field label="Course completed at TechMindZ" required>
            <select name="course" required defaultValue=""><option value="" disabled>Select course</option>
              {opts?.courses.map((c) => <option key={c}>{c}</option>)}</select>{err('course')}
          </Field>
          <div className="row2">
            <Field label="Educational qualification" required><input name="qualification" required placeholder="e.g. B.Tech CSE" />{err('qualification')}</Field>
            <Field label="College / University name" required><input name="college" required />{err('college')}</Field>
          </div>
          <div className="row2">
            <Field label="LinkedIn profile link"><input name="linkedin" type="url" placeholder="https://www.linkedin.com/in/…" />{err('linkedin')}</Field>
            <Field label="Instagram profile link"><input name="instagram" type="url" placeholder="https://www.instagram.com/…" />{err('instagram')}</Field>
          </div>
        </fieldset>

        <fieldset className="card">
          <legend>2. Placement information</legend>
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

        <fieldset className="card">
          <legend>3. Photograph and consent</legend>
          <Field label="Recent professional photograph" required
            hint="Clear, good-quality photo. No group photos; your face should be clearly visible. Max 5 MB.">
            <input name="photo" type="file" accept="image/*" required />{err('photo')}
          </Field>
          <Field label="A short message about your journey (optional)" hint="May be shown on the Success Stories page.">
            <textarea name="testimonial" rows="3" maxLength={500} />
          </Field>
          <div className="field">
            <span>Do you give permission to TechMindZ to display your name, photograph, course, company name and job
              designation on its official website and social media platforms?<em> *</em></span>
            <label className="choice"><input type="radio" name="consent" value="yes" required /> Yes, I give my consent</label>
            <label className="choice"><input type="radio" name="consent" value="no" /> No, I do not give my consent</label>
            {err('consent')}
          </div>
        </fieldset>

        <fieldset className="card">
          <legend>4. Declaration</legend>
          <label className="choice">
            <input type="checkbox" name="declaration" required />
            <span>I confirm that the information provided in this form is accurate and genuine. I understand that the TechMindZ
              Placement Department will verify the submitted details before publishing them on the official website or using
              them for promotional purposes.</span>
          </label>
          {err('declaration')}
        </fieldset>

        <button className="btn btn-block" disabled={status.state === 'sending'}>
          {status.state === 'sending' ? 'Submitting…' : 'Submit placement details'}
        </button>
      </form>
    </section>
  )
}
