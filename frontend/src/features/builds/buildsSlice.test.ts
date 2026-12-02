import { describe, expect, it } from 'vitest';
import { setupStore } from '../../app/store';
import type { BuildInput, BuildSummary } from '../../entities/types';
import { login } from '../auth/authSlice';
import {
  buildsReducer,
  createBuild,
  deleteBuild,
  fetchBuild,
  fetchBuilds,
  forkBuild,
  initialBuildsState,
  makeSelectBuildList,
  queryKey,
  toggleFavorite,
} from './buildsSlice';

const summary = (id: string, patch: Partial<BuildSummary> = {}): BuildSummary =>
  ({
    id,
    gameId: 'g-d4',
    author: { id: 'u1', username: 'a', avatarUrl: null },
    revision: { id: `${id}-r1`, title: id } as BuildSummary['revision'],
    source: null,
    favoriteCount: 2,
    forkCount: 0,
    isFavorite: false,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...patch,
  }) as BuildSummary;

describe('queryKey', () => {
  it('не зависит от порядка полей и пустых значений', () => {
    expect(queryKey({ sort: 'new', gameId: 'g' })).toBe(
      queryKey({ gameId: 'g', q: '', sort: 'new', originalsOnly: false }),
    );
    expect(queryKey({ gameId: 'g' })).not.toBe(queryKey({ gameId: 'h' }));
  });
});

describe('buildsSlice: списки', () => {
  const query = { gameId: 'g-d4' };

  it('хранит отдельный статус для каждого запроса', () => {
    let state = buildsReducer(initialBuildsState, fetchBuilds.pending('r', query));
    expect(state.lists[queryKey(query)].status).toBe('loading');
    expect(state.lists[queryKey({})]).toBeUndefined();

    state = buildsReducer(state, fetchBuilds.fulfilled([summary('b1'), summary('b2')], 'r', query));
    expect(state.lists[queryKey(query)]).toEqual({ ids: ['b1', 'b2'], status: 'succeeded', error: null });
    expect(state.summaries.ids).toEqual(['b1', 'b2']);
  });

  it('ошибка сохраняет ранее загруженные карточки', () => {
    let state = buildsReducer(initialBuildsState, fetchBuilds.fulfilled([summary('b1')], 'r', query));
    state = buildsReducer(
      state,
      fetchBuilds.rejected(null, 'r', query, { status: 503, message: 'Недоступно' }),
    );
    expect(state.lists[queryKey(query)]).toMatchObject({
      ids: ['b1'],
      status: 'failed',
      error: { status: 503 },
    });
  });
});

describe('buildsSlice: избранное', () => {
  const loaded = buildsReducer(initialBuildsState, fetchBuilds.fulfilled([summary('b1')], 'r', {}));

  it('оптимистично отмечает билд до ответа API', () => {
    const state = buildsReducer(loaded, toggleFavorite.pending('r', { id: 'b1', value: true }));
    expect(state.summaries.entities.b1).toMatchObject({ isFavorite: true, favoriteCount: 3 });
  });

  it('откатывает отметку при ошибке', () => {
    let state = buildsReducer(loaded, toggleFavorite.pending('r', { id: 'b1', value: true }));
    state = buildsReducer(
      state,
      toggleFavorite.rejected(null, 'r', { id: 'b1', value: true }, { status: 503, message: '' }),
    );
    expect(state.summaries.entities.b1).toMatchObject({ isFavorite: false, favoriteCount: 2 });
  });
});

describe('buildsSlice: страница билда и удаление', () => {
  it('игнорирует ответ на устаревший запрос', () => {
    let state = buildsReducer(initialBuildsState, fetchBuild.pending('r1', 'b1'));
    state = buildsReducer(state, fetchBuild.pending('r2', 'b2'));
    state = buildsReducer(state, fetchBuild.fulfilled({ ...summary('b1') } as never, 'r1', 'b1'));
    expect(state.detail).toMatchObject({ id: 'b2', status: 'loading', data: null });
  });

  it('удаление убирает карточку и сбрасывает списки для перезагрузки', () => {
    let state = buildsReducer(
      initialBuildsState,
      fetchBuilds.fulfilled([summary('b1'), summary('b2')], 'r', {}),
    );
    state = buildsReducer(state, deleteBuild.fulfilled('b1', 'r', 'b1'));
    expect(state.summaries.entities.b1).toBeUndefined();
    expect(state.summaries.entities.b2).toBeDefined();
    expect(state.lists).toEqual({});
    expect(state.mutation.status).toBe('succeeded');
  });
});

describe('buildsSlice: thunks с моковым API', () => {
  const input: BuildInput = {
    gameId: 'g-d4',
    characterClassId: 'g-d4-c0',
    purposeId: 'g-d4-u1',
    patchId: 'g-d4-p2',
    title: 'Ледяной чародей',
    description: 'Контроль и заморозка.',
    equipment: [],
    skills: ['Ледяная стрела'],
    attributes: [],
    progression: '',
    playstyle: '',
    changeNote: 'Первая версия',
  };

  it('без входа создание отклоняется с кодом 401', async () => {
    const store = setupStore();
    const result = await store.dispatch(createBuild(input));
    expect(result.payload).toMatchObject({ status: 401 });
    expect(store.getState().builds.mutation.status).toBe('failed');
  });

  it('ошибки валидации приходят по полям', async () => {
    const store = setupStore();
    await store.dispatch(login({ username: 'player', password: 'buildhub123' }));
    await store.dispatch(createBuild({ ...input, title: '', skills: [] }));
    const { error } = store.getState().builds.mutation;
    expect(error?.status).toBe(400);
    expect(error?.fieldErrors).toHaveProperty('title');
    expect(error?.fieldErrors).toHaveProperty('skills');
  });

  it('форк появляется в треде и в списке форков источника', async () => {
    const store = setupStore();
    await store.dispatch(login({ username: 'player', password: 'buildhub123' }));
    const result = await store.dispatch(
      forkBuild({
        sourceId: 'b-wow-mage',
        input: {
          ...input,
          gameId: 'g-wow',
          characterClassId: 'g-wow-c1',
          purposeId: 'g-wow-u1',
          patchId: 'g-wow-p1',
        },
      }),
    );
    expect(forkBuild.fulfilled.match(result)).toBe(true);
    const detail = store.getState().builds.detail.data!;
    expect(detail.author.username).toBe('player');
    expect(detail.source?.author.username).toBe('Mira');
    expect(detail.thread.children.map((c) => c.id)).toContain(detail.id);

    await store.dispatch(fetchBuilds({ gameId: 'g-wow' }));
    const list = makeSelectBuildList()(store.getState(), { gameId: 'g-wow' });
    expect(list.items.find((b) => b.id === 'b-wow-mage')?.forkCount).toBe(1);
  });
});
