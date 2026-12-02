export default function Navigation({ view }) {
  return <nav aria-label="Main navigation">{['Dashboard', 'Courses', 'Tasks'].map((name) =>
    <a key={name} href={`#${name.toLowerCase()}`} aria-current={view === name ? 'page' : undefined}>{name}</a>)}</nav>;
}
