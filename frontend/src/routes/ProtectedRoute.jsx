import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorState, SkeletonLoader } from '../components/common/UI';
export function ProtectedRoute({ guest = false }) {
  const { status, user, error, restore } = useAuth();
  const location = useLocation();
  if (status === 'loading')
    return (
      <main className="fatal">
        <SkeletonLoader />
      </main>
    );
  if (status === 'error' && !guest)
    return (
      <main className="fatal">
        <ErrorState error={error} retry={restore} />
      </main>
    );
  if (guest) return <Outlet />;
  if (!user)
    return (
      <Navigate
        to="/login"
        replace
        state={
          status === 'signed-out'
            ? null
            : { expired: status === 'expired', from: location.pathname + location.search }
        }
      />
    );
  return <Outlet />;
}
