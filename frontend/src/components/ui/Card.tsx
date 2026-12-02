import type { HTMLAttributes, ReactNode } from 'react';
import styles from './Card.module.css';

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section' | 'li' | 'aside';
  /** Подсветить карточку: например, выбранный элемент или изменённый раздел. */
  highlighted?: boolean;
  /** Плотные внутренние отступы. */
  compact?: boolean;
  interactive?: boolean;
  children: ReactNode;
}

export function Card({
  as: Tag = 'div',
  highlighted,
  compact,
  interactive,
  className,
  children,
  ...rest
}: CardProps) {
  const cls = [
    styles.card,
    highlighted && styles.highlighted,
    compact && styles.compact,
    interactive && styles.interactive,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}

export function CardTitle({ children, as: Tag = 'h2' }: { children: ReactNode; as?: 'h2' | 'h3' }) {
  return <Tag className={styles.title}>{children}</Tag>;
}
