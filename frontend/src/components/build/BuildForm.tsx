import { Plus, Trash } from '@phosphor-icons/react';
import { type FormEvent, useState } from 'react';
import type { BuildInput, GameWithRefs } from '../../entities/types';
import {
  type FieldErrors,
  hasErrors,
  LIMITS,
  normalizeBuildInput,
  validateBuildInput,
} from '../../lib/validation';
import { Button, Card, CardTitle, InlineError, Input, Select, TextArea } from '../ui';
import styles from './BuildForm.module.css';

export type BuildFormMode = 'create' | 'edit' | 'fork';

interface BuildFormProps {
  mode: BuildFormMode;
  games: GameWithRefs[];
  initial: BuildInput;
  submitting: boolean;
  /** Ошибки от API: общая и по полям. */
  serverError?: string;
  serverFieldErrors?: FieldErrors;
  onSubmit: (input: BuildInput) => void;
  onCancel: () => void;
}

const SUBMIT_LABEL: Record<BuildFormMode, string> = {
  create: 'Опубликовать билд',
  edit: 'Сохранить новую версию',
  fork: 'Опубликовать форк',
};

/** Первая подходящая запись справочника игры: значение по умолчанию при смене игры. */
export function defaultsForGame(game: GameWithRefs | undefined) {
  return {
    characterClassId: game?.classes[0]?.id ?? '',
    purposeId: game?.purposes[0]?.id ?? '',
    patchId: game?.patches[game.patches.length - 1]?.id ?? '',
  };
}

export function emptyBuildInput(game: GameWithRefs | undefined): BuildInput {
  return {
    gameId: game?.id ?? '',
    ...defaultsForGame(game),
    title: '',
    description: '',
    equipment: [{ slot: '', item: '' }],
    skills: [''],
    attributes: [{ name: '', value: '' }],
    progression: '',
    playstyle: '',
    changeNote: '',
  };
}

