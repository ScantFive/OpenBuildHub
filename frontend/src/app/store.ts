import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { authReducer } from '../features/auth/authSlice';
import { buildsReducer } from '../features/builds/buildsSlice';
import { gamesReducer } from '../features/games/gamesSlice';
import { notificationsReducer } from '../features/notifications/notificationsSlice';

export const rootReducer = combineReducers({
  auth: authReducer,
  games: gamesReducer,
  builds: buildsReducer,
  notifications: notificationsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function setupStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
