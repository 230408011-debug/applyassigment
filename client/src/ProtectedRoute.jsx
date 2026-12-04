import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
export function SessionLoading() {
  const { restoreError, retryRestore } = useAuth();
  return restoreError ? <main><div role="alert"><p>{restoreError}</p><button onClick={retryRestore}>Retry session</button></div></main>
    : <main><p role="status">Checking your session...</p></main>;
}
export default function ProtectedRoute({ children }) {
  const { user, ready } = useAuth(); const location = useLocation();
  if (!ready) return <SessionLoading />;
  return user ? children : <Navigate to="/login" replace state={{ from: location }} />;
}
