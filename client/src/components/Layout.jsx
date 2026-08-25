import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FaFacebookF, FaInstagram, FaYoutube, FaWhatsapp, FaArrowRight, FaPhoneAlt, FaEnvelope, FaMapMarkerAlt } from 'react-icons/fa';
import { useLanguage } from '../context/LanguageContext';
import { event } from '../data/event';
import emblem from '../assets/emblem.png';
import AlertModal from './AlertModal';
import styles from './Layout.module.css';

const BrandText = () => <span className={styles.brand}>
  <img className={styles.emblem} src={emblem} alt="Kalanilayam emblem" />
  <span className={styles.brandText}>
    <span className={styles.brandTe}>కళానిలయం</span>
    <strong className={styles.brandName}>KALANILAYAM</strong>
    <span className={styles.brandTag}>CULTURE • TRADITION • GRACE</span>
  </span>
</span>;

export default function Layout({ children }) {
  const { t } = useLanguage();
  const year = new Date().getFullYear();
  const [closedNotice, setClosedNotice] = useState(false);
  return <>
    <header className={styles.header}>
      <Link className={styles.brandLink} to="/"><BrandText /></Link>
      <nav className={styles.nav}>
        <NavLink to="/">{t('home')}</NavLink>
        <NavLink to="/events">{t('event')}s</NavLink>
        <NavLink to="/contact">Contact Us</NavLink>
      </nav>
      <div className={styles.actions}>
        <button className={styles.register} onClick={() => setClosedNotice(true)}>{t('registerNow')} <FaArrowRight /></button>
      </div>
    </header>
    <main>{children}</main>
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
      <div className={styles.fBrand}>
        <BrandText />
        <p>Let’s celebrate the art that connects hearts and inspires generations.</p>
        <div className={styles.social}>
          <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook"><FaFacebookF /></a>
          <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><FaInstagram /></a>
          <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube"><FaYoutube /></a>
          <a href="https://wa.me/917893604640" target="_blank" rel="noreferrer" aria-label="WhatsApp"><FaWhatsapp /></a>
        </div>
      </div>
      <div className={styles.fLinks}>
        <h4>Quick Links</h4>
        <Link to="/">Home</Link>
        <Link to="/events">Events</Link>
        <Link to="/contact">Contact Us</Link>
        <Link to="/admin/login">Admin</Link>
      </div>
      <div className={styles.fContact}>
        <h4>Contact Us</h4>
        <a href={`tel:+${event.whatsappNumber}`}><FaPhoneAlt /> {event.contactName} · {event.contactPhone}</a>
        <a href={`mailto:${event.email}`}><FaEnvelope /> {event.email}</a>
        <span><FaMapMarkerAlt /> {event.locationLabel}</span>
      </div>
      </div>
      <div className={styles.copyright}><small>© {year} Kalanilayam. All Rights Reserved.</small></div>
    </footer>
    <AlertModal open={closedNotice} title="Registrations Closed" message={`Registrations are closed. Please contact the admin at ${event.contactPhone} or ${event.email} for assistance.`} onClose={() => setClosedNotice(false)} />
  </>;
}
