import { useState } from 'react';
import { addAuthor, patchAuthor, removeAuthor } from '../api/authors.js';
const currentYear = new Date().getFullYear();
export default function Authors({ authors, isAdmin, onChanged }) {
  const [name, setName] = useState(''), [born, setBorn] = useState('');
  const [editing, setEditing] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  function reset() { setName(''); setBorn(''); setEditing(null); }
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const values = { name, ...(born !== '' ? { born: Number(born) } : editing ? { born: null } : {}) };
      if (editing) await patchAuthor(editing.id, values); else await addAuthor(values);
      reset(); onChanged();
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  async function remove(author) {
    if (!window.confirm(`Delete author "${author.name}"?`)) return;
    setBusy(true); setError('');
    try { await removeAuthor(author.id); if (editing?.id === author.id) reset(); onChanged(); }
    catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  return <section aria-labelledby="authors-title"><h2 id="authors-title">Authors</h2>
    <form aria-label="Author form" onSubmit={submit}><fieldset disabled={busy}>
      <label>Author name<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></label>
      <label>Birth year (optional)<input type="number" min={1000} max={currentYear} step={1} value={born} onChange={(e) => setBorn(e.target.value)} /></label>
      <button type="submit" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save author' : 'Add author'}</button>
      {editing && <button type="button" onClick={() => { reset(); setError(''); }}>Cancel author edit</button>}
    </fieldset></form>
    {!isAdmin && <p>All signed-in readers can add authors. Administrators manage existing authors.</p>}
    {error && <p role="alert" className="error">{error}</p>}
    {authors.length === 0 ? <p>No authors yet. Add one before adding a book.</p> : <ul className="authors">
      {authors.map((author) => <li key={author.id}><span>{author.name}{author.born ? ` (${author.born})` : ''}</span>
        {isAdmin && <div><button type="button" disabled={busy} onClick={() => { setEditing(author); setName(author.name); setBorn(author.born ?? ''); setError(''); }} aria-label={`Edit author ${author.name}`}>Edit author</button>
        <button type="button" disabled={busy} onClick={() => remove(author)} aria-label={`Delete author ${author.name}`}>Delete author</button></div>}</li>)}
    </ul>}
  </section>;
}
