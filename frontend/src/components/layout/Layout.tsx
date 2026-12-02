import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { restoreSession, selectSessionStatus } from '../../features/auth/authSlice';
import { Footer } from './Footer';
import { Header } from './Header';
import { Toasts } from './Toasts';
import styles from './Layout.module.css';

export function Layout() {
  const { pathname, hash } = useLocation();
  const dispatch = useAppDispatch();
  const sessionStatus = useAppSelector(selectSessionStatus);

  // при старте проверяем сохранённый токен
  useEffect(() => {
    if (sessionStatus === 'idle') dispatch(restoreSession());
  }, [dispatch, sessionStatus]);

  // новая страница открывается сверху, якорь прокручивает к разделу
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        Перейти к содержимому
      </a>
      <Header />
      <main id="main" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <Toasts />
    </div>
  );
}
