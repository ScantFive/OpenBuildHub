import { ArrowClockwise, WarningCircle } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import styles from './StateMessage.module.css';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Пустой результат: объясняет, почему пусто, и предлагает следующий шаг. */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.box}>
      <span className={styles.icon} aria-hidden>
        {icon}
      </span>
      <h2 className={styles.title}>{title}</h2>
      {description && <p className={styles.text}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}

/** Ошибка загрузки: что случилось и как повторить. */
export function ErrorState({
  title = 'Не удалось загрузить данные',
  message,
  onRetry,
  action,
}: ErrorStateProps) {
  return (
    <div className={`${styles.box} ${styles.error}`} role="alert">
      <span className={styles.icon} aria-hidden>
        <WarningCircle weight="duotone" />
      </span>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.text}>{message}</p>
      <div className={styles.action}>
        {onRetry && (
          <Button icon={<ArrowClockwise />} onClick={onRetry}>
            Повторить
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}

/** Ошибка внутри формы или блока, без большой карточки. */
export function InlineError({ children }: { children: ReactNode }) {
  return (
    <p className={styles.inline} role="alert">
      <WarningCircle aria-hidden weight="bold" />
      <span>{children}</span>
    </p>
  );
}
