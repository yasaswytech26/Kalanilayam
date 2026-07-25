import { useEffect } from 'react';
import { FaExclamationCircle } from 'react-icons/fa';
import styles from './AlertModal.module.css';

export default function AlertModal({ open, title = 'Notice', message, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return <div className={styles.overlay} onClick={onClose}>
    <div className={styles.card} onClick={e => e.stopPropagation()}>
      <div className={styles.icon}><FaExclamationCircle /></div>
      <h3>{title}</h3>
      <p>{message}</p>
      <button className="button" onClick={onClose}>OK</button>
    </div>
  </div>;
}
