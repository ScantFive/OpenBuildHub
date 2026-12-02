import type { User } from '../../entities/types';
import styles from './Avatar.module.css';

const PALETTE = ['#b5483d', '#8a5cad', '#3f7cb8', '#a8862b', '#2f8f7f', '#b86a2e', '#4f8f3f', '#b04878'];

export function colorFor(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(h) % PALETTE.length];
}

/** Аватар пользователя: картинка, если есть, иначе первая буква на цветном фоне. */
export function Avatar({ user, size = 24 }: { user: Pick<User, 'username' | 'avatarUrl'>; size?: number }) {
  if (user.avatarUrl) {
    return <img className={styles.avatar} src={user.avatarUrl} width={size} height={size} alt="" />;
  }
  return (
    <span
      className={styles.avatar}
      style={{ width: size, height: size, background: colorFor(user.username), fontSize: size * 0.45 }}
      aria-hidden
    >
      {user.username.slice(0, 1).toUpperCase()}
    </span>
  );
}
