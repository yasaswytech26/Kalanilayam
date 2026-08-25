import { useState } from 'react';
import { FaCalendarAlt, FaMapMarkerAlt, FaClipboardList, FaTrophy, FaCertificate, FaMedal, FaArrowRight } from 'react-icons/fa';
import { event } from '../data/event';
import AlertModal from '../components/AlertModal';
import styles from './Events.module.css';

const awardIcons = [FaMedal, FaCertificate, FaTrophy];

export default function Events(){
  const [closedNotice, setClosedNotice] = useState(false);
  return <section className={styles.page}>
    <header className={styles.head}>
      <p className="eyebrow">Featured Event</p>
      <h1>{event.title}</h1>
      <p className={styles.tagline}>{event.tagline}</p>
    </header>

    <div className={styles.highlights}>
      <div><FaCalendarAlt /><div><small>Date</small><b>{event.dayLabel}</b></div></div>
      <div><FaMapMarkerAlt /><div><small>Venue</small><b>{event.venue}</b></div></div>
      <div><FaClipboardList /><div><small>Registration</small><b>{event.registrationOpens} – {event.registrationCloses}</b></div></div>
    </div>

    <div className={styles.grid}>
      <article>
        <h3>Categories</h3>
        <ul className={styles.list}>
          {event.categories.map(c => <li key={c.name}><b>{c.name}</b><span>{c.age}</span></li>)}
        </ul>
        <h3>Registration Fees</h3>
        <ul className={styles.list}>
          {event.fees.map(f => <li key={f.type}><b>{f.type}</b><span>₹{f.amount.toLocaleString('en-IN')}</span></li>)}
        </ul>
      </article>

      <article>
        <h3>Awards &amp; Recognition</h3>
        <div className={styles.awards}>
          {event.awards.map((a, i) => { const Icon = awardIcons[i] || FaMedal; return <div key={a.title}><Icon /><div><b>{a.title}</b><span>{a.note}</span></div></div>; })}
        </div>
        <h3>Venue</h3>
        <p className={styles.venue}>{event.venueFull}</p>
        <button className="button" onClick={() => setClosedNotice(true)}>Register Now <FaArrowRight /></button>
      </article>
    </div>

    <article className={styles.rules}>
      <h3>Important Notes</h3>
      <ol>{event.rules.map((r, i) => <li key={i}>{r}</li>)}</ol>
    </article>
    <AlertModal open={closedNotice} title="Registrations Closed" message={`Registrations are closed. Please contact the admin at ${event.contactPhone} or ${event.email} for assistance.`} onClose={() => setClosedNotice(false)} />
  </section>;
}
