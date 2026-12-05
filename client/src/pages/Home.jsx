import { useEffect, useState } from 'react';
import { FaArrowRight, FaCalendarAlt, FaMapMarkerAlt, FaUsers, FaTrophy, FaCertificate, FaHourglassHalf } from 'react-icons/fa';
import { GiIndianPalace } from 'react-icons/gi';
import natyam from '../assets/natyam.png';
import poster from '../assets/featured_event_poster.png';
import { event } from '../data/event';
import RegisterLink from '../components/RegisterLink';
import styles from './Home.module.css';

const eventDate = new Date(event.date);
const remaining = () => {
  const diff = Math.max(0, eventDate - new Date());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor(diff / 3600000) % 24,
    minutes: Math.floor(diff / 60000) % 60,
    seconds: Math.floor(diff / 1000) % 60,
  };
};

export default function Home() {
  const [time, setTime] = useState(remaining);
  useEffect(() => {
    const id = setInterval(() => setTime(remaining()), 1000);
    return () => clearInterval(id);
  }, []);
  const pad = n => String(n).padStart(2, '0');
  const units = [
    ['days', time.days],
    ['hours', pad(time.hours)],
    ['minutes', pad(time.minutes)],
    ['seconds', pad(time.seconds)],
  ];

  return <>
    <section className={styles.hero}>
      <div className={styles.heroText}>
        <p className={styles.eyebrow}>✦ 2nd Classical Dance Competition</p>
        <h1>Where Culture Lives</h1>
        <h2>Through Dance <span className={styles.amp}>and</span> Music</h2>
        <span className={styles.divider} />
        <p className={styles.lead}>Kalanilayam proudly presents its 2nd Classical Dance Competition on 23 January 2027 in Kuchipudi, Bharatanatyam, and Andhra Natyam. Nurturing traditional artistry and inspiring the next generation of classical dancers.</p>
      </div>
      <div className={styles.heroArt}><img src={natyam} alt="Classical dancer" /></div>
    </section>

    <section className={styles.featured} id="about">
      <h3 className={styles.secTitle}><span>Featured Event</span></h3>
      <div className={styles.card}>
        <img className={styles.poster} src={poster} alt={`${event.title} poster`} />
        <div className={styles.cardBody}>
          <h4>{event.title}</h4>
          <div className={styles.meta}>
            <span><FaCalendarAlt /> {event.dayLabel}</span>
            <span><FaMapMarkerAlt /> {event.venue}</span>
            <span><FaUsers /> {event.categoriesLabel}</span>
            <span><GiIndianPalace /> {event.danceStylesLabel}</span>
            <span><FaHourglassHalf /> {event.timeLimitNote}</span>
          </div>
          <p>{event.description}</p>
          <RegisterLink className="button">Register Now <FaArrowRight /></RegisterLink>
        </div>
        <div className={styles.awards}>
          <div>
            <FaTrophy />
            <div>
              <b>Solo Category</b>
              <span>1st, 2nd &amp; 3rd Prizes</span>
            </div>
          </div>
          <div>
            <FaTrophy />
            <div>
              <b>Group Category (3–5 Dancers)</b>
              <span>1st, 2nd &amp; 3rd Prizes</span>
            </div>
          </div>
          <div>
            <FaCertificate />
            <div>
              <b>Participation Certificate</b>
              <span>For all participants</span>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.countdown}>
        <div className={styles.cdDate}>
          <FaCalendarAlt />
          <div>
            <small>Competition Date</small>
            <b>{event.dateLabel}</b>
          </div>
        </div>
        <div className={styles.cdUnits}>
          {units.map(([label, val]) => (
            <div key={label}>
              <b>{val}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  </>;
}
