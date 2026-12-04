import { ButtonLink, Card, EmptyState } from '../../components/common/UI';
import { useAuth } from '../../context/AuthContext';
export function NotFound() {
  const { user } = useAuth();
  return (
    <main className="fatal">
      <Card>
        <EmptyState title="Page not found" message="We couldn’t find that page.">
          <ButtonLink to={user ? '/' : '/login'}>
            {user ? 'Go to dashboard' : 'Go to sign in'}
          </ButtonLink>
        </EmptyState>
      </Card>
    </main>
  );
}
