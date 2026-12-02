import { Sword } from '@phosphor-icons/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { EmptyState, ErrorState, InlineError } from './StateMessage';

const meta = {
  title: 'UI/States',
  component: EmptyState,
  args: { icon: <Sword />, title: 'Пока здесь пусто' },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: {
    description: 'Опубликуйте первый билд, и он появится в каталоге.',
    action: <Button variant="primary">Создать билд</Button>,
  },
};

export const Error: Story = {
  render: () => (
    <ErrorState message="Сервис временно недоступен. Повторите попытку через минуту." onRetry={() => {}} />
  ),
};

export const Inline: Story = {
  render: () => <InlineError>У билда есть форки, поэтому удалить его нельзя.</InlineError>,
};
