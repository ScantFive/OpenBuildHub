import { type FormEvent, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { Button, Card, InlineError, Input } from '../components/ui';
import {
  clearAuthError,
  login,
  register,
  selectAuthError,
  selectAuthStatus,
  selectCurrentUser,
} from '../features/auth/authSlice';
import { notify } from '../features/notifications/notificationsSlice';
import { type FieldErrors, hasErrors, validateCredentials } from '../lib/validation';
import styles from './AuthPage.module.css';

type Mode = 'login' | 'register';

/** Вход и регистрация: одна форма, два режима. */
export function AuthPage({ mode }: { mode: Mode }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector(selectCurrentUser);
  const status = useAppSelector(selectAuthStatus);
  const serverError = useAppSelector(selectAuthError);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch, mode]);

  if (user && status !== 'loading') return <Navigate to={from} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const credentials = { username, password };
    const found = validateCredentials(credentials, mode);
    setErrors(found);
    if (hasErrors(found)) return;
    const result = await dispatch(mode === 'login' ? login(credentials) : register(credentials));
    if (result.meta.requestStatus === 'fulfilled') {
      dispatch(
        notify('success', mode === 'login' ? 'Вы вошли в аккаунт.' : 'Аккаунт создан. Добро пожаловать.'),
      );
      navigate(from, { replace: true });
    }
  };

  const fieldErrors = { ...serverError?.fieldErrors, ...errors };
  const isLogin = mode === 'login';

  return (
    <div className={styles.wrap}>
      <Card className={styles.card}>
        <h1 className={styles.title}>{isLogin ? 'Вход' : 'Регистрация'}</h1>
        <p className={styles.lead}>
          {isLogin
            ? 'Войдите, чтобы публиковать билды, делать форки и сохранять избранное.'
            : 'Аккаунт нужен, чтобы публиковать билды и делать форки. Имя увидят другие игроки.'}
        </p>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {serverError && !serverError.fieldErrors && <InlineError>{serverError.message}</InlineError>}
          <Input
            label="Имя пользователя"
            autoComplete="username"
            value={username}
            hint={isLogin ? undefined : 'От 3 до 24 символов: латиница, цифры, знак подчёркивания.'}
            error={fieldErrors.username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <Input
            label="Пароль"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password}
            hint={isLogin ? undefined : 'Не короче 8 символов.'}
            error={fieldErrors.password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" block loading={status === 'loading'}>
            {isLogin ? 'Войти' : 'Создать аккаунт'}
          </Button>
        </form>
        <p className={styles.switch}>
          {isLogin ? (
            <>
              Нет аккаунта?{' '}
              <Link to="/register" state={location.state}>
                Зарегистрируйтесь
              </Link>
            </>
          ) : (
            <>
              Уже есть аккаунт?{' '}
              <Link to="/login" state={location.state}>
                Войдите
              </Link>
            </>
          )}
        </p>
        {isLogin && (
          <p className={styles.demo}>
            Демо: <code>player</code> / <code>buildhub123</code>
          </p>
        )}
      </Card>
    </div>
  );
}
