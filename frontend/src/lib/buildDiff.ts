import type { BuildContent } from '../entities/types';

export const CONTENT_FIELDS = [
  'title',
  'description',
  'characterClassId',
  'purposeId',
  'patchId',
  'equipment',
  'skills',
  'attributes',
  'progression',
  'playstyle',
] as const satisfies readonly (keyof BuildContent)[];

export type ContentField = (typeof CONTENT_FIELDS)[number];

export const FIELD_LABELS: Record<ContentField, string> = {
  title: 'Название',
  description: 'Описание',
  characterClassId: 'Класс',
  purposeId: 'Назначение',
  patchId: 'Патч',
  equipment: 'Снаряжение',
  skills: 'Навыки',
  attributes: 'Характеристики',
  progression: 'Прокачка',
  playstyle: 'Стиль игры',
};

/** Какие поля содержимого отличаются: для подсветки форка относительно источника. */
export function changedFields(source: BuildContent, target: BuildContent): ContentField[] {
  return CONTENT_FIELDS.filter((key) => JSON.stringify(source[key]) !== JSON.stringify(target[key]));
}
