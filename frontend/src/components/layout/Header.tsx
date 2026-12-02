import { GameController, List, Plus, SignIn, SignOut, Star, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout, selectCurrentUser } from '../../features/auth/authSlice';
import { notify } from '../../features/notifications/notificationsSlice';
import { Avatar, Button } from '../ui';
import styles from './Header.module.css';

const NAV = [
  { to: '/', label: 'Каталог', icon: <GameController />, end: true },
  { to: '/favorites', label: 'Избранное', icon: <Star />, end: false },
  { to: '/about', label: 'О проекте', icon: null, end: false },
];

export function Header() {
  const user = useAppSelector(selectCurrentUser);
  const dispatch = useAppDispatch();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // закрываем меню при переходе на другую страницу
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(notify('success', 'Вы вышли из аккаунта.'));
  };

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link to="/" className={styles.logo} aria-label="BuildHub, на главную">
          Build<span>Hub</span>
        </Link>

        <nav aria-label="Основная навигация" className={styles.desktopNav}>
          <ul>
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => (isActive ? styles.active : undefined)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.actions}>
          <Button to="/builds/new" variant="primary" size="sm" icon={<Plus />}>
            <span className={styles.hideXs}>Создать билд</span>
          </Button>
          {user ? (
            <div className={styles.user}>
              <Avatar user={user} size={28} />
              <span className={styles.username}>{user.username}</span>
              <Button
                variant="ghost"
                size="sm"
                icon={<SignOut />}
                aria-label="Выйти"
                onClick={handleLogout}
              />
            </div>
          ) : (
            <Button to="/login" size="sm" icon={<SignIn />} className={styles.loginButton}>
              Войти
            </Button>
          )}
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
            onClick={() => setOpen((v) => !v)}
          >
            <span className={`${styles.toggleIcon} ${open ? styles.toggleHidden : ''}`}>
              <List aria-hidden />
            </span>
            <span className={`${styles.toggleIcon} ${open ? '' : styles.toggleHidden}`}>
              <X aria-hidden />
            </span>
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={`${styles.panel} ${open ? styles.panelOpen : ''}`} inert={!open}>
        <nav aria-label="Мобильная навигация">
          <ul>
            {NAV.map((item, i) => (
              <li key={item.to} style={{ transitionDelay: `${Math.min(i * 60, 400)}ms` }}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => (isActive ? styles.active : undefined)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li style={{ transitionDelay: `${NAV.length * 60}ms` }}>
              {user ? (
                <button type="button" onClick={handleLogout}>
                  Выйти ({user.username})
                </button>
              ) : (
                <NavLink to="/login">Войти</NavLink>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
