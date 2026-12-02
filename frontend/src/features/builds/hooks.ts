import { useCallback, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import type { BuildQuery, BuildSummary } from '../../entities/types';
import { selectCurrentUser } from '../auth/authSlice';
import { notify } from '../notifications/notificationsSlice';
import { fetchBuilds, makeSelectBuildList, queryKey, toggleFavorite } from './buildsSlice';

/** Загружает список билдов по запросу и следит за его состоянием. */
export function useBuildList(query: BuildQuery, { enabled = true }: { enabled?: boolean } = {}) {
  const dispatch = useAppDispatch();
  const key = queryKey(query);
  // объект запроса стабилен, пока не изменился его смысл
  const stableQuery = useMemo(() => Object.fromEntries(JSON.parse(key)) as BuildQuery, [key]);
  const selectList = useMemo(() => makeSelectBuildList(), []);
  const list = useAppSelector((state) => selectList(state, stableQuery));

  const reload = useCallback(() => {
    dispatch(fetchBuilds(stableQuery));
  }, [dispatch, stableQuery]);

  // список в статусе idle: впервые открыт, сброшен после изменения данных или смены пользователя
  useEffect(() => {
    if (enabled && list.status === 'idle') reload();
  }, [enabled, list.status, reload]);

  return { ...list, reload };
}

/** Переключает избранное; без входа отправляет на страницу входа. */
export function useFavoriteToggle() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    async (build: Pick<BuildSummary, 'id' | 'isFavorite'>) => {
      if (!user) {
        navigate('/login', { state: { from: location.pathname + location.search } });
        return;
      }
      const result = await dispatch(toggleFavorite({ id: build.id, value: !build.isFavorite }));
      if (toggleFavorite.rejected.match(result)) {
        dispatch(notify('error', result.payload?.message ?? 'Не удалось обновить избранное.'));
      }
    },
    [dispatch, user, navigate, location],
  );
}
