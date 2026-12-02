import { describe, expect, it } from 'vitest';
import type { BuildInput } from '../entities/types';
import { hasErrors, normalizeBuildInput, validateBuildInput, validateCredentials } from './validation';

const valid: BuildInput = {
  gameId: 'g-d4',
  characterClassId: 'g-d4-c0',
  purposeId: 'g-d4-u0',
  patchId: 'g-d4-p1',
  title: 'Огненный чародей',
  description: '',
  equipment: [{ slot: 'Оружие', item: 'Посох' }],
  skills: ['Метеор'],
  attributes: [],
  progression: '',
  playstyle: '',
  changeNote: '',
};

describe('normalizeBuildInput', () => {
  it('обрезает пробелы и убирает пустые строки списков', () => {
    const res = normalizeBuildInput({
      ...valid,
      title: '  Билд  ',
      skills: [' Метеор ', '', '   '],
      equipment: [
        { slot: ' ', item: '' },
        { slot: ' Шлем', item: 'Корона ' },
      ],
    });
    expect(res.title).toBe('Билд');
    expect(res.skills).toEqual(['Метеор']);
    expect(res.equipment).toEqual([{ slot: 'Шлем', item: 'Корона' }]);
  });
});

describe('validateBuildInput', () => {
  it('пропускает корректный билд', () => {
    expect(validateBuildInput(valid)).toEqual({});
  });

  it('требует название, класс и хотя бы один навык', () => {
    const errors = validateBuildInput({ ...valid, title: '', characterClassId: '', skills: [] });
    expect(errors.title).toBeDefined();
    expect(errors.characterClassId).toBeDefined();
    expect(errors.skills).toBeDefined();
  });

  it('проверяет длину названия', () => {
    expect(validateBuildInput({ ...valid, title: 'аб' }).title).toMatch(/не короче/);
    expect(validateBuildInput({ ...valid, title: 'а'.repeat(81) }).title).toMatch(/не длиннее/);
  });

  it('помечает неполную строку снаряжения по индексу', () => {
    const errors = validateBuildInput({
      ...valid,
      equipment: [valid.equipment[0], { slot: 'Шлем', item: '' }],
    });
    expect(errors['equipment.1']).toBeDefined();
    expect(errors['equipment.0']).toBeUndefined();
  });
});

describe('validateCredentials', () => {
  it('при регистрации требует латиницу и пароль от 8 символов', () => {
    const errors = validateCredentials({ username: 'игрок', password: '123' }, 'register');
    expect(errors.username).toMatch(/латинские/);
    expect(errors.password).toMatch(/8/);
  });

  it('при входе проверяет только заполненность', () => {
    expect(hasErrors(validateCredentials({ username: 'игрок', password: '123' }, 'login'))).toBe(false);
    expect(validateCredentials({ username: '', password: '' }, 'login')).toHaveProperty('username');
  });
});
