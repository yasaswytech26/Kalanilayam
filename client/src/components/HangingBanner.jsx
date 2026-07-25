import emblem from '../assets/emblem.png';
import styles from './HangingBanner.module.css';

export default function HangingBanner({ side = 'left' }) {
  return <div className={`${styles.banner} ${side === 'right' ? styles.right : ''}`} aria-hidden="true">
    <div className={styles.rod} />
    <span className={styles.rope} style={{ left: '28%' }} />
    <span className={styles.rope} style={{ left: '72%' }} />
    <div className={styles.medallion}><img src={emblem} alt="" /></div>
    <div className={styles.body}>
      <div className={styles.pattern} />
      <span className={styles.vText}>కళానిలయం • KALANILAYAM</span>
    </div>
    <div className={styles.tassel}><span /><i /></div>
  </div>;
}
