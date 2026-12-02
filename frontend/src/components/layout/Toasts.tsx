import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import {
  dismiss,
  type Notification,
  selectNotifications,
} from '../../features/notifications/notificationsSlice';
import styles from './Toasts.module.css';

function Toast({ item }: { item: Notification }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const t = setTimeout(() => dispatch(dismiss(item.id)), item.kind === 'error' ? 7000 : 4000);
    return () => clearTimeout(t);
  }, [dispatch, item]);
  return (
    <li className={`${styles.toast} ${styles[item.kind]}`}>
      {item.kind === 'success' ? (
        <CheckCircle aria-hidden weight="fill" />
      ) : (
        <WarningCircle aria-hidden weight="fill" />
      )}
      <span>{item.message}</span>
      <button type="button" aria-label="Закрыть уведомление" onClick={() => dispatch(dismiss(item.id))}>
        <X aria-hidden />
      </button>
    </li>
  );
}

/** Короткие уведомления об успехе и ошибках действий. */
export function Toasts() {
  const items = useAppSelector(selectNotifications);
  return (
    <ul className={styles.region} aria-live="polite" aria-label="Уведомления">
      {items.map((n) => (
        <Toast key={n.id} item={n} />
      ))}
    </ul>
  );
}
