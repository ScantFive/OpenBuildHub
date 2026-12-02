import { Link } from 'react-router-dom';
import type { ThreadNode } from '../../entities/types';
import { Avatar } from '../ui';
import styles from './ThreadTree.module.css';

interface ThreadTreeProps {
  node: ThreadNode;
  currentId: string;
  isRoot?: boolean;
}

/** Дерево форков от оригинала. Текущий билд отмечен aria-current. */
export function ThreadTree({ node, currentId, isRoot = true }: ThreadTreeProps) {
  const current = node.id === currentId;
  return (
    <ul className={isRoot ? styles.tree : styles.children}>
      <li>
        <Link
          to={`/builds/${node.id}`}
          className={`${styles.item} ${current ? styles.current : ''}`}
          aria-current={current ? 'page' : undefined}
        >
          <Avatar user={node.author} size={24} />
          <span className={styles.text}>
            <span className={styles.title}>{node.title}</span>
            <span className={styles.meta}>
              {node.author.username}
              {isRoot && ' · оригинал'}
            </span>
          </span>
        </Link>
        {node.children.map((child) => (
          <ThreadTree key={child.id} node={child} currentId={currentId} isRoot={false} />
        ))}
      </li>
    </ul>
  );
}
