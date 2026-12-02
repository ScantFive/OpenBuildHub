import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input, Select, TextArea } from './Field';

const meta = {
  title: 'UI/Input',
  component: Input,
  args: { label: 'Название', placeholder: 'Например, огненный чародей' },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = { args: { defaultValue: 'Огненный чародей' } };
export const WithHint: Story = { args: { label: 'Пароль', type: 'password', hint: 'Не короче 8 символов.' } };
export const WithError: Story = { args: { defaultValue: 'аб', error: 'Название не короче 3 символов.' } };
export const Disabled: Story = {
  args: { defaultValue: 'Diablo IV', disabled: true, hint: 'Игру после создания менять нельзя.' },
};

export const SelectField: Story = {
  render: () => (
    <Select
      label="Класс"
      placeholder="Все классы"
      options={[
        { value: 'c0', label: 'Чародей' },
        { value: 'c1', label: 'Рыцарь смерти' },
      ]}
    />
  ),
};

export const TextAreaWithError: Story = {
  render: () => (
    <TextArea label="Краткое описание" defaultValue="" error="Описание не длиннее 300 символов." />
  ),
};
