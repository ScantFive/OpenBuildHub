import { describe, expect, it } from 'vitest';
import type { BuildInput } from '../../entities/types';
import { ApiError } from '../types';
import * as db from './mockDb';
import { seedDatabase } from './seed';

function inputFrom(data: db.Database, buildId: string, patch: Partial<BuildInput> = {}): BuildInput {
  const build = data.builds.find((b) => b.id === buildId)!;
  const { id: _i, buildId: _b, version: _v, createdAt: _c, ...content } = db.currentRevision(data, build);
  return { ...content, gameId: build.gameId, ...patch };
}

function expectApiError(fn: () => unknown, status: number) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError);
    expect((e as ApiError).status).toBe(status);
    return;
  }
  throw new Error(`ожидалась ошибка ${status}`);
}

describe('forkBuild', () => {
  it('создаёт билд нового автора со ссылкой на источник, не меняя оригинал', () => {
    const data = seedDatabase();
    const original = data.builds.find((b) => b.id === 'b-bloodknight')!;
    const res = db.forkBuild(
      data,
      'u-player',
      original.id,
      inputFrom(data, original.id, { title: 'Мой рыцарь' }),
    );

    expect(res.build.authorId).toBe('u-player');
    expect(res.build.sourceBuildId).toBe(original.id);
    expect(res.build.sourceRevisionId).toBe(original.currentRevisionId);
    expect(res.db.builds.find((b) => b.id === original.id)).toEqual(original);
    expect(db.forkCount(res.db, original.id)).toBe(1);
  });

  it('форк форка остаётся в треде оригинала и помнит всю цепочку авторов', () => {
    const data = seedDatabase();
    const res = db.forkBuild(data, 'u-player', 'b-firesorc-pvp', inputFrom(data, 'b-firesorc-pvp'));
    const detail = db.detailOf(res.db, res.build.id, 'u-player');

    expect(detail.ancestry.map((r) => r.id)).toEqual(['b-firesorc', 'b-firesorc-pvp']);
    expect(detail.ancestry[0].author.username).toBe('Neroth');
    expect(detail.thread.id).toBe('b-firesorc');
    const pvp = detail.thread.children.find((c) => c.id === 'b-firesorc-pvp')!;
    expect(pvp.children.map((c) => c.id)).toEqual([res.build.id]);
    expect(db.forkCount(res.db, 'b-firesorc')).toBe(3);
  });

  it('не позволяет перенести форк в другую игру', () => {
    const data = seedDatabase();
    expectApiError(
      () => db.forkBuild(data, 'u-player', 'b-firesorc', inputFrom(data, 'b-firesorc', { gameId: 'g-er' })),
      400,
    );
  });
});

describe('updateBuild и deleteBuild', () => {
  it('новая версия сохраняет историю', () => {
    const data = seedDatabase();
    const next = db.updateBuild(
      data,
      'u-neroth',
      'b-firesorc',
      inputFrom(data, 'b-firesorc', { title: 'v3' }),
    );
    expect(db.revisionsOf(next, 'b-firesorc').map((r) => r.version)).toEqual([1, 2, 3]);
  });

  it('чужой билд нельзя ни изменить, ни удалить', () => {
    const data = seedDatabase();
    expectApiError(() => db.updateBuild(data, 'u-player', 'b-firesorc', inputFrom(data, 'b-firesorc')), 403);
    expectApiError(() => db.deleteBuild(data, 'u-player', 'b-wow-mage'), 403);
  });

  it('билд с форками удалить нельзя, без форков можно', () => {
    const data = seedDatabase();
    expectApiError(() => db.deleteBuild(data, 'u-neroth', 'b-firesorc'), 409);
    const next = db.deleteBuild(data, 'u-mira', 'b-wow-mage');
    expect(next.builds.some((b) => b.id === 'b-wow-mage')).toBe(false);
    expect(next.favorites.some((f) => f.buildId === 'b-wow-mage')).toBe(false);
  });

  it('несуществующий билд даёт 404', () => {
    expectApiError(() => db.detailOf(seedDatabase(), 'b-missing', null), 404);
  });
});

describe('listBuilds', () => {
  const data = seedDatabase();

  it('фильтрует по игре и показывает только оригиналы', () => {
    const ids = db.listBuilds(data, { gameId: 'g-d4', originalsOnly: true }, null).map((b) => b.id);
    expect(ids.sort()).toEqual(['b-bloodknight', 'b-firesorc']);
  });

  it('ищет по навыкам и автору без учёта регистра', () => {
    expect(db.listBuilds(data, { q: 'ЦЕПНАЯ' }, null).map((b) => b.id)).toEqual(['b-lightning']);
    expect(db.listBuilds(data, { q: 'lumen' }, null).map((b) => b.id)).toEqual(['b-paladin']);
  });

  it('фильтрует по названию назначения во всех играх', () => {
    const items = db.listBuilds(data, { purposeName: 'PvP' }, null);
    expect(items.map((b) => b.id).sort()).toEqual(['b-firesorc-pvp', 'b-wow-mage']);
  });

  it('сортирует по популярности и отмечает избранное зрителя', () => {
    const items = db.listBuilds(data, { sort: 'popular' }, 'u-player');
    expect(items[0].id).toBe('b-firesorc');
    expect(items.find((b) => b.id === 'b-lightning')?.isFavorite).toBe(true);
  });
});
