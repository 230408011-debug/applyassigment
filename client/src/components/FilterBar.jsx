export default function FilterBar({ filters, courses, onChange }) {
  const change = (key, value) => onChange({ ...filters, [key]: value });
  return <fieldset className="filter-bar"><legend>Find tasks</legend>
    <div><label htmlFor="filter-search">Search titles</label><input id="filter-search" type="search" value={filters.q} onChange={(e) => change('q', e.target.value)} placeholder="Search your tasks" /></div>
    <div><label htmlFor="filter-course">Filter by course</label><select id="filter-course" value={filters.courseId} onChange={(e) => change('courseId', e.target.value)}><option value="">All courses</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</select></div>
    <div><label htmlFor="filter-state">Filter by state</label><select id="filter-state" value={filters.state} onChange={(e) => change('state', e.target.value)}>{['All', 'Pending', 'Completed', 'Overdue'].map((s) => <option key={s}>{s}</option>)}</select></div>
  </fieldset>;
}
