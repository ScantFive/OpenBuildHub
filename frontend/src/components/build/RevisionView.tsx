import { useId } from 'react';
import type { BuildRevision } from '../../entities/types';
import type { ContentField } from '../../lib/buildDiff';
import { Card, CardTitle } from '../ui';
import styles from './RevisionView.module.css';

interface RevisionViewProps {
  revision: BuildRevision;
  /** Разделы, изменённые относительно источника форка: подсвечиваются. */
  changed?: ReadonlySet<ContentField>;
}

function Section({
  title,
  changed,
  children,
}: {
  title: string;
  changed: boolean;
  children: React.ReactNode;
}) {
  const titleId = useId();
  return (
    <Card as="section" highlighted={changed} className={styles.section} aria-labelledby={titleId}>
      <CardTitle>
        <span id={titleId}>{title}</span>
        {changed && <span className={styles.badge}>изменено</span>}
      </CardTitle>
      {children}
    </Card>
  );
}

/** Содержимое ревизии: снаряжение, навыки, характеристики, прокачка, стиль игры. */
export function RevisionView({ revision: r, changed = new Set() }: RevisionViewProps) {
  return (
    <div className={styles.grid}>
      <Section title="Снаряжение" changed={changed.has('equipment')}>
        {r.equipment.length ? (
          <dl className={styles.kv}>
            {r.equipment.map((e, i) => (
              <div key={i}>
                <dt>{e.slot}</dt>
                <dd>{e.item}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={styles.muted}>Автор не указал снаряжение.</p>
        )}
      </Section>

      <Section title="Навыки" changed={changed.has('skills')}>
        <ol className={styles.skills}>
          {r.skills.map((s, i) => (
            <li key={i}>
              <span className={styles.num} aria-hidden>
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Характеристики" changed={changed.has('attributes')}>
        {r.attributes.length ? (
          <dl className={styles.kv}>
            {r.attributes.map((a, i) => (
              <div key={i}>
                <dt>{a.name}</dt>
                <dd>{a.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={styles.muted}>Автор не указал характеристики.</p>
        )}
      </Section>

      <Section title="Прокачка" changed={changed.has('progression')}>
        <p className={styles.pre}>{r.progression || 'Автор не описал порядок прокачки.'}</p>
      </Section>

      <Section title="Стиль игры" changed={changed.has('playstyle')}>
        <p className={styles.pre}>{r.playstyle || 'Автор не описал стиль игры.'}</p>
      </Section>
    </div>
  );
}
