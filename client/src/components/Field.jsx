export default function Field({ name, label, error, children }) {
  return <div className="field"><label htmlFor={name}>{label}</label>{children}
    {error && <span id={`${name}-error`} className="field-error" role="alert">{error}</span>}</div>;
}
