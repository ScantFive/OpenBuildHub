// Моковая реализация Api: данные в localStorage, задержка сети и имитация ошибок.
import type { BuildInput, Credentials, User } from '../../entities/types';
import {
  hasErrors,
  normalizeBuildInput,
  validateBuildInput,
  validateCredentials,
} from '../../lib/validation';
import { type Api, ApiError } from '../types';
import * as db from './mockDb';
import { seedDatabase } from './seed';

const DB_KEY = 'buildhub:mock-db:v1';
const SIMULATE_ERRORS_KEY = 'buildhub:simulate-errors';
const TOKEN_PREFIX = 'mock-token:';

export interface MockOptions {
  /** Задержка ответа в мс. В тестах 0. */
  latency: number;
}

export const mockOptions: MockOptions = { latency: import.meta.env.MODE === 'test' ? 0 : 450 };

function load(): db.Database {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as db.Database;
  } catch {
    // повреждённые данные: начинаем с демо-данных
  }
  return seedDatabase();
}

function save(data: db.Database) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(data));
  } catch {
    // хранилище недоступно: данные живут до перезагрузки
  }
}

export function resetMockDatabase() {
  save(seedDatabase());
}

export function isSimulatingErrors(): boolean {
  try {
    return localStorage.getItem(SIMULATE_ERRORS_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSimulateErrors(value: boolean) {
  try {
    if (value) localStorage.setItem(SIMULATE_ERRORS_KEY, '1');
    else localStorage.removeItem(SIMULATE_ERRORS_KEY);
  } catch {
    // нет хранилища: переключатель не сохранится
  }
}

/** Выполняет операцию «как по сети»: с задержкой и, если включено, с ошибкой 503. */
async function request<T>(operation: () => T): Promise<T> {
  if (mockOptions.latency > 0) {
    await new Promise((resolve) => setTimeout(resolve, mockOptions.latency * (0.6 + Math.random() * 0.8)));
  }
  if (isSimulatingErrors()) {
    throw new ApiError(503, 'Сервис временно недоступен. Повторите попытку через минуту.');
  }
  return operation();
}

function userIdFromToken(token: string | null): string | null {
  if (!token?.startsWith(TOKEN_PREFIX)) return null;
  return token.slice(TOKEN_PREFIX.length);
}

function requireUser(data: db.Database, token: string | null): User {
  const id = userIdFromToken(token);
  if (!id || !data.users.some((u) => u.id === id)) {
    throw new ApiError(401, 'Сессия истекла. Войдите снова.');
  }
  return db.publicUser(data, id);
}

function validated(input: BuildInput): BuildInput {
  const clean = normalizeBuildInput(input);
  const fieldErrors = validateBuildInput(clean);
  if (hasErrors(fieldErrors)) throw new ApiError(400, 'Проверьте поля формы.', fieldErrors);
  return clean;
}

function checkCredentials(c: Credentials, mode: 'login' | 'register') {
  const fieldErrors = validateCredentials(c, mode);
  if (hasErrors(fieldErrors)) throw new ApiError(400, 'Проверьте поля формы.', fieldErrors);
}

export const mockApi: Api = {
  register: (credentials) =>
    request(() => {
      checkCredentials(credentials, 'register');
      const data = load();
      const username = credentials.username.trim();
      if (data.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        throw new ApiError(409, 'Это имя уже занято.', { username: 'Это имя уже занято.' });
      }
      const user = { id: db.newId('u'), username, avatarUrl: null, password: credentials.password };
      save({ ...data, users: [...data.users, user] });
      return { user: db.publicUser({ ...data, users: [user] }, user.id), token: TOKEN_PREFIX + user.id };
    }),

  login: (credentials) =>
    request(() => {
      checkCredentials(credentials, 'login');
      const data = load();
      const user = data.users.find(
        (u) => u.username.toLowerCase() === credentials.username.trim().toLowerCase(),
      );
      if (!user || user.password !== credentials.password) {
        throw new ApiError(401, 'Неверное имя пользователя или пароль.');
      }
      return { user: db.publicUser(data, user.id), token: TOKEN_PREFIX + user.id };
    }),

  me: (token) => request(() => requireUser(load(), token)),

  getGames: () => request(() => db.gamesWithRefs(load())),

  listBuilds: (query, token) => request(() => db.listBuilds(load(), query, userIdFromToken(token))),

  getBuild: (id, token) => request(() => db.detailOf(load(), id, userIdFromToken(token))),

  createBuild: (input, token) =>
    request(() => {
      const data = load();
      const user = requireUser(data, token);
      const res = db.createBuild(data, user.id, validated(input));
      save(res.db);
      return db.detailOf(res.db, res.build.id, user.id);
    }),

  updateBuild: (id, input, token) =>
    request(() => {
      const data = load();
      const user = requireUser(data, token);
      const next = db.updateBuild(data, user.id, id, validated(input));
      save(next);
      return db.detailOf(next, id, user.id);
    }),

  deleteBuild: (id, token) =>
    request(() => {
      const data = load();
      const user = requireUser(data, token);
      save(db.deleteBuild(data, user.id, id));
    }),

  forkBuild: (sourceId, input, token) =>
    request(() => {
      const data = load();
      const user = requireUser(data, token);
      const res = db.forkBuild(data, user.id, sourceId, validated(input));
      save(res.db);
      return db.detailOf(res.db, res.build.id, user.id);
    }),

  setFavorite: (id, value, token) =>
    request(() => {
      const data = load();
      const user = requireUser(data, token);
      const next = db.setFavorite(data, user.id, id, value);
      save(next);
      const summary = db.summaryOf(
        next,
        next.builds.find((b) => b.id === id)!,
        user.id,
      );
      return { favoriteCount: summary.favoriteCount, isFavorite: summary.isFavorite };
    }),
};
