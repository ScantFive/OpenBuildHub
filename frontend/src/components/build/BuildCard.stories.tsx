import type { Meta, StoryObj } from '@storybook/react-vite';
import { gamesWithRefs, summaryOf } from '../../api/mock/mockDb';
import { seedDatabase } from '../../api/mock/seed';
import { BuildCard, BuildCardSkeleton } from './BuildCard';
import { BuildGrid } from './BuildGrid';

// фиксированные даты, чтобы скриншоты не зависели от текущего дня
const data = seedDatabase();
const games = Object.fromEntries(gamesWithRefs(data).map((g) => [g.id, g]));
const at = (id: string) => {
  const s = summaryOf(
    data,
    data.builds.find((b) => b.id === id)!,
    null,
  );
  return { ...s, updatedAt: new Date(Date.now() - 3 * 86_400_000).toISOString() };
};
const original = at('b-firesorc');
const fork = at('b-firesorc-pvp');

const meta = {
  title: 'Build/BuildCard',
  component: BuildCard,
  args: { build: original, game: games[original.gameId], onToggleFavorite: () => {} },
} satisfies Meta<typeof BuildCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Original: Story = {};
export const Fork: Story = { args: { build: fork } };
export const Favorite: Story = { args: { build: { ...original, isFavorite: true, favoriteCount: 5 } } };
export const WithoutGameTag: Story = { args: { showGame: false } };
export const Loading: Story = { render: () => <BuildCardSkeleton /> };

export const GridEmpty: Story = {
  render: () => (
    <BuildGrid
      label="Билды"
      items={[]}
      status="succeeded"
      games={games}
      empty={<p style={{ color: 'var(--text-muted)' }}>Ничего не нашлось.</p>}
    />
  ),
};
export const GridError: Story = {
  render: () => (
    <BuildGrid
      label="Билды"
      items={[]}
      status="failed"
      errorMessage="Сервис временно недоступен."
      games={games}
      empty={null}
      onRetry={() => {}}
    />
  ),
};
