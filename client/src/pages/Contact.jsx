import { useState } from 'react';
import { FaEnvelope, FaMapMarkerAlt, FaPaperPlane, FaPhoneAlt, FaUser, FaClock } from 'react-icons/fa';
import styles from './Contact.module.css';

const details = [
  [FaUser, 'Contact Person', 'V. Alekhya'],
  [FaPhoneAlt, 'Mobile', '+91 7893604640'],
  [FaMapMarkerAlt, 'Location', 'Hyderabad, Telangana'],
  [FaEnvelope, 'Email', 'kalanilayamofficial@gmail.com'],
  [FaClock, 'Office Hours', 'Monday – Saturday\n10:00 AM – 6:00 PM']
];

export default function Contact() {
  const [sent, setSent] = useState(false);
  const submit = event => { event.preventDefault(); setSent(true); event.currentTarget.reset(); };
  return <><section className={styles.hero}><span>CONTACT KALANILAYAM</span><h1>We’d Love To Hear From You</h1><p>Whether you have questions regarding competitions, registrations, workshops<br />or cultural programmes, we are always happy to help.</p></section><section className={styles.content}><aside className={styles.info}><h2>Contact<br />Information</h2>{details.map(([Icon, title, value]) => <div className={styles.detail} key={title}><Icon /><div><b>{title}</b><p>{value.split('\n').map(line => <span key={line}>{line}</span>)}</p></div></div>)}</aside><form className={styles.form} onSubmit={submit}><h2>Send Us a Message</h2><input required placeholder="Your Name" aria-label="Your name" /><input required type="tel" placeholder="Mobile Number" aria-label="Mobile number" /><input required type="email" placeholder="Email Address" aria-label="Email address" /><input required placeholder="Subject" aria-label="Subject" /><textarea required placeholder="Type your message here..." aria-label="Your message" rows="5" />{sent && <p className={styles.success}>Thank you. Your message has been recorded.</p>}<button type="submit"><FaPaperPlane /> Send Message</button></form></section></>;
}
