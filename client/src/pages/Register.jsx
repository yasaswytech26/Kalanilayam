import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useRegistration } from '../context/RegistrationContext';
import api from '../services/api';
import styles from './Register.module.css';

const eventDate = new Date('2026-09-06T00:00:00');
const parseDate = value => { const match = /^(?:(\d{2})-(\d{2})-(\d{4})|(\d{4})-(\d{2})-(\d{2}))$/.exec(value || ''); if (!match) return null; const [, day, month, year, isoYear, isoMonth, isoDay] = match; const date = new Date(`${year || isoYear}-${month || isoMonth}-${day || isoDay}T00:00:00`); return Number.isNaN(date.getTime()) || date.getDate() !== Number(day || isoDay) || date.getMonth() + 1 !== Number(month || isoMonth) ? null : date; };
const ageFor = value => {
  if (!value) return '';
  const dob = parseDate(value);
  if (!dob) return '';
  let age = eventDate.getFullYear() - dob.getFullYear();
  if (eventDate < new Date(eventDate.getFullYear(), dob.getMonth(), dob.getDate())) age--;
  return age;
};
const categoryFor = value => {
  const age = ageFor(value);
  return age === '' ? '' : age < 4 ? 'Not Eligible' : age <= 10 ? 'Sub Junior' : age <= 16 ? 'Junior' : 'Senior';
};
const loadRazorpay = () => new Promise(resolve => { if (window.Razorpay) return resolve(true); const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'; script.onload = () => resolve(true); script.onerror = () => resolve(false); document.body.appendChild(script); });

export default function Register() {
  const { update } = useRegistration();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ mode: 'onChange', defaultValues: { competition: 'SOLO', participant: {}, participant2: {}, guardian: {}, performance: {}, payment: {} } });
  const competition = watch('competition');
  const dobOne = watch('participant.dateOfBirth');
  const dobTwo = watch('participant2.dateOfBirth');
  const Field = ({ label, name, type = 'text', rules, placeholder, children }) => <div className={styles.row}><label>{label}{children || <input type={type} placeholder={placeholder} {...register(name, rules)} />}</label>{name.split('.').reduce((value, key) => value?.[key], errors)?.message && <span className="error">{name.split('.').reduce((value, key) => value?.[key], errors).message}</span>}</div>;
  const submit = async data => {
    setSubmitting(true);
    try {
      if (!(await loadRazorpay())) throw new Error('Unable to load Razorpay Checkout. Please check your internet connection.');
      const { data: order } = await api.post('/payments/order', { competition });
      const checkout = new window.Razorpay({ key: order.keyId, amount: order.amount, currency: order.currency, name: 'Kalanilayam Dance Competitions 2026', description: competition === 'DUET' ? 'Duet Registration' : 'Solo Registration', order_id: order.orderId, theme: { color: '#790b18' }, prefill: { name: data.guardian.name, email: data.guardian.email, contact: data.guardian.mobile }, handler: async payment => { try { const response = await api.post('/payments/verify', { razorpayOrderId: payment.razorpay_order_id, razorpayPaymentId: payment.razorpay_payment_id, razorpaySignature: payment.razorpay_signature, registration: data }); update(data); navigate('/success', { state: { registration: response.data } }); } catch (error) { alert(error.response?.data?.message || 'Payment could not be verified. Please contact the competition office.'); } finally { setSubmitting(false); } }, modal: { ondismiss: () => setSubmitting(false) } });
      checkout.open();
    } catch (error) { alert(error.response?.data?.message || error.message || 'Unable to start payment.'); setSubmitting(false); }
  };
  const amount = competition === 'DUET' ? '₹3000' : '₹2000';
  return <section className={styles.page}><form className={styles.container} onSubmit={handleSubmit(submit)} noValidate>
    <h1>Kalanilayam Registration Form<span>Dance Competition 2026</span></h1><hr />
    <h2>Competition Details</h2>
    <Field label="Competition Type *" name="competition"><select {...register('competition')}><option value="SOLO">Solo</option><option value="DUET">Duet (Janta Natyam)</option></select></Field><hr />
    <h2>Participant <span className={styles.participantNumber}>1</span> Details</h2><div className={styles.twoColumns}>
      <Field label="Participant 1 Name *" name="participant.name" rules={{ required: 'Participant name is required' }} />
      <Field label="Date of Birth * (DD-MM-YYYY)" name="participant.dateOfBirth" rules={{ required: 'Date of birth is required', validate: value => parseDate(value) ? ageFor(value) >= 4 || 'Participant must be at least 4 years old' : 'Choose a valid date' }}><input type="date" {...register('participant.dateOfBirth', { required: 'Date of birth is required', validate: value => parseDate(value) ? ageFor(value) >= 4 || 'Participant must be at least 4 years old' : 'Choose a valid date' })} /></Field>
      <Field label="Age" name="participant.age"><input value={ageFor(dobOne)} readOnly /></Field>
      <Field label="Category" name="participant.category"><input value={categoryFor(dobOne)} readOnly /></Field>
      <Field label="Gender *" name="participant.gender" rules={{ required: 'Gender is required' }}><select {...register('participant.gender', { required: 'Gender is required' })}><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
    </div>
    {competition === 'DUET' && <><hr /><h2>Participant <span className={styles.participantNumber}>2</span> Details</h2><div className={styles.twoColumns}>
      <Field label="Participant 2 Name *" name="participant2.name" rules={{ required: 'Participant name is required' }} />
      <Field label="Date of Birth * (DD-MM-YYYY)" name="participant2.dateOfBirth" rules={{ required: 'Date of birth is required', validate: value => parseDate(value) ? ageFor(value) >= 4 || 'Participant must be at least 4 years old' : 'Choose a valid date' }}><input type="date" {...register('participant2.dateOfBirth', { required: 'Date of birth is required', validate: value => parseDate(value) ? ageFor(value) >= 4 || 'Participant must be at least 4 years old' : 'Choose a valid date' })} /></Field>
      <Field label="Age" name="participant2.age"><input value={ageFor(dobTwo)} readOnly /></Field>
      <Field label="Category" name="participant2.category"><input value={categoryFor(dobTwo)} readOnly /></Field>
      <Field label="Gender *" name="participant2.gender" rules={{ required: 'Gender is required' }}><select {...register('participant2.gender', { required: 'Gender is required' })}><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
    </div></>}
    <hr /><h2>Parent / Guardian Details</h2><div className={styles.twoColumns}>
      <Field label="Parent / Guardian Name *" name="guardian.name" rules={{ required: 'Guardian name is required' }} />
      <Field label="Mobile Number *" name="guardian.mobile" type="tel" rules={{ required: 'Mobile number is required', pattern: { value: /^[6-9]\d{9}$/, message: 'Enter a valid 10-digit mobile number' } }} />
      <Field label="WhatsApp Number" name="guardian.whatsapp" type="tel" rules={{ required: 'WhatsApp number is required' }} />
      <Field label="Email" name="guardian.email" type="email" rules={{ required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } }} />
    </div><Field label="Address" name="guardian.address" rules={{ required: 'Address is required' }}><textarea rows="3" {...register('guardian.address', { required: 'Address is required' })} /></Field>
    <hr /><h2>Guru / Dance Institution</h2><div className={styles.twoColumns}><Field label="Guru Name *" name="performance.guruName" rules={{ required: 'Guru name is required' }} /><Field label="Dance Institution" name="performance.academy" rules={{ required: 'Dance institution is required' }} /></div>
    <hr /><h2>Performance Details</h2><div className={styles.twoColumns}>
      <Field label="Dance Style *" name="performance.danceStyle" rules={{ required: 'Dance style is required' }}><select {...register('performance.danceStyle', { required: 'Dance style is required' })}><option value="">Select classical dance style</option><option>Bharatanatyam</option><option>Kuchipudi</option><option>Kathak</option><option>Odissi</option><option>Mohiniyattam</option><option>Kathakali</option><option>Manipuri</option><option>Sattriya</option></select></Field>
      <Field label="Item Name *" name="performance.item" rules={{ required: 'Item name is required' }} />
      <Field label="Performance Duration (MM:SS, maximum 06:00) *" name="performance.duration" placeholder="Example: 05:30" rules={{ required: 'Duration is required', pattern: { value: /^(?:0[0-5]:[0-5]\d|06:00)$/, message: 'Enter MM:SS from 00:00 to 06:00' } }} />
    </div><Field label="Special Requirements" name="performance.specialRequirements"><textarea rows="3" {...register('performance.specialRequirements')} /></Field>
    <hr /><h2>Payment Details</h2><p className={styles.paymentSummary}>Selected competition: <b>{competition === 'DUET' ? 'Duet (Janta Natyam)' : 'Solo'}</b><br />Registration Fee: <strong>{amount}</strong></p><p className={styles.paymentNote}>Click “Proceed to Pay” to pay securely using UPI, card, net banking, or another method available in Razorpay Checkout.</p>
    <hr /><h2>Declaration</h2><label className={styles.declaration}><input type="checkbox" {...register('declaration', { required: 'Please accept the declaration' })} /> I hereby declare that the information provided is true and I agree to follow all rules and regulations of Kalanilayam Dance Competitions 2026.</label>{errors.declaration && <span className="error">{errors.declaration.message}</span>}
    <div className={styles.submit}><button className="button" disabled={submitting}>{submitting ? 'Opening payment…' : `Proceed to Pay (${amount})`}</button></div>
  </form></section>;
}
