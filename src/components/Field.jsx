export default function Field({ label, required, children, hint }) {
  return (
    <label className="field">
      <span>{label}{required && <em> *</em>}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  )
}
