import { describe, expect, it } from 'vitest';
import { setupStore } from '../../app/store';
import { authReducer, initialAuthState, login, logout, register, restoreSession } from './authSlice';

const user = { id: 'u1', username: 'player', avatarUrl: null };

describe('authSlice: редьюсер', () => {
  it('pending ставит loading и сбрасывает ошибку', () => {
    const state = authReducer(
      { ...initialAuthState, error: { status: 401, message: 'x' } },
      login.pending('r', { username: 'a', password: 'b' }),
    );
    expect(state.status).toBe('loading');
    expect(state.error).toBeNull();
  });

  it('fulfilled сохраняет пользователя и токен', () => {
    const state = authReducer(
      initialAuthState,
      login.fulfilled({ user, token: 't' }, 'r', { username: 'a', password: 'b' }),
    );
    expect(state).toMatchObject({ status: 'succeeded', user, token: 't' });
  });

  it('rejected сохраняет ошибку из rejectValue', () => {
    const action = login.rejected(
      null,
      'r',
      { username: 'a', password: 'b' },
      { status: 401, message: 'Неверный пароль' },
    );
    const state = authReducer(initialAuthState, action);
    expect(state.status).toBe('failed');
    expect(state.error?.message).toBe('Неверный пароль');
  });

  it('logout очищает сессию', () => {
    const state = authReducer({ ...initialAuthState, user, token: 't', status: 'succeeded' }, logout());
    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
  });

  it('restoreSession с ошибкой 401 удаляет пользователя, сетевая ошибка его сохраняет', () => {
    const logged = { ...initialAuthState, user, token: 't' };
    const unauthorized = restoreSession.rejected(null, 'r', undefined, { status: 401, message: '' });
    const offline = restoreSession.rejected(null, 'r', undefined, { status: 0, message: '' });
    expect(authReducer(logged, unauthorized).user).toBeNull();
    expect(authReducer(logged, offline).user).toEqual(user);
  });
});

describe('authSlice: thunks с моковым API', () => {
  it('вход демо-пользователя сохраняет токен в localStorage', async () => {
    const store = setupStore();
    await store.dispatch(login({ username: 'player', password: 'buildhub123' }));
    expect(store.getState().auth.user?.username).toBe('player');
    expect(localStorage.getItem('buildhub:token')).toBe(store.getState().auth.token);
  });

  it('неверный пароль даёт ошибку 401', async () => {
    const store = setupStore();
    const result = await store.dispatch(login({ username: 'player', password: 'wrong-password' }));
    expect(login.rejected.match(result)).toBe(true);
    expect(store.getState().auth.error?.status).toBe(401);
  });

  it('регистрация занятого имени возвращает ошибку поля', async () => {
    const store = setupStore();
    await store.dispatch(register({ username: 'Neroth', password: 'long-password' }));
    expect(store.getState().auth.error?.fieldErrors?.username).toMatch(/занято/);
  });
});
