import type { Game } from '../../entities/types';
import { colorFor } from '../ui';
import styles from './visuals.module.css';

const GAME_COLORS: Record<string, string> = {
  'diablo-4': '#5c1d18',
  'path-of-exile-2': '#4d3820',
  'elden-ring': '#3c4a26',
  'world-of-warcraft': '#1d3b57',
};

/** Обложка игры: фото, если задано coverUrl, иначе плоская плашка цвета игры. */
export function GameCover({
  game,
  className,
}: {
  game: Pick<Game, 'slug' | 'title' | 'coverUrl'>;
  className?: string;
}) {
  return (
    <div
      className={[styles.cover, className].filter(Boolean).join(' ')}
      style={{ background: GAME_COLORS[game.slug] ?? 'var(--bg-strong)' }}
      aria-hidden
    >
      {game.coverUrl ? <img src={game.coverUrl} alt="" loading="lazy" /> : <span>{game.title}</span>}
    </div>
  );
}

/** Миниатюра билда: буква класса на плоском фоне цвета класса. */
export function BuildThumb({ seed, label, size = 88 }: { seed: string; label: string; size?: number }) {
  return (
    <span
      className={styles.thumb}
      style={{ width: size, height: size, background: colorFor(seed), fontSize: size * 0.4 }}
      aria-hidden
    >
      {label.slice(0, 1).toUpperCase()}
    </span>
  );
}
