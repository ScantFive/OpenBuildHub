import { createSlice } from '@reduxjs/toolkit';
import { api, toSerializedError, type SerializedApiError } from '../../api';
import { type AsyncStatus, createAppAsyncThunk } from '../../app/createAppAsyncThunk';
import type { RootState } from '../../app/store';
import type { AuthSession, Credentials, User } from '../../entities/types';

const TOKEN_KEY = 'buildhub:token';

export function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // без хранилища сессия живёт до перезагрузки
  }
}

export interface AuthState {
  user: User | null;
  token: string | null;
  /** Статус входа или регистрации. */
  status: AsyncStatus;
  error: SerializedApiError | null;
  /** Проверка сохранённого токена при старте приложения. */
  sessionStatus: AsyncStatus;
}

export const initialAuthState: AuthState = {
  user: null,
  token: null,
  status: 'idle',
  error: null,
  sessionStatus: 'idle',
};

export const login = createAppAsyncThunk<AuthSession, Credentials>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const session = await api.login(credentials);
      storeToken(session.token);
      return session;
    } catch (e) {
      return rejectWithValue(toSerializedError(e));
    }
  },
);

export const register = createAppAsyncThunk<AuthSession, Credentials>(
  'auth/register',
  async (credentials, { rejectWithValue }) => {
    try {
      const session = await api.register(credentials);
      storeToken(session.token);
      return session;
    } catch (e) {
      return rejectWithValue(toSerializedError(e));
    }
  },
);

/** Восстанавливает сессию по сохранённому токену. */
export const restoreSession = createAppAsyncThunk<User | null, void>(
  'auth/restoreSession',
  async (_, { rejectWithValue }) => {
    const token = readStoredToken();
    if (!token) return null;
    try {
      return await api.me(token);
    } catch (e) {
      const error = toSerializedError(e);
      if (error.status === 401) storeToken(null);
      return rejectWithValue(error);
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    logout(state) {
      storeToken(null);
      state.user = null;
      state.token = null;
      state.status = 'idle';
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
      state.status = 'idle';
    },
  },
  extraReducers: (builder) => {
    for (const thunk of [login, register]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.status = 'loading';
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.status = 'succeeded';
          state.user = action.payload.user;
          state.token = action.payload.token;
          state.sessionStatus = 'succeeded';
        })
        .addCase(thunk.rejected, (state, action) => {
          state.status = 'failed';
          state.error = action.payload ?? { status: 0, message: 'Не удалось выполнить вход.' };
        });
    }
    builder
      .addCase(restoreSession.pending, (state) => {
        state.sessionStatus = 'loading';
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.sessionStatus = 'succeeded';
        state.user = action.payload;
        state.token = action.payload ? readStoredToken() : null;
      })
      .addCase(restoreSession.rejected, (state, action) => {
        state.sessionStatus = 'failed';
        // при сетевой ошибке токен оставляем, при 401 он уже удалён
        if (action.payload?.status === 401) {
          state.user = null;
          state.token = null;
        }
      });
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectCurrentUser = (state: RootState) => state.auth.user;
export const selectToken = (state: RootState) => state.auth.token;
export const selectAuthStatus = (state: RootState) => state.auth.status;
export const selectAuthError = (state: RootState) => state.auth.error;
export const selectSessionStatus = (state: RootState) => state.auth.sessionStatus;
