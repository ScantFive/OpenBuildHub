import type { CSSProperties } from 'react';
import styles from './Skeleton.module.css';

/** Блок-заглушка формы будущего содержимого. Скрыт от скринридеров. */
export function Skeleton({
  width,
  height = 16,
  radius,
  style,
}: {
  width?: number | string;
  height?: number | string;
  radius?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={styles.skeleton} style={{ width, height, borderRadius: radius, ...style }} aria-hidden />
  );
}
