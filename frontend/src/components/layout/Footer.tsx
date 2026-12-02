import { Link } from 'react-router-dom';
import styles from './Footer.module.css';

export const LANDING_URL = `${import.meta.env.BASE_URL}landing/index.html`;

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.brand}>
          Build<span>Hub</span>
        </p>
        <nav aria-label="Ссылки в подвале">
          <ul className={styles.links}>
            <li>
              <a href={LANDING_URL}>Лендинг проекта</a>
            </li>
            <li>
              <Link to="/about">О проекте</Link>
            </li>
            <li>
              <Link to="/about#privacy">Конфиденциальность</Link>
            </li>
            <li>
              <Link to="/about#terms">Правила</Link>
            </li>
          </ul>
        </nav>
        <p className={styles.note}>Учебный проект. Названия игр принадлежат их правообладателям.</p>
      </div>
    </footer>
  );
}
