import { useEffect, useState } from 'react';
import { FaArrowRight, FaCalendarAlt, FaMapMarkerAlt, FaUsers, FaTrophy, FaCertificate, FaMedal } from 'react-icons/fa';
import natyam from '../assets/natyam.png';
import poster from '../assets/featured_event_poster.png';
import { event } from '../data/event';
import AlertModal from '../components/AlertModal';
import styles from './Home.module.css';

const eventDate = new Date(event.date);
const remaining = () => { const diff = Math.max(0, eventDate - new Date()); return { days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) % 24, minutes: Math.floor(diff / 60000) % 60, seconds: Math.floor(diff / 1000) % 60 }; };
const awardIcons = [FaMedal, FaCertificate, FaTrophy];

export default function Home(){
  const [time, setTime] = useState(remaining);
  const [closedNotice, setClosedNotice] = useState(false);
  useEffect(() => { const id = setInterval(() => setTime(remaining()), 1000); return () => clearInterval(id); }, []);
  const pad = n => String(n).padStart(2, '0');
  const units = [['days', time.days], ['hours', pad(time.hours)], ['minutes', pad(time.minutes)], ['seconds', pad(time.seconds)]];
  return <>
    <section className={styles.hero}>
      <div className={styles.heroText}>
        <p className={styles.eyebrow}>✦ A Celebration of Classical Heritage</p>
        <h1>Where Culture Lives</h1>
        <h2>Through Dance <span className={styles.amp}>and</span> Music</h2>
        <span className={styles.divider} />
        <p className={styles.lead}>Kalanilayam is a cultural platform dedicated to preserving Indian classical arts through prestigious dance and music events, empowering Gurus, nurturing young talent, and inspiring future generations.</p>
      </div>
      <div className={styles.heroArt}><img src={natyam} alt="Bharatanatyam dancer" /></div>
    </section>

    <section className={styles.featured} id="about">
      <h3 className={styles.secTitle}><span>Featured Event</span></h3>
      <div className={styles.card}>
        <img className={styles.poster} src={poster} alt={`${event.title} poster`} />
        <div className={styles.cardBody}>
          <h4>{event.title}</h4>
          <div className={styles.meta}>
            <span><FaCalendarAlt /> {event.dateLabel}</span>
            <span><FaMapMarkerAlt /> {event.venue}</span>
            <span><FaUsers /> {event.categoriesLabel}</span>
          </div>
          <p>{event.description}</p>
          <button className="button" onClick={() => setClosedNotice(true)}>Register Now <FaArrowRight /></button>
        </div>
        <div className={styles.awards}>
          {event.awards.map((a, i) => { const Icon = awardIcons[i] || FaMedal; return <div key={a.title}><Icon /><div><b>{a.title}</b><span>{a.note}</span></div></div>; })}
        </div>
      </div>
      <div className={styles.countdown}>
        <div className={styles.cdDate}><FaCalendarAlt /><div><small>Competition Date</small><b>{event.dateLabel}</b></div></div>
        <div className={styles.cdUnits}>{units.map(([label, val]) => <div key={label}><b>{val}</b><span>{label}</span></div>)}</div>
      </div>
    </section>
    <AlertModal open={closedNotice} title="Registrations Closed" message={`Registrations are closed. Please contact the admin at ${event.contactPhone} or ${event.email} for assistance.`} onClose={() => setClosedNotice(false)} />
  </>;
}
