import { createEntityAdapter, createSelector, createSlice } from '@reduxjs/toolkit';
import { api, toSerializedError, type SerializedApiError } from '../../api';
import { type AsyncStatus, createAppAsyncThunk } from '../../app/createAppAsyncThunk';
import type { RootState } from '../../app/store';
import type { GameWithRefs } from '../../entities/types';

const gamesAdapter = createEntityAdapter<GameWithRefs>();

export const initialGamesState = gamesAdapter.getInitialState({
  status: 'idle' as AsyncStatus,
  error: null as SerializedApiError | null,
});

export const fetchGames = createAppAsyncThunk<GameWithRefs[], void>(
  'games/fetch',
  async (_, { rejectWithValue }) => {
    try {
      return await api.getGames();
    } catch (e) {
      return rejectWithValue(toSerializedError(e));
    }
  },
  {
    // справочники игр грузим один раз; повторный запрос только после ошибки
    condition: (_, { getState }) => {
      const { status } = getState().games;
      return status === 'idle' || status === 'failed';
    },
  },
);

const gamesSlice = createSlice({
  name: 'games',
  initialState: initialGamesState,
  reducers: {
    /** После создания или удаления билда счётчики игр устаревают. */
    invalidateGames(state) {
      state.status = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGames.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchGames.fulfilled, (state, action) => {
        state.status = 'succeeded';
        gamesAdapter.setAll(state, action.payload);
      })
      .addCase(fetchGames.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? { status: 0, message: 'Не удалось загрузить игры.' };
      });
  },
});

export const { invalidateGames } = gamesSlice.actions;
export const gamesReducer = gamesSlice.reducer;

export const {
  selectAll: selectAllGames,
  selectById: selectGameById,
  selectEntities: selectGameEntities,
} = gamesAdapter.getSelectors((state: RootState) => state.games);

export const selectGamesStatus = (state: RootState) => state.games.status;
export const selectGamesError = (state: RootState) => state.games.error;

export const selectGameBySlug = createSelector(
  [selectAllGames, (_: RootState, slug: string | undefined) => slug],
  (games, slug) => games.find((g) => g.slug === slug),
);

export interface RefNames {
  className: string;
  purposeName: string;
  patchLabel: string;
  gameTitle: string;
}

/** Названия справочников для ревизии билда (класс, назначение, патч, игра). */
export function resolveRefNames(
  game: GameWithRefs | undefined,
  rev: { characterClassId: string; purposeId: string; patchId: string },
): RefNames {
  return {
    gameTitle: game?.title ?? '',
    className: game?.classes.find((c) => c.id === rev.characterClassId)?.name ?? '',
    purposeName: game?.purposes.find((p) => p.id === rev.purposeId)?.name ?? '',
    patchLabel: game?.patches.find((p) => p.id === rev.patchId)?.label ?? '',
  };
}
