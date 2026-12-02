import { createEntityAdapter, createSelector, createSlice, isAnyOf } from '@reduxjs/toolkit';
import { api, toSerializedError, type SerializedApiError } from '../../api';
import { type AsyncStatus, createAppAsyncThunk } from '../../app/createAppAsyncThunk';
import type { RootState } from '../../app/store';
import type { BuildDetail, BuildInput, BuildQuery, BuildSummary } from '../../entities/types';
import { login, logout, register } from '../auth/authSlice';

/** Ключ списка: один и тот же запрос с разных страниц делит кэш. */
export function queryKey(query: BuildQuery): string {
  const entries = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== '' && v !== false)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
}

export interface ListState {
  ids: string[];
  status: AsyncStatus;
  error: SerializedApiError | null;
}

export interface BuildsState {
  /** Карточки билдов, общие для всех списков. */
  summaries: ReturnType<typeof summariesAdapter.getInitialState>;
  lists: Record<string, ListState>;
  detail: {
    id: string | null;
    data: BuildDetail | null;
    status: AsyncStatus;
    error: SerializedApiError | null;
  };
  /** Создание, правка, форк и удаление. */
  mutation: { status: AsyncStatus; error: SerializedApiError | null };
}

const summariesAdapter = createEntityAdapter<BuildSummary>();

export const initialBuildsState: BuildsState = {
  summaries: summariesAdapter.getInitialState(),
  lists: {},
  detail: { id: null, data: null, status: 'idle', error: null },
  mutation: { status: 'idle', error: null },
};

const fail = (e: unknown) => toSerializedError(e);

function requireToken(state: RootState): string {
  const { token } = state.auth;
  if (!token)
    throw Object.assign(new Error('unauthorized'), {
      serialized: { status: 401, message: 'Войдите, чтобы продолжить.' },
    });
  return token;
}

/** Ошибку «нет токена» отдаём как 401, остальные сериализуем как обычно. */
function rejectReason(e: unknown): SerializedApiError {
  const withSerialized = e as { serialized?: SerializedApiError };
  return withSerialized.serialized ?? fail(e);
}

// ---------- Thunks ----------

export const fetchBuilds = createAppAsyncThunk<BuildSummary[], BuildQuery>(
  'builds/fetchList',
  async (query, { getState, rejectWithValue }) => {
    try {
      return await api.listBuilds(query, getState().auth.token);
    } catch (e) {
      return rejectWithValue(rejectReason(e));
    }
  },
);

export const fetchBuild = createAppAsyncThunk<BuildDetail, string>(
  'builds/fetchOne',
  async (id, { getState, rejectWithValue }) => {
    try {
      return await api.getBuild(id, getState().auth.token);
    } catch (e) {
      return rejectWithValue(rejectReason(e));
    }
  },
);

export const createBuild = createAppAsyncThunk<BuildDetail, BuildInput>(
  'builds/create',
  async (input, { getState, rejectWithValue }) => {
    try {
      return await api.createBuild(input, requireToken(getState()));
    } catch (e) {
      return rejectWithValue(rejectReason(e));
    }
  },
);

export const updateBuild = createAppAsyncThunk<BuildDetail, { id: string; input: BuildInput }>(
  'builds/update',
  async ({ id, input }, { getState, rejectWithValue }) => {
    try {
      return await api.updateBuild(id, input, requireToken(getState()));
    } catch (e) {
      return rejectWithValue(rejectReason(e));
    }
  },
);

export const forkBuild = createAppAsyncThunk<BuildDetail, { sourceId: string; input: BuildInput }>(
  'builds/fork',
  async ({ sourceId, input }, { getState, rejectWithValue }) => {
    try {
      return await api.forkBuild(sourceId, input, requireToken(getState()));
    } catch (e) {
      return rejectWithValue(rejectReason(e));
    }
  },
);

export const deleteBuild = createAppAsyncThunk<string, string>(
  'builds/delete',
  async (id, { getState, rejectWithValue }) => {
    try {
      await api.deleteBuild(id, requireToken(getState()));
      return id;
    } catch (e) {
      return rejectWithValue(rejectReason(e));
    }
  },
);

export const toggleFavorite = createAppAsyncThunk<
  { id: string; favoriteCount: number; isFavorite: boolean },
  { id: string; value: boolean }
>('builds/toggleFavorite', async ({ id, value }, { getState, rejectWithValue }) => {
  try {
    const res = await api.setFavorite(id, value, requireToken(getState()));
    return { id, ...res };
  } catch (e) {
    return rejectWithValue(rejectReason(e));
  }
});

// ---------- Slice ----------

function applyFavorite(state: BuildsState, id: string, isFavorite: boolean, favoriteCount: number) {
  const summary = state.summaries.entities[id];
  if (summary) {
    summary.isFavorite = isFavorite;
    summary.favoriteCount = favoriteCount;
  }
  if (state.detail.data?.id === id) {
    state.detail.data.isFavorite = isFavorite;
    state.detail.data.favoriteCount = favoriteCount;
  }
}

function currentFavorite(state: BuildsState, id: string) {
  const s = state.detail.data?.id === id ? state.detail.data : state.summaries.entities[id];
  return s ? { isFavorite: s.isFavorite, favoriteCount: s.favoriteCount } : null;
}

