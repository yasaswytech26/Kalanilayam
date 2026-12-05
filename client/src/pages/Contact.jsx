import { useState } from 'react';
import { FaEnvelope, FaMapMarkerAlt, FaPhoneAlt, FaUser, FaClock, FaWhatsapp } from 'react-icons/fa';
import { event } from '../data/event';
import styles from './Contact.module.css';

const details = [
  [FaUser, 'Contact Person', event.contactName],
  [FaPhoneAlt, 'Phone / WhatsApp', `${event.contactName} – ${event.contactPhone}`],
  [FaMapMarkerAlt, 'Location', event.locationLabel],
  [FaEnvelope, 'Email', event.email],
  [FaClock, 'Office Hours', 'Monday – Saturday\n10:00 AM – 6:00 PM']
];

export default function Contact() {
  const [sent, setSent] = useState(false);
  const submit = e => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const message =
      `Hello Kalanilayam,\n\n` +
      `*Name:* ${d.get('name')}\n` +
      `*Mobile:* ${d.get('mobile')}\n` +
      `*Email:* ${d.get('email')}\n` +
      `*Subject:* ${d.get('subject')}\n\n` +
      `${d.get('message')}`;
    window.open(`https://wa.me/${event.whatsappNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    setSent(true);
    form.reset();
  };
  return <>
    <section className={styles.hero}>
      <span>CONTACT KALANILAYAM</span>
      <h1>We’d Love To Hear From You</h1>
      <p>Whether you have questions regarding competitions, registrations, workshops<br />or cultural programmes, we are always happy to help.</p>
    </section>
    <section className={styles.content}>
      <div className={styles.card}>
        <aside className={styles.info}>
          <h2>Contact Information</h2>
          <div className={styles.detailList}>
            {details.map(([Icon, title, value]) => <div className={styles.detail} key={title}><span className={styles.dIcon}><Icon /></span><div><b>{title}</b><p>{value.split('\n').map(line => <span key={line}>{line}</span>)}</p></div></div>)}
          </div>
        </aside>
        <form className={styles.form} onSubmit={submit}>
          <h2>Send Us a Message</h2>
          <div className={styles.two}>
            <input required name="name" placeholder="Your Name" aria-label="Your name" />
            <input required name="mobile" type="tel" placeholder="Mobile Number" aria-label="Mobile number" />
          </div>
          <div className={styles.two}>
            <input required name="email" type="email" placeholder="Email Address" aria-label="Email address" />
            <input required name="subject" placeholder="Subject" aria-label="Subject" />
          </div>
          <textarea required name="message" placeholder="Type your message here..." aria-label="Your message" rows="5" />
          {sent && <p className={styles.success}>Opening WhatsApp with your message — tap send to deliver it.</p>}
          <button type="submit"><FaWhatsapp /> Send via WhatsApp</button>
        </form>
      </div>
    </section>
  </>;
}
