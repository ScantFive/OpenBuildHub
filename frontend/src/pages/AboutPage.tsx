import { ArrowSquareOut, GitFork, Lightning, ShieldCheck } from '@phosphor-icons/react';
import { useState } from 'react';
import { isSimulatingErrors, resetMockDatabase, setSimulateErrors } from '../api/mock/mockApi';
import { useAppDispatch } from '../app/hooks';
import { LANDING_URL } from '../components/layout/Footer';
import { PageHeader } from '../components/layout/PageHeader';
import { Button, Card, CardTitle } from '../components/ui';
import { logout } from '../features/auth/authSlice';
import { invalidateGames } from '../features/games/gamesSlice';
import { notify } from '../features/notifications/notificationsSlice';
import styles from './AboutPage.module.css';

const FEATURES = [
  {
    icon: <GitFork />,
    title: 'Форк с сохранением авторства',
    text: 'Любой билд можно скопировать, изменить и опубликовать в том же треде. Оригинал не меняется, его автор указан в каждом форке.',
  },
  {
    icon: <Lightning />,
    title: 'Версии под патчи',
    text: 'Каждая правка автора создаёт новую версию с заметкой. Старые версии остаются в истории.',
  },
  {
    icon: <ShieldCheck />,
    title: 'Права автора',
    text: 'Редактировать и удалять билд может только автор. Билд с форками удалить нельзя, чтобы не потерять ссылку на оригинал.',
  },
];

export function AboutPage() {
  const dispatch = useAppDispatch();
  const [simulate, setSimulate] = useState(isSimulatingErrors);

  return (
    <>
      <PageHeader
        title="О проекте"
        description="BuildHub помогает игрокам публиковать сборки персонажей и развивать их вместе."
        actions={
          <Button icon={<ArrowSquareOut />} href={LANDING_URL}>
            Открыть лендинг
          </Button>
        }
      />

      <ul className={styles.features}>
        {FEATURES.map((f) => (
          <li key={f.title}>
            <Card className={styles.feature}>
              <span className={styles.icon} aria-hidden>
                {f.icon}
              </span>
              <h2 className={styles.featureTitle}>{f.title}</h2>
              <p className={styles.muted}>{f.text}</p>
            </Card>
          </li>
        ))}
      </ul>

      <div className={styles.columns}>
        <Card as="section" aria-labelledby="demo-title">
          <CardTitle>
            <span id="demo-title">Демо-режим</span>
          </CardTitle>
          <p className={styles.muted}>
            Это frontend MVP: данные хранятся в браузере (localStorage), а сервер имитируется с задержкой
            сети. Демо-аккаунты: <code>player</code>, <code>Neroth</code>, <code>Mira</code> и другие, пароль
            у всех <code>buildhub123</code>.
          </p>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={simulate}
              onChange={(e) => {
                setSimulateErrors(e.target.checked);
                setSimulate(e.target.checked);
              }}
            />
            Имитировать ошибку сервера
          </label>
          <p className={styles.hint}>
            Пока переключатель включён, все запросы завершаются ошибкой 503: так можно посмотреть состояния
            ошибок.
          </p>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              resetMockDatabase();
              dispatch(logout());
              dispatch(invalidateGames());
              dispatch(notify('success', 'Демо-данные восстановлены.'));
            }}
          >
            Сбросить демо-данные
          </Button>
        </Card>

        <Card as="section" aria-labelledby="privacy">
          <CardTitle>
            <span id="privacy">Конфиденциальность</span>
          </CardTitle>
          <p className={styles.muted}>
            В демо-версии всё, что вы вводите, остаётся в этом браузере и никуда не отправляется. Мы не
            используем cookies и сторонние счётчики.
          </p>
          <h3 id="terms" className={styles.subTitle}>
            Правила
          </h3>
          <p className={styles.muted}>
            Публикуя билд, вы разрешаете другим игрокам делать его форки. Авторство оригинала сохраняется в
            каждом форке. Названия игр принадлежат их правообладателям.
          </p>
        </Card>
      </div>
    </>
  );
}
