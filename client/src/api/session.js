const key = 'reading-list-session';
export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(key));
    if (session && typeof session.token === 'string' && session.token.length > 0
      && session.user && typeof session.user.id === 'string' && typeof session.user.email === 'string'
      && ['user', 'admin'].includes(session.user.role)) return { token: session.token, user: session.user };
    if (session) localStorage.removeItem(key);
    return null;
  } catch { return null; }
}
export function writeSession(session) {
  if (session) localStorage.setItem(key, JSON.stringify({ token: session.token, user: session.user }));
  else localStorage.removeItem(key);
}
