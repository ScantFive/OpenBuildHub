import type { ReactNode } from 'react';
import styles from './PageHeader.module.css';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Градиентный заголовок: только для главной страницы. */
  hero?: boolean;
  before?: ReactNode;
}

export function PageHeader({ title, description, actions, hero, before }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      {before}
      <div className={styles.row}>
        <div className={styles.text}>
          <h1 className={hero ? styles.hero : styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </header>
  );
}
