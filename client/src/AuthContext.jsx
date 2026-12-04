import { createContext, useContext, useEffect, useState } from 'react';
import * as auth from './api/auth.js';
import { onUnauthorized, setToken } from './api/request.js';
import { readSession, writeSession } from './api/session.js';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [ready, setReady] = useState(!session);
  const [message, setMessage] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [revision, setRevision] = useState(0);
  function logout(reason = '') {
    setToken(''); setSession(null); setReady(true); setRestoreError(''); setMessage(reason);
    try { writeSession(null); } catch { /* Session is cleared in memory even if storage is unavailable. */ }
  }
  useEffect(() => onUnauthorized(() => logout('Your session has expired. Please sign in again.')), []);
  useEffect(() => {
    const saved = readSession();
    if (!saved) { setReady(true); return; }
    const controller = new AbortController(); setReady(false); setRestoreError(''); setToken(saved.token);
    auth.me(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      const verified = { token: saved.token, user }; writeSession(verified); setSession(verified); setReady(true);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) setReady(true);
      else setRestoreError(error.message || 'Could not verify the saved session.');
    });
    return () => controller.abort();
  }, [revision]);
  async function login(credentials) {
    setMessage(''); const result = await auth.login(credentials);
    // A password is never included in the saved session.
    writeSession(result); setToken(result.token); setSession(result); setReady(true); setRestoreError('');
  }
  async function register(credentials) { setMessage(''); return auth.register(credentials); }
  return <AuthContext.Provider value={{ user: session?.user || null, token: session?.token || '', ready, message, restoreError,
    login, register, logout, retryRestore: () => setRevision((n) => n + 1) }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used inside AuthProvider'); return value;
}
