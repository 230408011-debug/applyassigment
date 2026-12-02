export default function SummaryCard({ label, value, children }) {
  return <article className="summary-card"><h3>{label}</h3><p className="summary-number">{value}</p><span>{children}</span></article>;
}