const buildsSlice = createSlice({
  name: 'builds',
  initialState: initialBuildsState,
  reducers: {
    resetMutation(state) {
      state.mutation = { status: 'idle', error: null };
    },
  },
  extraReducers: (builder) => {
    builder
      // списки
      .addCase(fetchBuilds.pending, (state, action) => {
        const key = queryKey(action.meta.arg);
        const prev = state.lists[key];
        state.lists[key] = { ids: prev?.ids ?? [], status: 'loading', error: null };
      })
      .addCase(fetchBuilds.fulfilled, (state, action) => {
        summariesAdapter.upsertMany(state.summaries, action.payload);
        state.lists[queryKey(action.meta.arg)] = {
          ids: action.payload.map((b) => b.id),
          status: 'succeeded',
          error: null,
        };
      })
      .addCase(fetchBuilds.rejected, (state, action) => {
        const key = queryKey(action.meta.arg);
        state.lists[key] = {
          ids: state.lists[key]?.ids ?? [],
          status: 'failed',
          error: action.payload ?? { status: 0, message: 'Не удалось загрузить билды.' },
        };
      })
      // страница билда
      .addCase(fetchBuild.pending, (state, action) => {
        const sameBuild = state.detail.id === action.meta.arg;
        state.detail = {
          id: action.meta.arg,
          data: sameBuild ? state.detail.data : null,
          status: 'loading',
          error: null,
        };
      })
      .addCase(fetchBuild.fulfilled, (state, action) => {
        if (state.detail.id !== action.meta.arg) return; // ответ на устаревший запрос
        state.detail.data = action.payload;
        state.detail.status = 'succeeded';
      })
      .addCase(fetchBuild.rejected, (state, action) => {
        if (state.detail.id !== action.meta.arg) return;
        state.detail.status = 'failed';
        state.detail.error = action.payload ?? { status: 0, message: 'Не удалось загрузить билд.' };
      })
      // избранное: оптимистичное обновление с откатом
      .addCase(toggleFavorite.pending, (state, action) => {
        const { id, value } = action.meta.arg;
        const cur = currentFavorite(state, id);
        if (cur && cur.isFavorite !== value)
          applyFavorite(state, id, value, cur.favoriteCount + (value ? 1 : -1));
      })
      .addCase(toggleFavorite.fulfilled, (state, action) => {
        applyFavorite(state, action.payload.id, action.payload.isFavorite, action.payload.favoriteCount);
      })
      .addCase(toggleFavorite.rejected, (state, action) => {
        const { id, value } = action.meta.arg;
        const cur = currentFavorite(state, id);
        if (cur && cur.isFavorite === value)
          applyFavorite(state, id, !value, cur.favoriteCount + (value ? -1 : 1));
      })
      // удаление
      .addCase(deleteBuild.fulfilled, (state, action) => {
        summariesAdapter.removeOne(state.summaries, action.payload);
        for (const list of Object.values(state.lists))
          list.ids = list.ids.filter((id) => id !== action.payload);
        // id оставляем без данных: страница не перезапросит удалённый билд, пока идёт переход
        if (state.detail.id === action.payload) {
          state.detail = { id: action.payload, data: null, status: 'succeeded', error: null };
        }
      })
      // при выходе флаги «в избранном» больше не относятся к пользователю
      .addCase(logout, (state) => {
        state.lists = {};
        state.summaries = summariesAdapter.getInitialState();
        if (state.detail.data) state.detail.data.isFavorite = false;
      });
    // общий статус мутаций: создание, правка, форк, удаление
    builder
      .addMatcher(
        isAnyOf(createBuild.pending, updateBuild.pending, forkBuild.pending, deleteBuild.pending),
        (state) => {
          state.mutation = { status: 'loading', error: null };
        },
      )
      .addMatcher(
        isAnyOf(createBuild.fulfilled, updateBuild.fulfilled, forkBuild.fulfilled, deleteBuild.fulfilled),
        (state) => {
          state.mutation = { status: 'succeeded', error: null };
          // после изменения данных списки могут быть неактуальны
          state.lists = {};
        },
      )
      .addMatcher(
        isAnyOf(createBuild.rejected, updateBuild.rejected, forkBuild.rejected, deleteBuild.rejected),
        (state, action) => {
          state.mutation = {
            status: 'failed',
            error: action.payload ?? { status: 0, message: 'Не удалось сохранить изменения.' },
          };
        },
      )
      // сохранённый билд сразу становится открытой страницей
      .addMatcher(
        isAnyOf(createBuild.fulfilled, updateBuild.fulfilled, forkBuild.fulfilled),
        (state, action) => {
          state.detail = { id: action.payload.id, data: action.payload, status: 'succeeded', error: null };
        },
      )
      // после входа списки перезапрашиваются с флагами избранного нового пользователя
      .addMatcher(isAnyOf(login.fulfilled, register.fulfilled), (state) => {
        state.lists = {};
        if (state.detail.status === 'succeeded') state.detail.status = 'idle';
      });
  },
});

export const { resetMutation } = buildsSlice.actions;
export const buildsReducer = buildsSlice.reducer;

// ---------- Селекторы ----------

const selectBuildsState = (state: RootState) => state.builds;
export const selectSummaryEntities = (state: RootState) => state.builds.summaries.entities;

const EMPTY_LIST: ListState = { ids: [], status: 'idle', error: null };

export const selectListState = (state: RootState, query: BuildQuery): ListState =>
  state.builds.lists[queryKey(query)] ?? EMPTY_LIST;

/** Карточки списка в порядке ответа API. */
export const makeSelectBuildList = () =>
  createSelector([selectListState, selectSummaryEntities], (list, entities) => ({
    ...list,
    items: list.ids.map((id) => entities[id]).filter((b): b is BuildSummary => Boolean(b)),
  }));

export const selectBuildDetail = createSelector([selectBuildsState], (s) => s.detail);
export const selectMutation = (state: RootState) => state.builds.mutation;

/** Может ли текущий пользователь редактировать и удалять билд. */
export const selectCanEdit = (state: RootState, build: BuildSummary | null | undefined) =>
  Boolean(build && state.auth.user && build.author.id === state.auth.user.id);
