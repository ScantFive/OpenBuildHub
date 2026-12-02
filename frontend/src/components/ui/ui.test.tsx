import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { Input, Select } from './Field';
import { EmptyState, ErrorState } from './StateMessage';

describe('Button', () => {
  it('вызывает onClick и блокируется во время загрузки', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Сохранить</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button onClick={onClick} loading>
        Сохранить
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Сохранить' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('с prop to рендерит ссылку роутера', () => {
    render(
      <MemoryRouter>
        <Button to="/builds/new">Создать билд</Button>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Создать билд' })).toHaveAttribute('href', '/builds/new');
  });
});

describe('Input и Select', () => {
  it('связывают подпись и ошибку с полем', () => {
    render(<Input label="Название" error="Укажите название." value="" onChange={() => {}} />);
    const input = screen.getByLabelText('Название');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Укажите название.');
  });

  it('показывает подсказку, пока нет ошибки', () => {
    render(<Input label="Пароль" hint="Не короче 8 символов." />);
    expect(screen.getByLabelText('Пароль')).toHaveAccessibleDescription('Не короче 8 символов.');
  });

  it('Select выводит пустой вариант и опции', () => {
    render(<Select label="Класс" placeholder="Все классы" options={[{ value: 'c1', label: 'Маг' }]} />);
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Все классы', 'Маг']);
  });
});

describe('Состояния', () => {
  it('ErrorState объявляется как alert и повторяет запрос', async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Сервис недоступен." onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Сервис недоступен.');
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('EmptyState показывает заголовок и действие', () => {
    render(<EmptyState icon={null} title="Пусто" action={<button>Создать</button>} />);
    expect(screen.getByRole('heading', { name: 'Пусто' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Создать' })).toBeInTheDocument();
  });
});
