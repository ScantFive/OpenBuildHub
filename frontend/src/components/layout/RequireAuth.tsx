import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import { selectCurrentUser, selectSessionStatus } from '../../features/auth/authSlice';
import { Skeleton } from '../ui';

/** Пускает на страницу только после входа; иначе отправляет на /login с возвратом. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAppSelector(selectCurrentUser);
  const session = useAppSelector(selectSessionStatus);
  const location = useLocation();

  if (session === 'idle' || session === 'loading') {
    return (
      <div aria-busy="true" aria-label="Проверяем вход">
        <Skeleton width="40%" height={36} />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}
