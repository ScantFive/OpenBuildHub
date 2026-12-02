import { GitFork } from '@phosphor-icons/react';
import { useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { BuildForm, type BuildFormMode, emptyBuildInput } from '../components/build/BuildForm';
import { PageHeader } from '../components/layout/PageHeader';
import { Avatar, Button, EmptyState, ErrorState, Skeleton } from '../components/ui';
import type { BuildDetail, BuildInput } from '../entities/types';
import { selectCurrentUser } from '../features/auth/authSlice';
import {
  createBuild,
  fetchBuild,
  forkBuild,
  resetMutation,
  selectBuildDetail,
  selectMutation,
  updateBuild,
} from '../features/builds/buildsSlice';
import { invalidateGames } from '../features/games/gamesSlice';
import { useGames } from '../features/games/hooks';
import { notify } from '../features/notifications/notificationsSlice';
import shared from './shared.module.css';

const TITLES: Record<BuildFormMode, string> = {
  create: 'Новый билд',
  edit: 'Новая версия билда',
  fork: 'Форк билда',
};

function inputFromDetail(build: BuildDetail, mode: BuildFormMode): BuildInput {
  const { revision: r } = build;
  return {
    gameId: build.gameId,
    title: mode === 'fork' ? `${r.title} (моя версия)`.slice(0, 80) : r.title,
    description: r.description,
    characterClassId: r.characterClassId,
    purposeId: r.purposeId,
    patchId: r.patchId,
    equipment: r.equipment.length ? r.equipment : [{ slot: '', item: '' }],
    skills: r.skills.length ? r.skills : [''],
    attributes: r.attributes.length ? r.attributes : [{ name: '', value: '' }],
    progression: r.progression,
    playstyle: r.playstyle,
    changeNote: mode === 'fork' ? `Форк билда автора ${build.author.username}` : '',
  };
}

/** Создание, новая версия и форк билда: одна форма, три режима. */
export function BuildEditorPage({ mode }: { mode: BuildFormMode }) {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectCurrentUser);
  const games = useGames();
  const detail = useAppSelector(selectBuildDetail);
  const mutation = useAppSelector(selectMutation);

  const needsSource = mode !== 'create';
  const source = needsSource && detail.id === id ? detail.data : null;

  useEffect(() => {
    dispatch(resetMutation());
  }, [dispatch, mode, id]);

  useEffect(() => {
    if (needsSource && (detail.id !== id || detail.status === 'idle')) dispatch(fetchBuild(id));
  }, [dispatch, needsSource, id, detail.id, detail.status]);

  const initial = useMemo(() => {
    if (source) return inputFromDetail(source, mode);
    const preselected = games.games.find((g) => g.slug === params.get('game')) ?? games.games[0];
    return emptyBuildInput(preselected);
  }, [source, mode, games.games, params]);

  // ---- состояния загрузки и ошибок ----
  if (games.status === 'failed')
    return <ErrorState message={games.error?.message ?? ''} onRetry={games.retry} />;
  if (needsSource && detail.id === id && detail.status === 'failed') {
    return (
      <ErrorState
        title={detail.error?.status === 404 ? 'Билд не найден' : 'Не удалось загрузить билд'}
        message={detail.error?.message ?? ''}
        onRetry={detail.error?.status === 404 ? undefined : () => dispatch(fetchBuild(id))}
        action={<Button to="/">В каталог</Button>}
      />
    );
  }
  if (games.status !== 'succeeded' || (needsSource && !source)) {
    return (
      <div aria-busy="true" aria-label="Загрузка формы">
        <Skeleton width={320} height={36} />
        <Skeleton height={320} radius="var(--radius-2xl)" style={{ marginTop: 24 }} />
      </div>
    );
  }
  if (mode === 'edit' && source && source.author.id !== user?.id) {
    return (
      <EmptyState
        icon={<GitFork />}
        title="Это чужой билд"
        description="Изменять билд может только его автор. Сделайте форк: оригинал останется без изменений, а автор будет указан в вашей версии."
        action={
          <Button to={`/builds/${source.id}/fork`} variant="primary" icon={<GitFork />}>
            Сделать форк
          </Button>
        }
      />
    );
  }

  const handleSubmit = async (input: BuildInput) => {
    const result =
      mode === 'create'
        ? await dispatch(createBuild(input))
        : mode === 'edit'
          ? await dispatch(updateBuild({ id, input }))
          : await dispatch(forkBuild({ sourceId: id, input }));
    if (result.meta.requestStatus === 'fulfilled') {
      const saved = result.payload as BuildDetail;
      if (mode !== 'edit') dispatch(invalidateGames());
      dispatch(
        notify(
          'success',
          mode === 'create'
            ? `Билд «${saved.revision.title}» опубликован.`
            : mode === 'edit'
              ? `Сохранена версия ${saved.revision.version}.`
              : `Форк «${saved.revision.title}» опубликован в треде.`,
        ),
      );
      navigate(`/builds/${saved.id}`);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const error = mutation.status === 'failed' ? mutation.error : null;

  return (
    <div className={shared.section}>
      <PageHeader
        before={
          source && (
            <nav aria-label="Навигационная цепочка" className={shared.breadcrumbs}>
              <Link to={`/builds/${source.id}`}>← {source.revision.title}</Link>
            </nav>
          )
        }
        title={TITLES[mode]}
        description={
          mode === 'fork' && source ? (
            <>
              Вы создаёте свою версию билда «{source.revision.title}» от{' '}
              <Avatar user={source.author} size={20} /> <b>{source.author.username}</b>. Оригинал не
              изменится, автор будет указан в вашем форке, а форк появится в том же треде.
            </>
          ) : mode === 'edit' ? (
            'Сохранение создаст новую версию. Предыдущие останутся в истории.'
          ) : (
            'Заполните основное и навыки, остальное можно дописать позже в новой версии.'
          )
        }
      />
      <BuildForm
        key={`${mode}:${id}:${source?.revision.id ?? ''}`}
        mode={mode}
        games={games.games}
        initial={initial}
        submitting={mutation.status === 'loading'}
        serverError={
          error && !error.fieldErrors
            ? error.message
            : error?.fieldErrors
              ? 'Сервер отклонил форму: проверьте отмеченные поля.'
              : undefined
        }
        serverFieldErrors={error?.fieldErrors}
        onSubmit={handleSubmit}
        onCancel={() => navigate(source ? `/builds/${source.id}` : '/')}
      />
    </div>
  );
}
