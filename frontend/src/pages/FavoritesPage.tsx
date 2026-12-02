import { Plus, Star } from '@phosphor-icons/react';
import { useAppSelector } from '../app/hooks';
import { BuildGrid } from '../components/build/BuildGrid';
import { PageHeader } from '../components/layout/PageHeader';
import { Button, EmptyState } from '../components/ui';
import { selectCurrentUser } from '../features/auth/authSlice';
import { useBuildList, useFavoriteToggle } from '../features/builds/hooks';
import { useGames } from '../features/games/hooks';
import styles from './shared.module.css';

/** Избранное и собственные билды пользователя. Доступно после входа. */
export function FavoritesPage() {
  const user = useAppSelector(selectCurrentUser);
  const games = useGames();
  const favorites = useBuildList({ favoritesOf: user?.id, sort: 'new' }, { enabled: Boolean(user) });
  const mine = useBuildList({ authorId: user?.id, sort: 'new' }, { enabled: Boolean(user) });
  const onToggleFavorite = useFavoriteToggle();

  return (
    <>
      <PageHeader
        title="Избранное"
        description="Билды, которые вы отметили, и ваши собственные сборки и форки."
      />

      <section className={styles.section} aria-labelledby="fav-title">
        <h2 id="fav-title" className={styles.sectionTitle}>
          Отмеченные билды
        </h2>
        <BuildGrid
          label="Отмеченные билды"
          items={favorites.items}
          status={favorites.status}
          errorMessage={favorites.error?.message}
          onRetry={favorites.reload}
          games={games.entities}
          onToggleFavorite={onToggleFavorite}
          skeletonCount={2}
          empty={
            <EmptyState
              icon={<Star />}
              title="Вы ещё ничего не отметили"
              description="Нажмите на звезду у билда, чтобы сохранить его здесь и следить за новыми версиями."
              action={<Button to="/">Открыть каталог</Button>}
            />
          }
        />
      </section>

      <section className={styles.section} aria-labelledby="mine-title">
        <h2 id="mine-title" className={styles.sectionTitle}>
          Мои билды и форки
        </h2>
        <BuildGrid
          label="Мои билды"
          items={mine.items}
          status={mine.status}
          errorMessage={mine.error?.message}
          onRetry={mine.reload}
          games={games.entities}
          onToggleFavorite={onToggleFavorite}
          skeletonCount={2}
          empty={
            <EmptyState
              icon={<Plus />}
              title="У вас пока нет билдов"
              description="Опубликуйте свою сборку или сделайте форк понравившейся."
              action={
                <Button to="/builds/new" variant="primary" icon={<Plus />}>
                  Создать билд
                </Button>
              }
            />
          }
        />
      </section>
    </>
  );
}
