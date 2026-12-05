import { FaCalendarAlt, FaMapMarkerAlt, FaClipboardList, FaTrophy, FaCertificate, FaArrowRight, FaUsers } from 'react-icons/fa';
import { GiIndianPalace } from 'react-icons/gi';
import { event } from '../data/event';
import RegisterLink from '../components/RegisterLink';
import styles from './Events.module.css';

export default function Events() {
  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <p className="eyebrow">2nd Classical Dance Competition</p>
        <h1>{event.title}</h1>
        <p className={styles.tagline}>{event.tagline}</p>
      </header>

      <div className={styles.highlights}>
        <div>
          <FaCalendarAlt />
          <div>
            <small>Competition Date</small>
            <b>{event.dayLabel}</b>
          </div>
        </div>
        <div>
          <FaMapMarkerAlt />
          <div>
            <small>Venue</small>
            <b>{event.venue}</b>
          </div>
        </div>
        <div>
          <FaClipboardList />
          <div>
            <small>Registration Window</small>
            <b>{event.registrationOpens} – {event.registrationCloses}</b>
          </div>
        </div>
      </div>

      <div className={styles.grid}>
        <article>
          <h3>Classical Dance Styles</h3>
          <ul className={styles.list}>
            {event.danceStyles.map(s => (
              <li key={s}>
                <b><GiIndianPalace style={{ marginRight: '8px', verticalAlign: 'middle', color: '#b98f3d' }} /> {s}</b>
                <span>Eligible</span>
              </li>
            ))}
          </ul>

          <h3>Age Categories (Min. 8 Years)</h3>
          <ul className={styles.list}>
            {event.categories.map(c => (
              <li key={c.name}>
                <b>{c.name}</b>
                <span>{c.age}</span>
              </li>
            ))}
          </ul>

          <h3>Competition Formats &amp; Fees</h3>
          <ul className={styles.list}>
            {event.fees.map(f => (
              <li key={f.type}>
                <div>
                  <b>{f.type}</b>
                  <div style={{ fontSize: '0.8rem', color: '#8a776f' }}>{f.note}</div>
                </div>
                <span>₹{f.amount.toLocaleString('en-IN')}</span>
              </li>
            ))}
          </ul>
        </article>

        <article>
          <h3>Prizes &amp; Certification</h3>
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
                <b>Group Category (3 to 5 Participants)</b>
                <span>1st, 2nd &amp; 3rd Prizes</span>
              </div>
            </div>
            <div>
              <FaCertificate />
              <div>
                <b>Participation Certificates</b>
                <span>Participation certificates will be awarded to all participants</span>
              </div>
            </div>
            <div>
              <FaUsers />
              <div>
                <b>Group Participation Rule</b>
                <span>Each group must contain minimum 3 and maximum 5 participants. All dancers must be at least 8 years old.</span>
              </div>
            </div>
          </div>

          <h3>Venue Details</h3>
          <p className={styles.venue}>{event.venueFull}</p>
          <RegisterLink className="button">Register Now <FaArrowRight /></RegisterLink>
        </article>
      </div>

      <article className={styles.rules}>
        <h3>Important Rules &amp; Guidelines</h3>
        <ol>
          {event.rules.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ol>
      </article>
    </section>
  );
}
