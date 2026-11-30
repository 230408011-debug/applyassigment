import { useState } from 'react';
import { addAuthor, removeAuthor } from '../api/authors.js';
const currentYear = new Date().getFullYear();

export default function Authors({ authors, onChanged }) {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await addAuthor({ name, ...(born !== '' ? { born: Number(born) } : {}) });
      setName(''); setBorn(''); onChanged();
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  async function remove(author) {
    if (!window.confirm(`Delete author "${author.name}"?`)) return;
    setBusy(true); setError('');
    try { await removeAuthor(author.id); onChanged(); }
    catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  return <section aria-labelledby="authors-title"><h2 id="authors-title">Authors</h2>
    <form aria-label="Add author" onSubmit={submit}><fieldset disabled={busy}>
      <label>Author name<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></label>
      <label>Birth year (optional)<input type="number" min={1000} max={currentYear} step={1} value={born} onChange={(e) => setBorn(e.target.value)} /></label>
      <button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Add author'}</button>
    </fieldset></form>
    {error && <p role="alert" className="error">{error}</p>}
    {authors.length === 0 ? <p>No authors yet. Add one before adding a book.</p> : <ul className="authors">
      {authors.map((author) => <li key={author.id}><span>{author.name}{author.born ? ` (${author.born})` : ''}</span>
        <button type="button" disabled={busy} onClick={() => remove(author)} aria-label={`Delete author ${author.name}`}>Delete author</button></li>)}
    </ul>}
  </section>;
}
