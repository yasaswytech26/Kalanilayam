import { useEffect } from 'react';
import { FaTrashAlt } from 'react-icons/fa';
import styles from './ConfirmModal.module.css';

/**
 * In-page confirmation modal for destructive admin actions.
 */
export default function ConfirmModal({
  open,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = e => e.key === 'Escape' && !loading && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className={styles.overlay} onClick={() => !loading && onCancel()}>
      <div className={styles.card} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className={styles.icon}><FaTrashAlt /></div>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.cancelBtn} disabled={loading} onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className={styles.confirmBtn} disabled={loading} onClick={onConfirm}>
            {loading ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
