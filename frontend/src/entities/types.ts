// Модель данных BuildHub. Сущности совпадают со схемой этапа 1,
// DTO ниже описывают то, что отдаёт API (моки на этапе 3, сервер на этапе 4).

export interface User {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface Game {
  id: string;
  slug: string;
  title: string;
  coverUrl: string | null;
}

/** Справочники игры (Game 1:N). */
export interface CharacterClass {
  id: string;
  gameId: string;
  name: string;
}

export interface Purpose {
  id: string;
  gameId: string;
  name: string;
}

export interface Patch {
  id: string;
  gameId: string;
  label: string;
}

export interface EquipmentItem {
  slot: string;
  item: string;
}

export interface Attribute {
  name: string;
  value: string;
}

/** Содержимое билда, которое заполняет автор. Одинаково для создания, правки и форка. */
export interface BuildContent {
  title: string;
  description: string;
  characterClassId: string;
  purposeId: string;
  patchId: string;
  equipment: EquipmentItem[];
  skills: string[];
  attributes: Attribute[];
  progression: string;
  playstyle: string;
}

/** Неизменяемый снимок содержимого билда. */
export interface BuildRevision extends BuildContent {
  id: string;
  buildId: string;
  version: number;
  changeNote: string;
  createdAt: string;
}

/**
 * Билд — тред ревизий одного автора. Форк — новый билд другого автора,
 * у которого sourceBuildId указывает на исходный билд.
 */
export interface Build {
  id: string;
  authorId: string;
  gameId: string;
  sourceBuildId: string | null;
  sourceRevisionId: string | null;
  currentRevisionId: string;
  createdAt: string;
}

export interface Favorite {
  userId: string;
  buildId: string;
  createdAt: string;
}

// ---------- DTO ----------

export interface GameWithRefs extends Game {
  classes: CharacterClass[];
  purposes: Purpose[];
  patches: Patch[];
  buildCount: number;
}

/** Краткая ссылка на билд для плашки «форк от…». */
export interface BuildRef {
  id: string;
  title: string;
  author: User;
}

/** Карточка билда в списках. */
export interface BuildSummary {
  id: string;
  gameId: string;
  author: User;
  revision: BuildRevision;
  source: BuildRef | null;
  favoriteCount: number;
  forkCount: number;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ThreadNode {
  id: string;
  title: string;
  author: User;
  children: ThreadNode[];
}

/** Полная страница билда. */
export interface BuildDetail extends BuildSummary {
  revisions: BuildRevision[];
  /** Цепочка предков от оригинала до прямого источника. */
  ancestry: BuildRef[];
  /** Ревизия источника, с которой сделан форк: для подсветки изменений. */
  sourceRevision: BuildRevision | null;
  thread: ThreadNode;
}

export type BuildSort = 'popular' | 'new' | 'forks';

export interface BuildQuery {
  gameId?: string;
  classId?: string;
  purposeId?: string;
  patchId?: string;
  purposeName?: string;
  q?: string;
  authorId?: string;
  favoritesOf?: string;
  originalsOnly?: boolean;
  sort?: BuildSort;
}

/** Тело запроса на создание, правку и форк. */
export interface BuildInput extends BuildContent {
  gameId: string;
  changeNote: string;
}

export interface Credentials {
  username: string;
  password: string;
}

export interface AuthSession {
  user: User;
  token: string;
}
