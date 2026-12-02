import type { ReactNode } from 'react';
import styles from './Tag.module.css';

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'accent' }) {
  return <span className={`${styles.tag} ${tone === 'accent' ? styles.accent : ''}`}>{children}</span>;
}

export function TagList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className={styles.list} aria-label={label} role={label ? 'list' : undefined}>
      {children}
    </div>
  );
}
