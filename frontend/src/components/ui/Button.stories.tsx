import { GitFork, Plus, Trash } from '@phosphor-icons/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Создать билд' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary', icon: <Plus /> } };
export const Secondary: Story = {
  args: { variant: 'secondary', icon: <GitFork />, children: 'Сделать форк' },
};
export const Ghost: Story = { args: { variant: 'ghost', children: 'Отмена' } };
export const Danger: Story = { args: { variant: 'danger', icon: <Trash />, children: 'Удалить' } };
export const Small: Story = { args: { variant: 'primary', size: 'sm', children: 'Войти' } };
export const Loading: Story = { args: { variant: 'primary', loading: true, children: 'Сохраняем' } };
export const Disabled: Story = { args: { disabled: true, children: 'Недоступно' } };
export const IconOnly: Story = {
  args: { variant: 'ghost', icon: <Trash />, children: undefined, 'aria-label': 'Удалить' },
};

/** Все варианты рядом: удобно сравнивать на одном скриншоте. */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Button variant="primary">Основная</Button>
      <Button variant="secondary">Вторичная</Button>
      <Button variant="ghost">Прозрачная</Button>
      <Button variant="danger">Опасная</Button>
    </div>
  ),
};
