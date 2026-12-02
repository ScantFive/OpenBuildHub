import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import {
  fetchGames,
  selectAllGames,
  selectGameEntities,
  selectGamesError,
  selectGamesStatus,
} from './gamesSlice';

/** Игры со справочниками: загружаются один раз на всё приложение. */
export function useGames() {
  const dispatch = useAppDispatch();
  const games = useAppSelector(selectAllGames);
  const entities = useAppSelector(selectGameEntities);
  const status = useAppSelector(selectGamesStatus);
  const error = useAppSelector(selectGamesError);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchGames());
  }, [dispatch, status]);

  const retry = useCallback(() => dispatch(fetchGames()), [dispatch]);
  return { games, entities, status, error, retry };
}
