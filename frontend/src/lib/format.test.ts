import { describe, expect, it } from 'vitest';
import { changedFields } from './buildDiff';
import { buildsLabel, plural, timeAgo } from './format';

describe('plural', () => {
  it.each([
    [1, 'билд'],
    [3, 'билда'],
    [5, 'билдов'],
    [11, 'билдов'],
    [21, 'билд'],
    [112, 'билдов'],
  ])('%i → %s', (n, word) => {
    expect(plural(n, 'билд', 'билда', 'билдов')).toBe(word);
  });

  it('buildsLabel собирает число и слово', () => {
    expect(buildsLabel(2)).toBe('2 билда');
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-11-01T12:00:00Z').getTime();
  it('показывает минуты, часы, дни и недели', () => {
    expect(timeAgo('2026-11-01T11:59:40Z', now)).toBe('только что');
    expect(timeAgo('2026-11-01T11:55:00Z', now)).toBe('5 минут назад');
    expect(timeAgo('2026-11-01T09:00:00Z', now)).toBe('3 часа назад');
    expect(timeAgo('2026-10-30T12:00:00Z', now)).toBe('2 дня назад');
    expect(timeAgo('2026-10-18T12:00:00Z', now)).toBe('2 недели назад');
  });
});

describe('changedFields', () => {
  const base = {
    title: 'А',
    description: '',
    characterClassId: 'c',
    purposeId: 'p',
    patchId: 'x',
    equipment: [{ slot: 'Оружие', item: 'Посох' }],
    skills: ['Метеор'],
    attributes: [],
    progression: '',
    playstyle: '',
  };

  it('сравнивает вложенные списки по содержимому', () => {
    expect(changedFields(base, { ...base, equipment: [{ slot: 'Оружие', item: 'Посох' }] })).toEqual([]);
    expect(changedFields(base, { ...base, skills: ['Метеор', 'Телепорт'], purposeId: 'q' })).toEqual([
      'purposeId',
      'skills',
    ]);
  });
});
