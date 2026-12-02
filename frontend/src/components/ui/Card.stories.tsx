import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card, CardTitle } from './Card';
import { Tag, TagList } from './Tag';

const meta = {
  title: 'UI/Card',
  component: Card,
  args: { children: null },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

const content = (
  <>
    <CardTitle>Снаряжение</CardTitle>
    <p style={{ color: 'var(--text-muted)' }}>Посох Пылающего Ока, Корона Лидии, Амулет Пламени Сердца.</p>
  </>
);

export const Default: Story = { args: { children: content } };
export const Highlighted: Story = { args: { highlighted: true, children: content } };
export const Compact: Story = { args: { compact: true, children: content } };
export const WithTags: Story = {
  args: {
    children: (
      <>
        <CardTitle>Изменения относительно источника</CardTitle>
        <TagList>
          <Tag tone="accent">Назначение</Tag>
          <Tag tone="accent">Навыки</Tag>
          <Tag>Diablo IV</Tag>
        </TagList>
      </>
    ),
  },
};
