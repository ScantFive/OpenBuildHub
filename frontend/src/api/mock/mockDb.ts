// Моковая «база данных»: чистые функции над объектом Database.
// Каждая мутация возвращает новый объект, поэтому её легко тестировать и сохранять.
import type {
  Build,
  BuildDetail,
  BuildInput,
  BuildQuery,
  BuildRef,
  BuildRevision,
  BuildSummary,
  CharacterClass,
  Favorite,
  Game,
  GameWithRefs,
  Patch,
  Purpose,
  ThreadNode,
  User,
} from '../../entities/types';
import { ApiError } from '../types';

export interface StoredUser extends User {
  /** Только для моков: на этапе 4 пароли хешируются на сервере. */
  password: string;
}

export interface Database {
  users: StoredUser[];
  games: Game[];
  characterClasses: CharacterClass[];
  purposes: Purpose[];
  patches: Patch[];
  builds: Build[];
  revisions: BuildRevision[];
  favorites: Favorite[];
}

let counter = 0;
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

const nowIso = () => new Date().toISOString();

// ---------- Чтение ----------

export function publicUser(db: Database, id: string): User {
  const u = db.users.find((x) => x.id === id);
  if (!u) return { id, username: 'удалённый пользователь', avatarUrl: null };
  return { id: u.id, username: u.username, avatarUrl: u.avatarUrl };
}

function findBuild(db: Database, id: string): Build {
  const build = db.builds.find((b) => b.id === id);
  if (!build) throw new ApiError(404, 'Билд не найден. Возможно, его удалили.');
  return build;
}

export function revisionsOf(db: Database, buildId: string): BuildRevision[] {
  return db.revisions.filter((r) => r.buildId === buildId).sort((a, b) => a.version - b.version);
}

export function currentRevision(db: Database, build: Build): BuildRevision {
  const rev = db.revisions.find((r) => r.id === build.currentRevisionId);
  if (!rev) throw new ApiError(500, `Нет ревизии для билда ${build.id}`);
  return rev;
}

export function directForks(db: Database, buildId: string): Build[] {
  return db.builds.filter((b) => b.sourceBuildId === buildId);
}

/** Все форки поддерева, включая форки форков. */
export function forkCount(db: Database, buildId: string): number {
  return directForks(db, buildId).reduce((n, f) => n + 1 + forkCount(db, f.id), 0);
}

/** Цепочка предков от оригинала до прямого источника. */
export function ancestry(db: Database, build: Build): Build[] {
  const chain: Build[] = [];
  let cur = build;
  while (cur.sourceBuildId) {
    const parent = db.builds.find((b) => b.id === cur.sourceBuildId);
    if (!parent || chain.includes(parent)) break;
    chain.unshift(parent);
    cur = parent;
  }
  return chain;
}

export function threadRoot(db: Database, build: Build): Build {
  return ancestry(db, build)[0] ?? build;
}

function refOf(db: Database, build: Build): BuildRef {
  return { id: build.id, title: currentRevision(db, build).title, author: publicUser(db, build.authorId) };
}

