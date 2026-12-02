import { MagnifyingGlass, Plus, Sword } from '@phosphor-icons/react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BuildGrid } from '../components/build/BuildGrid';
import { FilterChips } from '../components/build/FilterChips';
import { GameGrid } from '../components/build/GameGrid';
import { PageHeader } from '../components/layout/PageHeader';
import { Button, EmptyState, Input, Select } from '../components/ui';
import type { BuildSort } from '../entities/types';
import { useBuildList, useFavoriteToggle } from '../features/builds/hooks';
import { useGames } from '../features/games/hooks';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import styles from './shared.module.css';

export const SORT_OPTIONS: { value: BuildSort; label: string }[] = [
  { value: 'popular', label: 'По популярности' },
  { value: 'new', label: 'Сначала новые' },
  { value: 'forks', label: 'По числу форков' },
];

const PURPOSES = [
  { value: '', label: 'Все' },
  { value: 'PvE', label: 'PvE' },
  { value: 'PvP', label: 'PvP' },
  { value: 'Прокачка', label: 'Прокачка' },
];

export function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const purposeName = params.get('purpose') ?? '';
  const sort = (params.get('sort') as BuildSort | null) ?? 'popular';
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebouncedValue(search.trim(), 300);

  const games = useGames();
  const list = useBuildList({ purposeName: purposeName || undefined, sort, q: q || undefined });
  const onToggleFavorite = useFavoriteToggle();

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader
        hero
        title="Билды, которые растут вместе с игроками"
        description="Публикуйте сборки персонажей, делайте форки чужих решений с сохранением авторства и следите за версиями под каждый патч."
      />

      <section className={styles.section} aria-labelledby="games-title">
        <h2 id="games-title" className={styles.sectionTitle}>
          Игры
        </h2>
        <GameGrid
          games={games.games}
          status={games.status}
          errorMessage={games.error?.message}
          onRetry={games.retry}
        />
      </section>

      <section className={styles.section} aria-labelledby="builds-title">
        <h2 id="builds-title" className={styles.sectionTitle}>
          Популярные билды
        </h2>
        <div className={styles.toolbar}>
          <Input
            className={styles.grow}
            label="Поиск по билдам"
            type="search"
            placeholder="Название, навык, класс или автор"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              update('q', e.target.value.trim());
            }}
          />
          <Select
            className={styles.narrow}
            label="Сортировка"
            value={sort}
            options={SORT_OPTIONS}
            onChange={(e) => update('sort', e.target.value === 'popular' ? '' : e.target.value)}
          />
        </div>
        <div className={styles.toolbar}>
          <FilterChips
            label="Назначение"
            options={PURPOSES}
            value={purposeName}
            onChange={(v) => update('purpose', v)}
          />
        </div>
        <BuildGrid
          label="Билды"
          items={list.items}
          status={list.status}
          errorMessage={list.error?.message}
          onRetry={list.reload}
          games={games.entities}
          onToggleFavorite={onToggleFavorite}
          empty={
            q || purposeName ? (
              <EmptyState
                icon={<MagnifyingGlass />}
                title="Ничего не нашлось"
                description="Попробуйте другой запрос или сбросьте фильтр назначения."
                action={
                  <Button
                    onClick={() => {
                      setSearch('');
                      setParams({}, { replace: true });
                    }}
                  >
                    Сбросить фильтры
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Sword />}
                title="Пока здесь пусто"
                description="Опубликуйте первый билд, и он появится в каталоге."
                action={
                  <Button to="/builds/new" variant="primary" icon={<Plus />}>
                    Создать билд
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
