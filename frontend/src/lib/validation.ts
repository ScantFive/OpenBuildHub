// Правила валидации. На этапе 4 те же ограничения проверяет сервер.
import type { BuildInput, Credentials } from '../entities/types';

export const LIMITS = {
  title: { min: 3, max: 80 },
  description: { max: 300 },
  text: { max: 2000 },
  changeNote: { max: 120 },
  rowsMax: 20,
  skillsMax: 12,
  username: { min: 3, max: 24 },
  password: { min: 8, max: 72 },
} as const;

export type FieldErrors = Partial<Record<string, string>>;

const USERNAME_RE = /^[a-zA-Z0-9_]+$/;

export function validateCredentials(c: Credentials, mode: 'login' | 'register'): FieldErrors {
  const errors: FieldErrors = {};
  const username = c.username.trim();
  if (!username) errors.username = 'Введите имя пользователя.';
  else if (mode === 'register') {
    if (username.length < LIMITS.username.min || username.length > LIMITS.username.max) {
      errors.username = `Имя от ${LIMITS.username.min} до ${LIMITS.username.max} символов.`;
    } else if (!USERNAME_RE.test(username)) {
      errors.username = 'Только латинские буквы, цифры и знак подчёркивания.';
    }
  }
  if (!c.password) errors.password = 'Введите пароль.';
  else if (mode === 'register' && c.password.length < LIMITS.password.min) {
    errors.password = `Пароль не короче ${LIMITS.password.min} символов.`;
  } else if (c.password.length > LIMITS.password.max) {
    errors.password = `Пароль не длиннее ${LIMITS.password.max} символов.`;
  }
  return errors;
}

/** Убирает пустые строки списков и пробелы по краям. */
export function normalizeBuildInput(input: BuildInput): BuildInput {
  return {
    ...input,
    title: input.title.trim(),
    description: input.description.trim(),
    progression: input.progression.trim(),
    playstyle: input.playstyle.trim(),
    changeNote: input.changeNote.trim(),
    equipment: input.equipment
      .map((e) => ({ slot: e.slot.trim(), item: e.item.trim() }))
      .filter((e) => e.slot || e.item),
    skills: input.skills.map((s) => s.trim()).filter(Boolean),
    attributes: input.attributes
      .map((a) => ({ name: a.name.trim(), value: a.value.trim() }))
      .filter((a) => a.name || a.value),
  };
}

/**
 * Проверяет уже нормализованный ввод. Ключи ошибок совпадают с именами полей формы,
 * для строк списков используется вид `equipment.0`.
 */
export function validateBuildInput(input: BuildInput): FieldErrors {
  const errors: FieldErrors = {};
  const { title } = input;

  if (!title) errors.title = 'Укажите название билда.';
  else if (title.length < LIMITS.title.min) errors.title = `Название не короче ${LIMITS.title.min} символов.`;
  else if (title.length > LIMITS.title.max)
    errors.title = `Название не длиннее ${LIMITS.title.max} символов.`;

  if (input.description.length > LIMITS.description.max) {
    errors.description = `Описание не длиннее ${LIMITS.description.max} символов.`;
  }
  if (!input.gameId) errors.gameId = 'Выберите игру.';
  if (!input.characterClassId) errors.characterClassId = 'Выберите класс.';
  if (!input.purposeId) errors.purposeId = 'Выберите назначение.';
  if (!input.patchId) errors.patchId = 'Выберите патч.';

  if (input.skills.length === 0) errors.skills = 'Добавьте хотя бы один навык.';
  else if (input.skills.length > LIMITS.skillsMax) errors.skills = `Не больше ${LIMITS.skillsMax} навыков.`;

  if (input.equipment.length > LIMITS.rowsMax) errors.equipment = `Не больше ${LIMITS.rowsMax} предметов.`;
  input.equipment.forEach((e, i) => {
    if (!e.slot || !e.item) errors[`equipment.${i}`] = 'Заполните и слот, и предмет.';
  });

  if (input.attributes.length > LIMITS.rowsMax)
    errors.attributes = `Не больше ${LIMITS.rowsMax} характеристик.`;
  input.attributes.forEach((a, i) => {
    if (!a.name || !a.value) errors[`attributes.${i}`] = 'Заполните и название, и значение.';
  });

  if (input.progression.length > LIMITS.text.max)
    errors.progression = `Не длиннее ${LIMITS.text.max} символов.`;
  if (input.playstyle.length > LIMITS.text.max) errors.playstyle = `Не длиннее ${LIMITS.text.max} символов.`;
  if (input.changeNote.length > LIMITS.changeNote.max) {
    errors.changeNote = `Заметка не длиннее ${LIMITS.changeNote.max} символов.`;
  }
  return errors;
}

export const hasErrors = (errors: FieldErrors) => Object.keys(errors).length > 0;
