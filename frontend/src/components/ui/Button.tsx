import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  /** Растянуть на всю ширину контейнера. */
  block?: boolean;
  children?: ReactNode;
  className?: string;
}

type AsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
    to?: undefined;
    href?: undefined;
    loading?: boolean;
  };

type AsLink = CommonProps & { to: string; href?: undefined; loading?: undefined; 'aria-label'?: string };

/** Ссылка на страницу вне SPA, например на статический лендинг. */
type AsAnchor = CommonProps & { href: string; to?: undefined; loading?: undefined; 'aria-label'?: string };

export type ButtonProps = AsButton | AsLink | AsAnchor;

function classes({ variant = 'secondary', size = 'md', block, className }: CommonProps, iconOnly: boolean) {
  return [
    styles.button,
    styles[variant],
    styles[size],
    block && styles.block,
    iconOnly && styles.iconOnly,
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

/** Кнопка или ссылка в виде кнопки. При loading блокируется и показывает индикатор. */
export function Button(props: ButtonProps) {
  const iconOnly = Boolean(props.icon && !props.children);
  const content = (
    <>
      {props.icon && (
        <span className={styles.icon} aria-hidden>
          {props.icon}
        </span>
      )}
      {props.children && <span>{props.children}</span>}
    </>
  );

  if (props.to !== undefined) {
    return (
      <Link to={props.to} className={classes(props, iconOnly)} aria-label={props['aria-label']}>
        {content}
      </Link>
    );
  }

  if (props.href !== undefined) {
    return (
      <a href={props.href} className={classes(props, iconOnly)} aria-label={props['aria-label']}>
        {content}
      </a>
    );
  }

  const {
    variant: _v,
    size: _s,
    icon: _i,
    block: _b,
    loading,
    className: _c,
    children: _ch,
    href: _h,
    type = 'button',
    disabled,
    ...rest
  } = props;
  return (
    <button
      {...rest}
      type={type}
      className={classes(props, iconOnly)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <span className={styles.spinner} aria-hidden />}
      {content}
    </button>
  );
}
