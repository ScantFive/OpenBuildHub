import { CaretRight, Stack } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import type { AsyncStatus } from '../../app/createAppAsyncThunk';
import type { GameWithRefs } from '../../entities/types';
import { buildsLabel } from '../../lib/format';
import { Card, ErrorState, Skeleton } from '../ui';
import { GameCover } from './visuals';
import styles from './GameGrid.module.css';

interface GameGridProps {
  games: GameWithRefs[];
  status: AsyncStatus;
  errorMessage?: string;
  onRetry?: () => void;
}

/** Плитки игр с состояниями загрузки и ошибки. */
export function GameGrid({ games, status, errorMessage, onRetry }: GameGridProps) {
  if (status === 'failed' && games.length === 0) {
    return <ErrorState title="Не удалось загрузить игры" message={errorMessage ?? ''} onRetry={onRetry} />;
  }
  if (games.length === 0) {
    return (
      <div className={styles.grid} aria-busy="true" aria-label="Игры: загрузка">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} compact aria-hidden className={styles.card}>
            <Skeleton height={120} radius="var(--radius-sm)" />
            <Skeleton width="60%" height={20} style={{ marginTop: 12 }} />
          </Card>
        ))}
      </div>
    );
  }
  return (
    <ul className={styles.grid} aria-label="Игры">
      {games.map((g) => (
        <li key={g.id}>
          <Card compact interactive className={styles.card}>
            <GameCover game={g} className={styles.cover} />
            <div className={styles.footer}>
              <div>
                <Link to={`/games/${g.slug}`} className={styles.link}>
                  {g.title}
                </Link>
                <p className={styles.count}>
                  <Stack aria-hidden /> {buildsLabel(g.buildCount)}
                </p>
              </div>
              <CaretRight aria-hidden className={styles.caret} />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
