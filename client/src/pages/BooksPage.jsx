import { useEffect, useState } from 'react';
import { listBooks, getStats, addBook, replaceBook, patchBook, removeBook } from '../api/books.js';
import { listAuthors } from '../api/authors.js';
import Stats from '../components/Stats.jsx';
import BookForm from '../components/BookForm.jsx';
import Filters from '../components/Filters.jsx';
import BookList from '../components/BookList.jsx';
import Authors from '../components/Authors.jsx';
import Pagination from '../components/Pagination.jsx';
import '../App.css';
import { useAuth } from '../AuthContext.jsx';

export default function BooksPage() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState({ q: '', genre: '', read: '', author: '', tag: '', sort: 'createdAt', order: 'asc' });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [formKey, setFormKey] = useState(0);

  function refresh() {
    setLoading(true); setError(''); setRevision((n) => n + 1);
  }
  function changeFilters(values) {
    setLoading(true); setError(''); setPage(1); setFilters(values);
  }
  async function saveBook(values) {
    setBusy(true); setActionError(''); setNotice('');
    try {
      if (editing) await replaceBook(editing.id, values);
      else await addBook(values);
      setEditing(null); setFormKey((n) => n + 1);
      refresh(); setNotice('Book saved.');
    } catch (problem) { setActionError(problem.message); }
    finally { setBusy(false); }
  }
  async function changeBook(book, changes) {
    setBusy(true); setActionError(''); setNotice('');
    try {
      await patchBook(book.id, changes);
      if (editing?.id === book.id) setEditing(null);
      refresh(); setNotice('Book updated.');
    } catch (problem) { setActionError(problem.message); }
    finally { setBusy(false); }
  }
  async function deleteBook(book) {
    if (!window.confirm(`Delete "${book.title}"?`)) return;
    setBusy(true); setActionError(''); setNotice('');
    try {
      await removeBook(book.id);
      if (books.length === 1 && page > 1) setPage((n) => n - 1);
      if (editing?.id === book.id) setEditing(null);
      refresh(); setNotice('Book deleted.');
    } catch (problem) { setActionError(problem.message); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    let correctingPage = false;
    Promise.all([listBooks({ ...filters, page, limit }, controller.signal), getStats(controller.signal), listAuthors(controller.signal)])
      .then(([result, newStats, newAuthors]) => {
        if (controller.signal.aborted) return;
        const last = Math.max(1, Math.ceil(result.total / limit));
        if (page > last) { correctingPage = true; setPage(last); setLoading(true); return; }
        setBooks(result.items); setTotal(result.total); setStats(newStats); setAuthors(newAuthors);
      })
      .catch((problem) => {
        if (problem.name !== 'AbortError' && !controller.signal.aborted) setError(problem.message);
      })
      .finally(() => { if (!controller.signal.aborted && !correctingPage) setLoading(false); });
    return () => controller.abort();
  }, [filters, page, limit, revision]);

  return <main>
    <header><p>CMP309 · Assignment 11</p><h1>My Reading List</h1><p>Özcan Öztürk · 230408011</p><p>Signed in as {user.email} · {user.role}</p><button type="button" onClick={() => logout()}>Log out</button></header>
    <p className="note">Your reading list is saved between server restarts.</p>
    <Authors authors={authors} isAdmin={user.role === 'admin'} onChanged={refresh} />
    <Filters filters={filters} authors={authors} onChange={changeFilters} disabled={busy} />
    {actionError && <p role="alert" className="error">{actionError}</p>}
    {notice && <p role="status" className="success">{notice}</p>}
    <BookForm key={`${editing?.id ?? 'new'}-${formKey}`} book={editing} authors={authors} busy={busy || loading} onSave={saveBook} onCancel={() => setEditing(null)} />
    <Stats stats={stats} />
    {loading ? <p role="status">Loading books...</p> : error
      ? <div role="alert">{error} <button onClick={refresh}>Retry</button></div>
      : <BookList books={books} busy={busy} onEdit={(book) => { setEditing(book); setActionError(''); setNotice(''); }} onToggle={(book) => changeBook(book, { read: !book.read, rating: book.read ? null : book.rating })} onRate={(book, rating) => changeBook(book, { rating })} onDelete={deleteBook} />}
    <Pagination page={page} limit={limit} total={total} disabled={busy || loading} onPage={(value) => { setLoading(true); setPage(value); }} onLimit={(value) => { setLoading(true); setPage(1); setLimit(value); }} />
  </main>;
}