/** Форма создания, правки и форка билда с клиентской валидацией. */
export function BuildForm({
  mode,
  games,
  initial,
  submitting,
  serverError,
  serverFieldErrors,
  onSubmit,
  onCancel,
}: BuildFormProps) {
  const [value, setValue] = useState<BuildInput>(initial);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const errors = { ...serverFieldErrors, ...clientErrors };
  const game = games.find((g) => g.id === value.gameId);

  const set = <K extends keyof BuildInput>(key: K, v: BuildInput[K]) => {
    setValue((prev) => ({ ...prev, [key]: v }));
    // после первой отправки ошибки пересчитываются на лету
    if (submitted) setClientErrors(validateBuildInput(normalizeBuildInput({ ...value, [key]: v })));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setSubmitted(true);
    const clean = normalizeBuildInput(value);
    const found = validateBuildInput(clean);
    setClientErrors(found);
    if (hasErrors(found)) {
      // фокус на первое поле с ошибкой
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    onSubmit(clean);
  };

  const options = <T extends { id: string }>(list: T[] | undefined, label: (x: T) => string) =>
    (list ?? []).map((x) => ({ value: x.id, label: label(x) }));

  const errorCount = Object.keys(clientErrors).length;

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Билд">
      {submitted && errorCount > 0 && (
        <InlineError>
          Проверьте форму: {errorCount} {errorCount === 1 ? 'поле требует' : 'поля требуют'} исправления.
        </InlineError>
      )}
      {serverError && <InlineError>{serverError}</InlineError>}

      <Card as="section" aria-labelledby="form-basics">
        <CardTitle>
          <span id="form-basics">Основное</span>
        </CardTitle>
        <div className={styles.grid}>
          <Select
            label="Игра"
            value={value.gameId}
            options={games.map((g) => ({ value: g.id, label: g.title }))}
            disabled={mode !== 'create'}
            hint={mode === 'create' ? undefined : 'Игру после создания менять нельзя.'}
            error={errors.gameId}
            onChange={(e) => {
              const next = games.find((g) => g.id === e.target.value);
              setValue((prev) => ({ ...prev, gameId: e.target.value, ...defaultsForGame(next) }));
            }}
          />
          <Select
            label="Класс"
            value={value.characterClassId}
            options={options(game?.classes, (c) => c.name)}
            error={errors.characterClassId}
            onChange={(e) => set('characterClassId', e.target.value)}
          />
          <Select
            label="Назначение"
            value={value.purposeId}
            options={options(game?.purposes, (p) => p.name)}
            error={errors.purposeId}
            onChange={(e) => set('purposeId', e.target.value)}
          />
          <Select
            label="Патч"
            value={value.patchId}
            options={options(game?.patches, (p) => p.label)}
            error={errors.patchId}
            onChange={(e) => set('patchId', e.target.value)}
          />
          <Input
            className={styles.full}
            label="Название"
            value={value.title}
            maxLength={LIMITS.title.max}
            placeholder="Например, огненный чародей для эндгейма"
            required
            error={errors.title}
            onChange={(e) => set('title', e.target.value)}
          />
          <TextArea
            className={styles.full}
            label="Краткое описание"
            value={value.description}
            maxLength={LIMITS.description.max}
            hint={`${value.description.length} из ${LIMITS.description.max} символов`}
            error={errors.description}
            onChange={(e) => set('description', e.target.value)}
          />
        </div>
      </Card>

      <Card as="section" aria-labelledby="form-equipment">
        <CardTitle>
          <span id="form-equipment">Снаряжение</span>
        </CardTitle>
        <PairRows
          rows={value.equipment.map((e) => [e.slot, e.item])}
          labels={['Слот', 'Предмет']}
          addLabel="Добавить предмет"
          errorFor={(i) => errors[`equipment.${i}`]}
          listError={errors.equipment}
          onChange={(rows) =>
            set(
              'equipment',
              rows.map(([slot, item]) => ({ slot, item })),
            )
          }
        />
      </Card>

      <Card as="section" aria-labelledby="form-skills">
        <CardTitle>
          <span id="form-skills">Навыки</span>
        </CardTitle>
        <ol className={styles.rows}>
          {value.skills.map((s, i) => (
            <li key={i} className={styles.row}>
              <Input
                label={`Навык ${i + 1}`}
                hideLabel
                placeholder={`Навык ${i + 1}`}
                value={s}
                error={i === 0 ? errors.skills : undefined}
                onChange={(e) =>
                  set(
                    'skills',
                    value.skills.map((x, j) => (j === i ? e.target.value : x)),
                  )
                }
              />
              <Button
                variant="ghost"
                icon={<Trash />}
                aria-label={`Удалить навык ${i + 1}`}
                disabled={value.skills.length === 1}
                onClick={() =>
                  set(
                    'skills',
                    value.skills.filter((_, j) => j !== i),
                  )
                }
              />
            </li>
          ))}
        </ol>
        <Button
          size="sm"
          icon={<Plus />}
          disabled={value.skills.length >= LIMITS.skillsMax}
          onClick={() => set('skills', [...value.skills, ''])}
        >
          Добавить навык
        </Button>
      </Card>

      <Card as="section" aria-labelledby="form-attributes">
        <CardTitle>
          <span id="form-attributes">Характеристики</span>
        </CardTitle>
        <PairRows
          rows={value.attributes.map((a) => [a.name, a.value])}
          labels={['Характеристика', 'Значение']}
          addLabel="Добавить характеристику"
          errorFor={(i) => errors[`attributes.${i}`]}
          listError={errors.attributes}
          onChange={(rows) =>
            set(
              'attributes',
              rows.map(([name, v]) => ({ name, value: v })),
            )
          }
        />
      </Card>

      <Card as="section" aria-labelledby="form-texts">
        <CardTitle>
          <span id="form-texts">Прокачка и стиль игры</span>
        </CardTitle>
        <div className={styles.stack}>
          <TextArea
            label="Порядок прокачки"
            rows={5}
            value={value.progression}
            maxLength={LIMITS.text.max}
            error={errors.progression}
            onChange={(e) => set('progression', e.target.value)}
          />
          <TextArea
            label="Стиль игры"
            rows={4}
            value={value.playstyle}
            maxLength={LIMITS.text.max}
            error={errors.playstyle}
            onChange={(e) => set('playstyle', e.target.value)}
          />
          <Input
            label="Что изменилось"
            hint="Короткая заметка для истории версий."
            value={value.changeNote}
            maxLength={LIMITS.changeNote.max}
            error={errors.changeNote}
            onChange={(e) => set('changeNote', e.target.value)}
          />
        </div>
      </Card>

      <div className={styles.actions}>
        <Button type="submit" variant="primary" loading={submitting}>
          {SUBMIT_LABEL[mode]}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={submitting}>
          Отмена
        </Button>
      </div>
    </form>
  );
}

interface PairRowsProps {
  rows: [string, string][];
  labels: [string, string];
  addLabel: string;
  errorFor: (index: number) => string | undefined;
  listError?: string;
  onChange: (rows: [string, string][]) => void;
}

/** Редактируемый список пар «название — значение». */
function PairRows({ rows, labels, addLabel, errorFor, listError, onChange }: PairRowsProps) {
  const update = (i: number, k: 0 | 1, v: string) =>
    onChange(rows.map((r, j): [string, string] => (j === i ? (k === 0 ? [v, r[1]] : [r[0], v]) : r)));
  return (
    <>
      <ul className={styles.rows}>
        {rows.map((r, i) => {
          const error = errorFor(i);
          return (
            <li key={i} className={styles.pairRow}>
              <Input
                label={`${labels[0]} ${i + 1}`}
                hideLabel
                placeholder={labels[0]}
                value={r[0]}
                error={error && !r[0].trim() ? error : undefined}
                onChange={(e) => update(i, 0, e.target.value)}
              />
              <Input
                label={`${labels[1]} ${i + 1}`}
                hideLabel
                placeholder={labels[1]}
                value={r[1]}
                error={error && r[0].trim() && !r[1].trim() ? error : undefined}
                onChange={(e) => update(i, 1, e.target.value)}
              />
              <Button
                variant="ghost"
                icon={<Trash />}
                aria-label={`Удалить строку ${i + 1}`}
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
              />
            </li>
          );
        })}
      </ul>
      {listError && <InlineError>{listError}</InlineError>}
      <Button
        size="sm"
        icon={<Plus />}
        disabled={rows.length >= LIMITS.rowsMax}
        onClick={() => onChange([...rows, ['', '']])}
      >
        {addLabel}
      </Button>
    </>
  );
}
