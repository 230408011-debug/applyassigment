const key = 'reading-list-session';
export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(key));
    return session && typeof session.token === 'string' && session.user && typeof session.user === 'object'
      ? { token: session.token, user: session.user } : null;
  } catch { return null; }
}
export function writeSession(session) {
  if (session) localStorage.setItem(key, JSON.stringify({ token: session.token, user: session.user }));
  else localStorage.removeItem(key);
}
