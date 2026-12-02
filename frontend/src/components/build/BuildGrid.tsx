import type { ReactNode } from 'react';
import type { AsyncStatus } from '../../app/createAppAsyncThunk';
import type { BuildSummary, GameWithRefs } from '../../entities/types';
import { ErrorState } from '../ui';
import { BuildCard, BuildCardSkeleton } from './BuildCard';
import styles from './BuildGrid.module.css';

interface BuildGridProps {
  items: BuildSummary[];
  status: AsyncStatus;
  errorMessage?: string;
  games: Record<string, GameWithRefs | undefined>;
  showGame?: boolean;
  empty: ReactNode;
  onRetry?: () => void;
  onToggleFavorite?: (build: BuildSummary) => void;
  /** Подпись списка для скринридеров. */
  label: string;
  skeletonCount?: number;
}

/** Сетка карточек с состояниями загрузки, ошибки и пустого результата. */
export function BuildGrid({
  items,
  status,
  errorMessage,
  games,
  showGame,
  empty,
  onRetry,
  onToggleFavorite,
  label,
  skeletonCount = 4,
}: BuildGridProps) {
  const firstLoad = (status === 'loading' || status === 'idle') && items.length === 0;

  if (firstLoad) {
    return (
      <div className={styles.grid} aria-busy="true" aria-label={`${label}: загрузка`}>
        {Array.from({ length: skeletonCount }, (_, i) => (
          <BuildCardSkeleton key={i} />
        ))}
      </div>
    );
  }
  if (status === 'failed' && items.length === 0) {
    return <ErrorState message={errorMessage ?? 'Попробуйте ещё раз.'} onRetry={onRetry} />;
  }
  if (items.length === 0) return <>{empty}</>;

  return (
    <ul className={styles.grid} aria-label={label} aria-busy={status === 'loading' || undefined}>
      {items.map((b) => (
        <li key={b.id}>
          <BuildCard
            build={b}
            game={games[b.gameId]}
            showGame={showGame}
            onToggleFavorite={onToggleFavorite}
          />
        </li>
      ))}
    </ul>
  );
}
