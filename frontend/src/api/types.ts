import type {
  AuthSession,
  BuildDetail,
  BuildInput,
  BuildQuery,
  BuildSummary,
  Credentials,
  GameWithRefs,
  User,
} from '../entities/types';
import type { FieldErrors } from '../lib/validation';

/**
 * Контракт API. На этапе 3 его реализуют моки поверх localStorage,
 * на этапе 4 — HTTP-клиент к серверу. Redux-слой зависит только от этого интерфейса.
 */
export interface Api {
  register(credentials: Credentials): Promise<AuthSession>;
  login(credentials: Credentials): Promise<AuthSession>;
  me(token: string): Promise<User>;

  getGames(): Promise<GameWithRefs[]>;

  listBuilds(query: BuildQuery, token: string | null): Promise<BuildSummary[]>;
  getBuild(id: string, token: string | null): Promise<BuildDetail>;
  createBuild(input: BuildInput, token: string): Promise<BuildDetail>;
  updateBuild(id: string, input: BuildInput, token: string): Promise<BuildDetail>;
  deleteBuild(id: string, token: string): Promise<void>;
  forkBuild(sourceId: string, input: BuildInput, token: string): Promise<BuildDetail>;

  setFavorite(
    id: string,
    value: boolean,
    token: string,
  ): Promise<{ favoriteCount: number; isFavorite: boolean }>;
}

/** Ошибка API с HTTP-кодом. fieldErrors заполняется при ошибке валидации (400). */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors?: FieldErrors;

  constructor(status: number, message: string, fieldErrors?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** Сериализуемая форма ошибки для Redux (экземпляры классов в store не кладут). */
export interface SerializedApiError {
  status: number;
  message: string;
  fieldErrors?: FieldErrors;
}

export function toSerializedError(e: unknown): SerializedApiError {
  if (e instanceof ApiError) return { status: e.status, message: e.message, fieldErrors: e.fieldErrors };
  if (e instanceof Error)
    return { status: 0, message: 'Нет связи с сервером. Проверьте подключение и повторите.' };
  return { status: 0, message: 'Неизвестная ошибка.' };
}
