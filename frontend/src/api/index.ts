import { mockApi } from './mock/mockApi';
import type { Api } from './types';

/** Текущая реализация API. На этапе 4 заменяется HTTP-клиентом. */
export const api: Api = mockApi;
export * from './types';
