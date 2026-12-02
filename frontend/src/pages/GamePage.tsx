import { Funnel, Plus } from '@phosphor-icons/react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { BuildGrid } from '../components/build/BuildGrid';
import { GameCover } from '../components/build/visuals';
import { PageHeader } from '../components/layout/PageHeader';
import { Button, EmptyState, ErrorState, Select, Skeleton } from '../components/ui';
import type { BuildSort } from '../entities/types';
import { useBuildList, useFavoriteToggle } from '../features/builds/hooks';
import { selectGameBySlug } from '../features/games/gamesSlice';
import { useGames } from '../features/games/hooks';
import { buildsLabel } from '../lib/format';
import { SORT_OPTIONS } from './CatalogPage';
import { NotFoundPage } from './NotFoundPage';
import styles from './shared.module.css';
import page from './GamePage.module.css';

export function GamePage() {
  const { slug } = useParams();
  const games = useGames();
  const game = useAppSelector((state) => selectGameBySlug(state, slug));
  const [params, setParams] = useSearchParams();

  const classId = params.get('class') ?? '';
  const purposeId = params.get('purpose') ?? '';
  const patchId = params.get('patch') ?? '';
  const originalsOnly = params.get('originals') === '1';
  const sort = (params.get('sort') as BuildSort | null) ?? 'popular';

  const list = useBuildList(
    {
      gameId: game?.id,
      classId: classId || undefined,
      purposeId: purposeId || undefined,
      patchId: patchId || undefined,
      originalsOnly: originalsOnly || undefined,
      sort,
    },
    { enabled: Boolean(game) },
  );
  const onToggleFavorite = useFavoriteToggle();

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  if (!game) {
    if (games.status === 'failed')
      return <ErrorState message={games.error?.message ?? ''} onRetry={games.retry} />;
    if (games.status !== 'succeeded') {
      return (
        <div aria-busy="true" aria-label="Загрузка игры">
          <Skeleton width={280} height={40} />
        </div>
      );
    }
    return <NotFoundPage what="Игра" />;
  }

  const filtered = Boolean(classId || purposeId || patchId || originalsOnly);
  const opts = <T extends { id: string }>(list: T[], label: (x: T) => string) =>
    list.map((x) => ({ value: x.id, label: label(x) }));

  return (
    <>
      <PageHeader
        before={
          <nav aria-label="Навигационная цепочка" className={styles.breadcrumbs}>
            <Link to="/">Каталог</Link>
            <span aria-hidden>/</span>
            <span aria-current="page">{game.title}</span>
          </nav>
        }
        title={
          <span className={page.title}>
            <GameCover game={game} className={page.cover} />
            {game.title}
          </span>
        }
        description={buildsLabel(game.buildCount)}
        actions={
          <Button to={`/builds/new?game=${game.slug}`} variant="primary" icon={<Plus />}>
            Создать билд
          </Button>
        }
      />

      <section aria-labelledby="game-builds">
        <h2 id="game-builds" className="visually-hidden">
          Билды {game.title}
        </h2>
        <div className={styles.toolbar}>
          <Select
            className={styles.narrow}
            label="Класс"
            value={classId}
            placeholder="Все классы"
            options={opts(game.classes, (c) => c.name)}
            onChange={(e) => update('class', e.target.value)}
          />
          <Select
            className={styles.narrow}
            label="Назначение"
            value={purposeId}
            placeholder="Любое"
            options={opts(game.purposes, (p) => p.name)}
            onChange={(e) => update('purpose', e.target.value)}
          />
          <Select
            className={styles.narrow}
            label="Патч"
            value={patchId}
            placeholder="Любой"
            options={opts(game.patches, (p) => p.label)}
            onChange={(e) => update('patch', e.target.value)}
          />
          <Select
            className={styles.narrow}
            label="Сортировка"
            value={sort}
            options={SORT_OPTIONS}
            onChange={(e) => update('sort', e.target.value === 'popular' ? '' : e.target.value)}
          />
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={originalsOnly}
              onChange={(e) => update('originals', e.target.checked ? '1' : '')}
            />
            Только оригиналы
          </label>
        </div>

        <BuildGrid
          label={`Билды ${game.title}`}
          items={list.items}
          status={list.status}
          errorMessage={list.error?.message}
          onRetry={list.reload}
          games={games.entities}
          showGame={false}
          onToggleFavorite={onToggleFavorite}
          empty={
            filtered ? (
              <EmptyState
                icon={<Funnel />}
                title="По этим фильтрам билдов нет"
                description="Ослабьте фильтры или опубликуйте свою сборку для этой комбинации."
                action={<Button onClick={() => setParams({}, { replace: true })}>Сбросить фильтры</Button>}
              />
            ) : (
              <EmptyState
                icon={<Plus />}
                title={`Для ${game.title} пока нет билдов`}
                description="Станьте первым автором: остальные смогут форкнуть вашу сборку."
                action={
                  <Button to={`/builds/new?game=${game.slug}`} variant="primary">
                    Создать первый билд
                  </Button>
                }
              />
            )
          }
        />
      </section>
    </>
  );
}
