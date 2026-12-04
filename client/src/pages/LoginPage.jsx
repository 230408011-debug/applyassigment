import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { SessionLoading } from '../ProtectedRoute.jsx';
export default function LoginPage() {
  const auth = useAuth(); const location = useLocation(), navigate = useNavigate();
  const [registering, setRegistering] = useState(false), [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const requested = location.state?.from;
  const target = requested?.pathname?.startsWith('/') && !requested.pathname.startsWith('//') && requested.pathname !== '/login'
    ? { pathname: requested.pathname, search: requested.search || '', hash: requested.hash || '' } : '/books';
  if (!auth.ready) return <SessionLoading />;
  if (auth.user) return <Navigate to={target} replace />;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (registering) { await auth.register({ email, password }); setRegistering(false); setPassword(''); setNotice('Account created. Sign in with your new password.'); }
      else { await auth.login({ email, password }); navigate(target, { replace: true }); }
    } catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }
  return <main className="login-page"><header><p>CMP309 · Assignment 11</p><h1>My Reading List</h1></header>
    <section><h2>{registering ? 'Create an account' : 'Sign in'}</h2>
      {auth.message && <p role="status" className="error">{auth.message}</p>}{notice && <p role="status">{notice}</p>}{error && <p role="alert" className="error">{error}</p>}
      <form onSubmit={submit}><fieldset disabled={busy}>
        <label htmlFor="login-email">Email</label><input id="login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="login-password">Password</label><input id="login-password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={registering ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} />
        {registering && <p>Use at least 8 characters and at most 72 UTF-8 bytes.</p>}
        <button type="submit">{busy ? 'Please wait...' : registering ? 'Register' : 'Sign in'}</button>
      </fieldset></form>
      <button type="button" disabled={busy} onClick={() => { setRegistering(!registering); setError(''); setNotice(''); }}>{registering ? 'Back to sign in' : 'Create an account'}</button>
    </section></main>;
}
