export default function Pagination({ page, limit, total, disabled, onPage, onLimit }) {
  const last = Math.max(1, Math.ceil(total / limit));
  return <nav className="pagination" aria-label="Book pages">
    <button type="button" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
    <span>Page {page} of {last} · {total} matching books</span>
    <button type="button" disabled={disabled || page >= last} onClick={() => onPage(page + 1)}>Next</button>
    <label>Books per page<select value={limit} disabled={disabled} onChange={(e) => onLimit(Number(e.target.value))}>
      {[1, 5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
    </select></label>
  </nav>;
}
