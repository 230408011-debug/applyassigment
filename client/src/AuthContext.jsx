import { useEffect, useState } from 'react';
import * as auth from './api/auth.js';
import { onUnauthorized, setToken } from './api/request.js';
import { readSession, writeSession } from './api/session.js';
import { AuthContext } from './auth-context.js';
export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [ready, setReady] = useState(!session);
  const [message, setMessage] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [restoreRequest, setRestoreRequest] = useState(session);
  function logout(reason = '') {
    setToken(''); setSession(null); setRestoreRequest(null); setReady(true); setRestoreError(''); setMessage(reason);
    try { writeSession(null); } catch { /* Session is cleared in memory even if storage is unavailable. */ }
  }
  useEffect(() => onUnauthorized(() => logout('Your session has expired. Please sign in again.')), []);
  useEffect(() => {
    const saved = restoreRequest;
    if (!saved) return;
    const controller = new AbortController(); setToken(saved.token);
    auth.me(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      const verified = { token: saved.token, user }; writeSession(verified); setSession(verified); setReady(true);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) setReady(true);
      else setRestoreError(error.message || 'Could not verify the saved session.');
    });
    return () => controller.abort();
  }, [restoreRequest]);
  async function login(credentials) {
    setMessage(''); const result = await auth.login(credentials);
    // A password is never included in the saved session.
    writeSession(result); setToken(result.token); setRestoreRequest(null); setSession(result); setReady(true); setRestoreError('');
  }
  async function register(credentials) { setMessage(''); return auth.register(credentials); }
  return <AuthContext.Provider value={{ user: session?.user || null, token: session?.token || '', ready, message, restoreError,
    login, register, logout, retryRestore: () => { const saved = readSession(); if (!saved) { logout(); return; } setReady(false); setRestoreError(''); setRestoreRequest(saved); } }}>{children}</AuthContext.Provider>;
}
