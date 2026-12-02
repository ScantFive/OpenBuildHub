// Ключевые сценарии целиком через интерфейс: маршруты, store и моковый API.
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { setSimulateErrors } from '../api/mock/mockApi';
import { renderApp } from './utils';

describe('Сценарии', () => {
  it('гость видит каталог и открывает билд', async () => {
    renderApp('/');
    const list = await screen.findByRole('list', { name: 'Билды' });
    await userEvent.click(within(list).getByRole('link', { name: 'Кровавый рыцарь' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Кровавый рыцарь' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Сделать форк/ })).toBeInTheDocument();
  });

  it('гостя отправляют на вход, после входа он делает форк, и форк появляется в треде с автором оригинала', async () => {
    const { router } = renderApp('/builds/b-bloodknight/fork');

    expect(await screen.findByRole('heading', { name: 'Вход' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Имя пользователя'), 'player');
    await userEvent.type(screen.getByLabelText('Пароль'), 'buildhub123');
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByRole('heading', { name: 'Форк билда' })).toBeInTheDocument();
    const title = screen.getByLabelText('Название');
    await userEvent.clear(title);
    await userEvent.type(title, 'Кровавый рыцарь для PvP');
    await userEvent.selectOptions(screen.getByLabelText('Назначение'), 'g-d4-u1');
    await userEvent.click(screen.getByRole('button', { name: 'Опубликовать форк' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Кровавый рыцарь для PvP' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).not.toBe('/builds/b-bloodknight');
    const sourceLink = screen.getByRole('link', { name: '«Кровавый рыцарь»' });
    expect(sourceLink.closest('p')).toHaveTextContent('Форк билда «Кровавый рыцарь» от Valkar');

    const thread = screen.getByRole('region', { name: 'Тред форков' });
    expect(
      within(thread).getByRole('link', { name: /^Кровавый рыцарь\s*Valkar · оригинал/ }),
    ).toBeInTheDocument();
    expect(within(thread).getByRole('link', { name: /Кровавый рыцарь для PvP/ })).toHaveAttribute(
      'aria-current',
      'page',
    );

    const diff = screen.getByRole('region', { name: 'Изменения относительно источника' });
    expect(within(diff).getByText('Назначение')).toBeInTheDocument();
  });

  it('автор не может редактировать чужой билд и видит предложение сделать форк', async () => {
    localStorage.setItem('buildhub:token', 'mock-token:u-player');
    renderApp('/builds/b-firesorc/edit', {
      preloadedState: {
        auth: {
          user: { id: 'u-player', username: 'player', avatarUrl: null },
          token: 'mock-token:u-player',
          status: 'idle',
          error: null,
          sessionStatus: 'succeeded',
        },
      },
    });
    expect(await screen.findByRole('heading', { name: 'Это чужой билд' })).toBeInTheDocument();
  });

  it('при ошибке сервера показывает сообщение и повторяет загрузку', async () => {
    setSimulateErrors(true);
    renderApp('/');
    const alerts = await screen.findAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Сервис временно недоступен');

    setSimulateErrors(false);
    await userEvent.click(within(alerts[0]).getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('list', { name: 'Игры' })).toBeInTheDocument();
  });

  it('несуществующий адрес показывает страницу 404', async () => {
    renderApp('/такой-страницы-нет');
    expect(await screen.findByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument();
  });
});
