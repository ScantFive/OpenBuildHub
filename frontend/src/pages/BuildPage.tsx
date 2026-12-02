import { ClockCounterClockwise, GitFork, PencilSimple, Star, Trash } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { RevisionView } from '../components/build/RevisionView';
import { ThreadTree } from '../components/build/ThreadTree';
import { BuildThumb } from '../components/build/visuals';
import {
  Avatar,
  Button,
  Card,
  CardTitle,
  ErrorState,
  InlineError,
  Skeleton,
  Tag,
  TagList,
} from '../components/ui';
import {
  deleteBuild,
  fetchBuild,
  resetMutation,
  selectBuildDetail,
  selectCanEdit,
  selectMutation,
} from '../features/builds/buildsSlice';
import { useFavoriteToggle } from '../features/builds/hooks';
import { invalidateGames, resolveRefNames, selectGameEntities } from '../features/games/gamesSlice';
import { useGames } from '../features/games/hooks';
import { notify } from '../features/notifications/notificationsSlice';
import { changedFields, FIELD_LABELS } from '../lib/buildDiff';
import { timeAgo } from '../lib/format';
import styles from './BuildPage.module.css';
import shared from './shared.module.css';

export function BuildPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  useGames();
  const games = useAppSelector(selectGameEntities);
  const detail = useAppSelector(selectBuildDetail);
  const mutation = useAppSelector(selectMutation);
  const onToggleFavorite = useFavoriteToggle();
  // подтверждение удаления привязано к билду и сбрасывается при переходе на другой
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const confirmDelete = confirmDeleteId === id;

  const build = detail.id === id ? detail.data : null;
  const canEdit = useAppSelector((state) => selectCanEdit(state, build));

  // ошибка прошлой мутации (например, с формы) к этой странице не относится
  useEffect(() => {
    dispatch(resetMutation());
  }, [dispatch, id]);

  useEffect(() => {
    if (detail.id !== id || detail.status === 'idle') dispatch(fetchBuild(id));
  }, [dispatch, id, detail.id, detail.status]);

  if (!build) {
    if (detail.id === id && detail.status === 'failed') {
      const notFound = detail.error?.status === 404;
      return (
        <ErrorState
          title={notFound ? 'Билд не найден' : 'Не удалось загрузить билд'}
          message={detail.error?.message ?? ''}
          onRetry={notFound ? undefined : () => dispatch(fetchBuild(id))}
          action={<Button to="/">В каталог</Button>}
        />
      );
    }
    return <BuildPageSkeleton />;
  }

  const latest = build.revision;
  const requested = Number(params.get('v'));
  const rev = build.revisions.find((r) => r.version === requested) ?? latest;
  const isLatest = rev.id === latest.id;
  const game = games[build.gameId];
  const refs = resolveRefNames(game, rev);
  const source = build.ancestry[build.ancestry.length - 1];
  const root = build.ancestry[0];
  const diff = build.sourceRevision ? changedFields(build.sourceRevision, rev) : [];

  const handleDelete = async () => {
    const result = await dispatch(deleteBuild(build.id));
    if (deleteBuild.fulfilled.match(result)) {
      dispatch(invalidateGames());
      dispatch(notify('success', `Билд «${latest.title}» удалён.`));
      navigate(game ? `/games/${game.slug}` : '/');
    } else {
      setConfirmDeleteId(null);
    }
  };

  return (
    <article className={styles.page} aria-labelledby="build-title">
      <nav aria-label="Навигационная цепочка" className={shared.breadcrumbs}>
        <Link to="/">Каталог</Link>
        <span aria-hidden>/</span>
        {game && (
          <>
            <Link to={`/games/${game.slug}`}>{game.title}</Link>
            <span aria-hidden>/</span>
          </>
        )}
        <span aria-current="page">{latest.title}</span>
      </nav>

      {source && (
        <p className={styles.lineage}>
          <GitFork aria-hidden weight="bold" />
          <span>
            Форк билда <Link to={`/builds/${source.id}`}>«{source.title}»</Link> от{' '}
            <b>{source.author.username}</b>
            {root && root.id !== source.id && (
              <>
                {' '}
                · оригинал: <Link to={`/builds/${root.id}`}>«{root.title}»</Link> от{' '}
                <b>{root.author.username}</b>
              </>
            )}
          </span>
        </p>
      )}

      <header className={styles.header}>
        <BuildThumb seed={rev.characterClassId} label={refs.className || rev.title} size={112} />
        <div className={styles.headMain}>
          <h1 id="build-title" className={styles.title}>
            {rev.title}
          </h1>
          <p className={styles.meta}>
            <Avatar user={build.author} size={24} />
            <b>{build.author.username}</b>
            <span>
              · версия {rev.version} · {timeAgo(rev.createdAt)}
            </span>
          </p>
          {rev.description && <p className={styles.lead}>{rev.description}</p>}
          <TagList>
            {refs.gameTitle && <Tag>{refs.gameTitle}</Tag>}
            {refs.className && <Tag>{refs.className}</Tag>}
            {refs.patchLabel && <Tag>{refs.patchLabel}</Tag>}
            {refs.purposeName && <Tag tone="accent">{refs.purposeName}</Tag>}
          </TagList>
        </div>
        <div className={styles.actions}>
          <Button
            icon={<Star weight={build.isFavorite ? 'fill' : 'regular'} />}
            aria-pressed={build.isFavorite}
            className={build.isFavorite ? styles.starred : undefined}
            onClick={() => onToggleFavorite(build)}
          >
            {build.isFavorite ? 'В избранном' : 'В избранное'} · {build.favoriteCount}
          </Button>
          <Button to={`/builds/${build.id}/fork`} variant="primary" icon={<GitFork />}>
            Сделать форк · {build.forkCount}
          </Button>
          {canEdit && (
            <>
              <Button to={`/builds/${build.id}/edit`} icon={<PencilSimple />}>
                Новая версия
              </Button>
              <Button variant="danger" icon={<Trash />} onClick={() => setConfirmDeleteId(id)}>
                Удалить
              </Button>
            </>
          )}
        </div>
      </header>

      {confirmDelete && (
        <Card
          className={styles.confirm}
          role="alertdialog"
          aria-labelledby="confirm-title"
          aria-describedby="confirm-text"
        >
          <h2 id="confirm-title" className={styles.confirmTitle}>
            Удалить билд «{latest.title}»?
          </h2>
          <p id="confirm-text" className={styles.muted}>
            Удаление нельзя отменить. Все версии и отметки «в избранном» пропадут.
          </p>
          <div className={styles.confirmActions}>
            <Button variant="danger" loading={mutation.status === 'loading'} onClick={handleDelete}>
              Да, удалить
            </Button>
            <Button variant="ghost" onClick={() => setConfirmDeleteId(null)} autoFocus>
              Отмена
            </Button>
          </div>
        </Card>
      )}
      {!confirmDelete && mutation.status === 'failed' && mutation.error && (
        <InlineError>{mutation.error.message}</InlineError>
      )}

      {!isLatest && (
        <p className={styles.notice}>
          Вы смотрите версию {rev.version}.{' '}
          <button type="button" className={styles.linkButton} onClick={() => setParams({})}>
            Открыть актуальную версию {latest.version}
          </button>
        </p>
      )}

      <div className={styles.layout}>
        <div className={styles.content}>
          {build.sourceRevision && (
            <Card as="section" aria-labelledby="diff-title">
              <CardTitle>
                <span id="diff-title">Изменения относительно источника</span>
              </CardTitle>
              {diff.length ? (
                <TagList>
                  {diff.map((f) => (
                    <Tag key={f} tone="accent">
                      {FIELD_LABELS[f]}
                    </Tag>
                  ))}
                </TagList>
              ) : (
                <p className={styles.muted}>Содержимое совпадает с источником.</p>
              )}
            </Card>
          )}
          <RevisionView revision={rev} changed={new Set(diff)} />
        </div>

        <aside className={styles.side} aria-label="История и форки">
          <Card as="section" aria-labelledby="versions-title">
            <CardTitle>
              <span id="versions-title" className={styles.iconTitle}>
                <ClockCounterClockwise aria-hidden /> История версий
              </span>
            </CardTitle>
            <ol className={styles.versions}>
              {[...build.revisions].reverse().map((r) => (
                <li key={r.id}>
                  <Link
                    to={r.id === latest.id ? `/builds/${build.id}` : `/builds/${build.id}?v=${r.version}`}
                    className={`${styles.version} ${r.id === rev.id ? styles.versionActive : ''}`}
                    aria-current={r.id === rev.id ? 'true' : undefined}
                  >
                    <span className={styles.versionHead}>
                      <b>Версия {r.version}</b>
                      <span className={styles.muted}>{timeAgo(r.createdAt)}</span>
                    </span>
                    {r.changeNote && <span className={styles.versionNote}>{r.changeNote}</span>}
                  </Link>
                </li>
              ))}
            </ol>
          </Card>

          <Card as="section" aria-labelledby="thread-title">
            <CardTitle>
              <span id="thread-title" className={styles.iconTitle}>
                <GitFork aria-hidden /> Тред форков
              </span>
            </CardTitle>
            <p className={`${styles.muted} ${styles.threadHint}`}>
              Все версии этого билда от разных авторов. Оригинал и его автор всегда в корне.
            </p>
            <ThreadTree node={build.thread} currentId={build.id} />
            <Button to={`/builds/${build.id}/fork`} block icon={<GitFork />} className={styles.threadButton}>
              Сделать свой форк
            </Button>
          </Card>
        </aside>
      </div>
    </article>
  );
}

function BuildPageSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Загрузка билда">
      <Skeleton width={240} height={16} />
      <div className={styles.header}>
        <Skeleton width={112} height={112} radius="var(--radius-lg)" />
        <div className={styles.headMain}>
          <Skeleton width="50%" height={36} />
          <Skeleton width="30%" height={20} />
          <Skeleton width="80%" height={20} />
        </div>
      </div>
      <div className={styles.layout}>
        <div className={styles.content}>
          <Skeleton height={180} radius="var(--radius-2xl)" />
          <Skeleton height={140} radius="var(--radius-2xl)" />
        </div>
        <div className={styles.side}>
          <Skeleton height={220} radius="var(--radius-2xl)" />
        </div>
      </div>
    </div>
  );
}
