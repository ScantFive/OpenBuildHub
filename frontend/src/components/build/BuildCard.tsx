import { GitFork, Star } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import type { BuildSummary, GameWithRefs } from '../../entities/types';
import { resolveRefNames } from '../../features/games/gamesSlice';
import { timeAgo } from '../../lib/format';
import { Avatar, Card, Skeleton, Tag, TagList } from '../ui';
import { BuildThumb } from './visuals';
import styles from './BuildCard.module.css';

interface BuildCardProps {
  build: BuildSummary;
  game: GameWithRefs | undefined;
  /** Показать название игры в тегах: нужно в общих списках, не нужно на странице игры. */
  showGame?: boolean;
  onToggleFavorite?: (build: BuildSummary) => void;
  favoritePending?: boolean;
}

export function BuildCard({
  build,
  game,
  showGame = true,
  onToggleFavorite,
  favoritePending,
}: BuildCardProps) {
  const { revision: rev } = build;
  const refs = resolveRefNames(game, rev);

  return (
    <Card
      as="article"
      compact
      interactive
      className={styles.card}
      aria-labelledby={`build-${build.id}-title`}
    >
      <BuildThumb seed={rev.characterClassId} label={refs.className || rev.title} />
      <div className={styles.body}>
        <p className={styles.meta}>
          <Avatar user={build.author} size={20} />
          <span className={styles.author}>{build.author.username}</span>
          {build.source && (
            <span className={styles.fork}>
              <GitFork aria-hidden /> форк от {build.source.author.username}
            </span>
          )}
          <span className={styles.time}>{timeAgo(build.updatedAt)}</span>
        </p>
        <h3 id={`build-${build.id}-title`} className={styles.title}>
          <Link to={`/builds/${build.id}`} className={styles.link}>
            {rev.title}
          </Link>
        </h3>
        {rev.description && <p className={styles.description}>{rev.description}</p>}
        <TagList>
          {showGame && refs.gameTitle && <Tag>{refs.gameTitle}</Tag>}
          {refs.className && <Tag>{refs.className}</Tag>}
          {refs.patchLabel && <Tag>{refs.patchLabel}</Tag>}
          {refs.purposeName && <Tag tone="accent">{refs.purposeName}</Tag>}
        </TagList>
        <div className={styles.stats}>
          {onToggleFavorite ? (
            <button
              type="button"
              className={`${styles.stat} ${build.isFavorite ? styles.starred : ''}`}
              onClick={() => onToggleFavorite(build)}
              aria-pressed={build.isFavorite}
              disabled={favoritePending}
              aria-label={`${build.isFavorite ? 'Убрать из избранного' : 'В избранное'}: ${rev.title}`}
            >
              <Star weight={build.isFavorite ? 'fill' : 'regular'} aria-hidden /> {build.favoriteCount}
            </button>
          ) : (
            <span className={styles.stat} aria-label={`В избранном у ${build.favoriteCount}`}>
              <Star aria-hidden /> {build.favoriteCount}
            </span>
          )}
          <span className={styles.stat} aria-label={`Форков: ${build.forkCount}`}>
            <GitFork aria-hidden /> {build.forkCount}
          </span>
        </div>
      </div>
    </Card>
  );
}

/** Скелетон карточки той же формы, что и BuildCard. */
export function BuildCardSkeleton() {
  return (
    <Card compact className={styles.card} aria-hidden>
      <Skeleton width={88} height={88} radius="var(--radius-lg)" />
      <div className={styles.body}>
        <Skeleton width="40%" height={14} />
        <Skeleton width="70%" height={20} />
        <Skeleton width="95%" height={14} />
        <Skeleton width="55%" height={14} />
        <div className={styles.stats}>
          <Skeleton width={48} height={20} />
          <Skeleton width={48} height={20} />
        </div>
      </div>
    </Card>
  );
}
