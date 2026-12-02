import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { seedDatabase } from '../../api/mock/seed';
import * as db from '../../api/mock/mockDb';
import { renderWithProviders } from '../../test/utils';
import { BuildCard } from './BuildCard';
import { BuildForm, emptyBuildInput } from './BuildForm';
import { BuildGrid } from './BuildGrid';

const data = seedDatabase();
const games = db.gamesWithRefs(data);
const gameMap = Object.fromEntries(games.map((g) => [g.id, g]));
const fork = db.summaryOf(
  data,
  data.builds.find((b) => b.id === 'b-firesorc-pvp')!,
  null,
);

describe('BuildCard', () => {
  it('показывает автора, источник форка и названия справочников', () => {
    renderWithProviders(<BuildCard build={fork} game={gameMap[fork.gameId]} />);
    const card = screen.getByRole('article', { name: 'Огненный чародей (PvP)' });
    expect(within(card).getByText('Mira')).toBeInTheDocument();
    expect(within(card).getByText(/форк от Neroth/)).toBeInTheDocument();
    expect(within(card).getByText('Чародей')).toBeInTheDocument();
    expect(within(card).getByText('PvP')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Огненный чародей (PvP)' })).toHaveAttribute(
      'href',
      '/builds/b-firesorc-pvp',
    );
  });

  it('кнопка избранного сообщает своё состояние', async () => {
    const onToggle = vi.fn();
    renderWithProviders(
      <BuildCard
        build={{ ...fork, isFavorite: true }}
        game={gameMap[fork.gameId]}
        onToggleFavorite={onToggle}
      />,
    );
    const star = screen.getByRole('button', { name: /Убрать из избранного/ });
    expect(star).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(star);
    expect(onToggle).toHaveBeenCalledWith(expect.objectContaining({ id: 'b-firesorc-pvp' }));
  });
});

describe('BuildGrid', () => {
  const common = { games: gameMap, label: 'Билды', empty: <p>Пусто</p> };

  it('при первой загрузке показывает скелетоны', () => {
    renderWithProviders(<BuildGrid {...common} items={[]} status="loading" />);
    expect(screen.getByLabelText('Билды: загрузка')).toHaveAttribute('aria-busy', 'true');
  });

  it('показывает ошибку с повтором и пустое состояние', () => {
    const { rerender } = renderWithProviders(
      <BuildGrid {...common} items={[]} status="failed" errorMessage="Сервис недоступен." />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Сервис недоступен.');
    rerender(<BuildGrid {...common} items={[]} status="succeeded" />);
    expect(screen.getByText('Пусто')).toBeInTheDocument();
  });

  it('выводит карточки списком', () => {
    renderWithProviders(<BuildGrid {...common} items={[fork]} status="succeeded" />);
    expect(within(screen.getByRole('list', { name: 'Билды' })).getAllByRole('article')).toHaveLength(1);
  });
});

describe('BuildForm', () => {
  const d4 = games.find((g) => g.slug === 'diablo-4')!;

  it('не отправляет пустую форму и подсвечивает поля с ошибками', async () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BuildForm
        mode="create"
        games={games}
        initial={emptyBuildInput(d4)}
        submitting={false}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Опубликовать билд' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Название')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Проверьте форму/)).toBeInTheDocument();
  });

  it('отправляет нормализованные данные', async () => {
    const onSubmit = vi.fn();
    renderWithProviders(
      <BuildForm
        mode="create"
        games={games}
        initial={emptyBuildInput(d4)}
        submitting={false}
        onSubmit={onSubmit}
        onCancel={() => {}}
      />,
    );
    await userEvent.type(screen.getByLabelText('Название'), '  Ледяной чародей  ');
    await userEvent.type(screen.getByLabelText('Навык 1'), 'Ледяная стрела');
    await userEvent.click(screen.getByRole('button', { name: 'Добавить навык' }));
    await userEvent.click(screen.getByRole('button', { name: 'Опубликовать билд' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const sent = onSubmit.mock.calls[0][0];
    expect(sent.title).toBe('Ледяной чародей');
    expect(sent.skills).toEqual(['Ледяная стрела']);
    expect(sent.equipment).toEqual([]);
    expect(sent.gameId).toBe(d4.id);
  });

  it('при смене игры подставляет её справочники', async () => {
    renderWithProviders(
      <BuildForm
        mode="create"
        games={games}
        initial={emptyBuildInput(d4)}
        submitting={false}
        onSubmit={() => {}}
        onCancel={() => {}}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText('Игра'), 'g-er');
    expect(
      within(screen.getByLabelText('Класс'))
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toContain('Самурай');
  });

  it('в режиме форка игру менять нельзя', () => {
    renderWithProviders(
      <BuildForm
        mode="fork"
        games={games}
        initial={emptyBuildInput(d4)}
        submitting={false}
        onSubmit={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText('Игра')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Опубликовать форк' })).toBeInTheDocument();
  });
});
