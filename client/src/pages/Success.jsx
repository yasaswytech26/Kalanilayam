import { Link, useLocation } from 'react-router-dom';
import { FaCheckCircle, FaDownload } from 'react-icons/fa';
import { useLanguage } from '../context/LanguageContext';
import { API_BASE } from '../services/api';
import styles from './Success.module.css';

export default function Success() {
  const item = useLocation().state?.registration;
  const { t } = useLanguage();
  if (!item) {
    return (
      <section className="page">
        <h1>No registration found</h1>
        <Link className="button" to="/register">{t('registerNow')}</Link>
      </section>
    );
  }
  const download = () => window.open(`${API_BASE}/registrations/${item.registrationNumber}/pdf`, '_blank');
  return (
    <section className={styles.success}>
      <div className={styles.flower}>✿</div>
      <FaCheckCircle />
      <p className="eyebrow">{t('successEyebrow')}</p>
      <h1>{t('successTitle')}</h1>
      <p>{t('successText')}</p>
      <div className={styles.id}>{item.registrationNumber}</div>
      <div className={styles.actions}>
        <button className="button" onClick={download}><FaDownload /> {t('acknowledgement')}</button>
        <Link className="button secondary" to="/register">{t('another')}</Link>
        <Link className="button secondary" to="/">{t('home')}</Link>
      </div>
    </section>
  );
}