export function threadTree(db: Database, root: Build): ThreadNode {
  return {
    ...refOf(db, root),
    children: directForks(db, root.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((f) => threadTree(db, f)),
  };
}

export function summaryOf(db: Database, build: Build, viewerId: string | null): BuildSummary {
  const revision = currentRevision(db, build);
  const source = build.sourceBuildId ? db.builds.find((b) => b.id === build.sourceBuildId) : undefined;
  return {
    id: build.id,
    gameId: build.gameId,
    author: publicUser(db, build.authorId),
    revision,
    source: source ? refOf(db, source) : null,
    favoriteCount: db.favorites.filter((f) => f.buildId === build.id).length,
    forkCount: forkCount(db, build.id),
    isFavorite: viewerId ? db.favorites.some((f) => f.buildId === build.id && f.userId === viewerId) : false,
    createdAt: build.createdAt,
    updatedAt: revision.createdAt,
  };
}

export function detailOf(db: Database, id: string, viewerId: string | null): BuildDetail {
  const build = findBuild(db, id);
  const sourceRevision = build.sourceRevisionId
    ? (db.revisions.find((r) => r.id === build.sourceRevisionId) ?? null)
    : null;
  return {
    ...summaryOf(db, build, viewerId),
    revisions: revisionsOf(db, build.id),
    ancestry: ancestry(db, build).map((b) => refOf(db, b)),
    sourceRevision,
    thread: threadTree(db, threadRoot(db, build)),
  };
}

export function gamesWithRefs(db: Database): GameWithRefs[] {
  return db.games.map((g) => ({
    ...g,
    classes: db.characterClasses.filter((c) => c.gameId === g.id),
    purposes: db.purposes.filter((p) => p.gameId === g.id),
    patches: db.patches.filter((p) => p.gameId === g.id),
    buildCount: db.builds.filter((b) => b.gameId === g.id).length,
  }));
}

/** Фильтрация, полнотекстовый поиск и сортировка списка билдов. */
export function listBuilds(db: Database, query: BuildQuery, viewerId: string | null): BuildSummary[] {
  const q = query.q?.trim().toLowerCase();
  const favoriteIds = query.favoritesOf
    ? new Set(db.favorites.filter((f) => f.userId === query.favoritesOf).map((f) => f.buildId))
    : null;

  const items = db.builds
    .filter((b) => {
      if (query.gameId && b.gameId !== query.gameId) return false;
      if (query.authorId && b.authorId !== query.authorId) return false;
      if (query.originalsOnly && b.sourceBuildId) return false;
      if (favoriteIds && !favoriteIds.has(b.id)) return false;
      const r = currentRevision(db, b);
      if (query.classId && r.characterClassId !== query.classId) return false;
      if (query.purposeId && r.purposeId !== query.purposeId) return false;
      if (query.patchId && r.patchId !== query.patchId) return false;
      if (query.purposeName && db.purposes.find((p) => p.id === r.purposeId)?.name !== query.purposeName) {
        return false;
      }
      if (q) {
        const haystack = [
          r.title,
          r.description,
          r.skills.join(' '),
          publicUser(db, b.authorId).username,
          db.characterClasses.find((c) => c.id === r.characterClassId)?.name,
          db.games.find((g) => g.id === b.gameId)?.title,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .map((b) => summaryOf(db, b, viewerId));

  return sortBuilds(items, query.sort ?? 'popular');
}

export function sortBuilds(items: BuildSummary[], sort: NonNullable<BuildQuery['sort']>): BuildSummary[] {
  const score = (s: BuildSummary) =>
    sort === 'popular'
      ? s.favoriteCount * 2 + s.forkCount
      : sort === 'forks'
        ? s.forkCount
        : new Date(s.updatedAt).getTime();
  return [...items].sort((a, b) => score(b) - score(a) || b.updatedAt.localeCompare(a.updatedAt));
}

// ---------- Запись ----------

/** Класс, назначение и патч должны принадлежать выбранной игре. */
function assertRefs(db: Database, input: BuildInput) {
  const fieldErrors: Record<string, string> = {};
  if (!db.games.some((g) => g.id === input.gameId)) fieldErrors.gameId = 'Такой игры нет.';
  const belongs = (list: { id: string; gameId: string }[], id: string) =>
    list.some((x) => x.id === id && x.gameId === input.gameId);
  if (!belongs(db.characterClasses, input.characterClassId))
    fieldErrors.characterClassId = 'Класс не из этой игры.';
  if (!belongs(db.purposes, input.purposeId)) fieldErrors.purposeId = 'Назначение не из этой игры.';
  if (!belongs(db.patches, input.patchId)) fieldErrors.patchId = 'Патч не из этой игры.';
  if (Object.keys(fieldErrors).length) throw new ApiError(400, 'Проверьте поля формы.', fieldErrors);
}

function revisionFrom(input: BuildInput, buildId: string, version: number): BuildRevision {
  return {
    id: newId('r'),
    buildId,
    version,
    title: input.title,
    description: input.description,
    characterClassId: input.characterClassId,
    purposeId: input.purposeId,
    patchId: input.patchId,
    equipment: input.equipment,
    skills: input.skills,
    attributes: input.attributes,
    progression: input.progression,
    playstyle: input.playstyle,
    changeNote: input.changeNote,
    createdAt: nowIso(),
  };
}

export function createBuild(
  db: Database,
  authorId: string,
  input: BuildInput,
  source: Build | null = null,
): { db: Database; build: Build } {
  assertRefs(db, input);
  const buildId = newId('b');
  const revision = revisionFrom(input, buildId, 1);
  const build: Build = {
    id: buildId,
    authorId,
    gameId: input.gameId,
    sourceBuildId: source?.id ?? null,
    sourceRevisionId: source?.currentRevisionId ?? null,
    currentRevisionId: revision.id,
    createdAt: revision.createdAt,
  };
  return { db: { ...db, builds: [...db.builds, build], revisions: [...db.revisions, revision] }, build };
}

/** Форк: новый билд текущего пользователя со ссылкой на источник. Источник не меняется. */
export function forkBuild(db: Database, userId: string, sourceId: string, input: BuildInput) {
  const source = findBuild(db, sourceId);
  if (input.gameId !== source.gameId) {
    throw new ApiError(400, 'Форк должен остаться в той же игре.', { gameId: 'Игру форка менять нельзя.' });
  }
  return createBuild(db, userId, input, source);
}

/** Новая ревизия. Менять билд может только автор. */
export function updateBuild(db: Database, userId: string, id: string, input: BuildInput): Database {
  const build = findBuild(db, id);
  if (build.authorId !== userId) throw new ApiError(403, 'Изменять билд может только автор. Сделайте форк.');
  if (input.gameId !== build.gameId) {
    throw new ApiError(400, 'Игру билда менять нельзя.', { gameId: 'Игру билда менять нельзя.' });
  }
  assertRefs(db, input);
  const version = Math.max(...revisionsOf(db, id).map((r) => r.version)) + 1;
  const revision = revisionFrom(input, id, version);
  return {
    ...db,
    revisions: [...db.revisions, revision],
    builds: db.builds.map((b) => (b.id === id ? { ...b, currentRevisionId: revision.id } : b)),
  };
}

/**
 * Удаление. Билд с форками удалить нельзя: иначе форки потеряют ссылку
 * на автора оригинала, а сохранение авторства — главная идея проекта.
 */
export function deleteBuild(db: Database, userId: string, id: string): Database {
  const build = findBuild(db, id);
  if (build.authorId !== userId) throw new ApiError(403, 'Удалить билд может только автор.');
  if (directForks(db, id).length > 0) {
    throw new ApiError(
      409,
      'У билда есть форки, поэтому удалить его нельзя. Выпустите новую версию вместо удаления.',
    );
  }
  return {
    ...db,
    builds: db.builds.filter((b) => b.id !== id),
    revisions: db.revisions.filter((r) => r.buildId !== id),
    favorites: db.favorites.filter((f) => f.buildId !== id),
  };
}

export function setFavorite(db: Database, userId: string, buildId: string, value: boolean): Database {
  findBuild(db, buildId);
  const others = db.favorites.filter((f) => !(f.userId === userId && f.buildId === buildId));
  return { ...db, favorites: value ? [...others, { userId, buildId, createdAt: nowIso() }] : others };
}
