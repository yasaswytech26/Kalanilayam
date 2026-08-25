import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useRegistration } from '../context/RegistrationContext';
import { event } from '../data/event';
import api from '../services/api';
import upiQrCode from '../assets/UPI_QR_Code.jpeg';
import HangingBanner from '../components/HangingBanner';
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

const dayOptions = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const monthOptions = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const yearOptions = Array.from({ length: 55 }, (_, i) => String(eventDate.getFullYear() - 4 - i)); // eligible birth years (>=4 on event day), newest first
const dobRules = { required: 'Date of birth is required', validate: value => parseDate(value) ? (ageFor(value) >= 4 || 'Participant must be at least 4 years old on 6 September 2026') : 'Choose a valid date' };
const utrRules = { required: 'UPI reference number (UTR) is required', pattern: { value: /^\d{12}$/, message: 'Enter the 12-digit UPI reference number (UTR)' } };
const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024;
const screenshotRules = { validate: files => !files?.length ? 'Upload the payment screenshot' : files[0].size > MAX_SCREENSHOT_SIZE ? 'Payment screenshot must be smaller than 5MB' : true };

function DobPicker({ name, register, setValue, rules = dobRules }) {
  const [dd, setDd] = useState('');
  const [mm, setMm] = useState('');
  const [yy, setYy] = useState('');
  useEffect(() => { const v = (dd && mm && yy) ? `${dd}-${mm}-${yy}` : ''; setValue(name, v, { shouldValidate: !!v, shouldDirty: true }); }, [dd, mm, yy]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={styles.dob}>
    <input type="hidden" {...register(name, rules)} />
    <select value={dd} onChange={e => setDd(e.target.value)} aria-label="Day"><option value="">Day</option>{dayOptions.map(d => <option key={d} value={d}>{Number(d)}</option>)}</select>
    <select value={mm} onChange={e => setMm(e.target.value)} aria-label="Month"><option value="">Month</option>{monthOptions.map((mo, i) => <option key={mo} value={String(i + 1).padStart(2, '0')}>{mo}</option>)}</select>
    <select value={yy} onChange={e => setYy(e.target.value)} aria-label="Year"><option value="">Year</option>{yearOptions.map(y => <option key={y} value={y}>{y}</option>)}</select>
  </div>;
}

// Kept at module scope (like DobPicker) so its identity is stable across renders —
// redefining this inside Register() made React remount the underlying <input> on every
// keystroke, which is what was dismissing the mobile keyboard after the first digit.
function Field({ label, name, type = 'text', rules, placeholder, register, errors, children }) {
  const message = name.split('.').reduce((value, key) => value?.[key], errors)?.message;
  return <div className={styles.row}><label>{label}{children || <input type={type} placeholder={placeholder} {...register(name, rules)} />}</label>{message && <span className="error">{message}</span>}</div>;
}

export default function Register() {
  const { update } = useRegistration();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const { register, handleSubmit, watch, setValue, getValues, trigger, formState: { errors } } = useForm({ mode: 'onChange', defaultValues: { competition: 'SOLO', participant: {}, participant2: {}, guardian: {}, performance: {}, payment: {} } });
  const competition = watch('competition');
  const dobOne = watch('participant.dateOfBirth');
  const dobTwo = watch('participant2.dateOfBirth');
  // Duet: participant 2 must be in the same age category as participant 1
  const duetDobRules = { required: 'Date of birth is required', validate: value => {
    if (!parseDate(value)) return 'Choose a valid date';
    if (ageFor(value) < 4) return 'Participant must be at least 4 years old on 6 September 2026';
    const c1 = categoryFor(getValues('participant.dateOfBirth'));
    const c2 = categoryFor(value);
    return (!c1 || !c2 || c1 === c2) || `Both duet participants must be in the same category (Participant 1 is ${c1})`;
  } };
  useEffect(() => { if (competition === 'DUET' && dobTwo) trigger('participant2.dateOfBirth'); }, [dobOne, competition]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async data => {
    if (data.competition === 'DUET' && categoryFor(data.participant.dateOfBirth) !== categoryFor(data.participant2.dateOfBirth)) {
      alert('Both duet participants must be in the same age category.');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('payload', JSON.stringify({ ...data, payment: { utr: data.payment.utr } }));
      formData.append('screenshot', data.payment.screenshot[0]);
      const response = await api.post('/registrations', formData);
      update(data);
      navigate('/success', { state: { registration: response.data } });
    } catch (error) { alert(error.response?.data?.message || error.message || 'Registration could not be submitted.'); } finally { setSubmitting(false); }
  };
  const baseFee = competition === 'DUET' ? 3000 : 2000;
  const total = baseFee + event.convenienceFee;
  return <section className={styles.page}><div className={styles.layout}>
    <HangingBanner side="left" />
    <form className={styles.container} onSubmit={handleSubmit(submit)} noValidate>
    <h1>Kalanilayam Registration Form<span>Dance Competition 2026</span></h1><hr />
    <h2>Competition Details</h2>
    <Field label="Competition Type *" name="competition" register={register} errors={errors}><select {...register('competition')}><option value="SOLO">Solo</option><option value="DUET">Duet (Janta Natyam)</option></select></Field><hr />
    <h2>{competition === 'DUET' ? <><span className={styles.headingNum}>1.</span> Participant Details</> : 'Participant Details'}</h2><div className={styles.twoColumns}>
      <Field label="Name *" name="participant.name" rules={{ required: 'Participant name is required' }} register={register} errors={errors} />
      <div className={styles.row}><label>Date of Birth *</label><DobPicker name="participant.dateOfBirth" register={register} setValue={setValue} />{errors.participant?.dateOfBirth?.message && <span className="error">{errors.participant.dateOfBirth.message}</span>}</div>
      <Field label="Age" name="participant.age" register={register} errors={errors}><input value={ageFor(dobOne)} readOnly /></Field>
      <Field label="Category" name="participant.category" register={register} errors={errors}><input value={categoryFor(dobOne)} readOnly /></Field>
      <Field label="Gender *" name="participant.gender" register={register} errors={errors}><select {...register('participant.gender', { required: 'Gender is required' })}><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
    </div>
    {competition === 'DUET' && <><hr /><h2><span className={styles.headingNum}>2.</span> Participant Details</h2><div className={styles.twoColumns}>
      <Field label="Name *" name="participant2.name" rules={{ required: 'Participant name is required' }} register={register} errors={errors} />
      <div className={styles.row}><label>Date of Birth *</label><DobPicker name="participant2.dateOfBirth" register={register} setValue={setValue} rules={duetDobRules} />{errors.participant2?.dateOfBirth?.message && <span className="error">{errors.participant2.dateOfBirth.message}</span>}</div>
      <Field label="Age" name="participant2.age" register={register} errors={errors}><input value={ageFor(dobTwo)} readOnly /></Field>
      <Field label="Category" name="participant2.category" register={register} errors={errors}><input value={categoryFor(dobTwo)} readOnly /></Field>
      <Field label="Gender *" name="participant2.gender" register={register} errors={errors}><select {...register('participant2.gender', { required: 'Gender is required' })}><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
    </div></>}
    <hr /><h2>Parent / Guardian Details</h2><div className={styles.twoColumns}>
      <Field label="Parent / Guardian Name *" name="guardian.name" rules={{ required: 'Guardian name is required' }} register={register} errors={errors} />
      <Field label="Mobile Number *" name="guardian.mobile" type="tel" rules={{ required: 'Mobile number is required', pattern: { value: /^[6-9]\d{9}$/, message: 'Enter a valid 10-digit mobile number' } }} register={register} errors={errors} />
      <Field label="WhatsApp Number" name="guardian.whatsapp" type="tel" rules={{ required: 'WhatsApp number is required' }} register={register} errors={errors} />
      <Field label="Email" name="guardian.email" type="email" rules={{ required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } }} register={register} errors={errors} />
    </div><Field label="Address" name="guardian.address" rules={{ required: 'Address is required' }} register={register} errors={errors}><textarea rows="3" {...register('guardian.address', { required: 'Address is required' })} /></Field>
    <hr /><h2>Guru / Dance Institution</h2><div className={styles.twoColumns}><Field label="Guru Name *" name="performance.guruName" rules={{ required: 'Guru name is required' }} register={register} errors={errors} /><Field label="Dance Institution" name="performance.academy" rules={{ required: 'Dance institution is required' }} register={register} errors={errors} /></div>
    <hr /><h2>Performance Details</h2><div className={styles.twoColumns}>
      <Field label="Dance Style *" name="performance.danceStyle" register={register} errors={errors}><select {...register('performance.danceStyle', { required: 'Dance style is required' })}><option value="">Select classical dance style</option><option>Bharatanatyam</option><option>Kuchipudi</option><option>Kathak</option><option>Odissi</option><option>Mohiniyattam</option><option>Kathakali</option><option>Manipuri</option><option>Sattriya</option></select></Field>
      <Field label="Item Name *" name="performance.item" rules={{ required: 'Item name is required' }} register={register} errors={errors} />
      <Field label="Performance Duration (MM:SS, maximum 06:00) *" name="performance.duration" placeholder="Example: 05:30" rules={{ required: 'Duration is required', pattern: { value: /^(?:0[0-5]:[0-5]\d|06:00)$/, message: 'Enter MM:SS from 00:00 to 06:00' } }} register={register} errors={errors} />
    </div><Field label="Special Requirements" name="performance.specialRequirements" register={register} errors={errors}><textarea rows="3" {...register('performance.specialRequirements')} /></Field>
    <hr /><h2>Payment Details</h2>
    <p className={styles.paymentSummary}>Selected competition: <b>{competition === 'DUET' ? 'Duet (Janta Natyam)' : 'Solo'}</b><br />Registration Fee: ₹{baseFee}<br />Convenience Charge: ₹{event.convenienceFee}<br />Total Payable: <strong>₹{total}</strong></p>
    <div className={styles.paymentBox}>
      <button type="button" className={styles.qrThumb} onClick={() => setQrOpen(true)} aria-label="Click to pay: enlarge UPI QR code to scan">
        <img className={styles.qrImage} src={upiQrCode} alt="UPI QR code for payment" />
        <span className={styles.qrOverlay}>Click to pay</span>
      </button>
      <div className={styles.paymentInstructions}>
        <p>Scan the QR code above or pay to UPI ID <b>{event.upiId}</b> ({event.upiPayeeName}) using any UPI app (GPay, PhonePe, Paytm, etc.).</p>
        <p>Pay exactly <strong>₹{total}</strong>, then enter the payment reference below and upload a screenshot of the successful payment.</p>
      </div>
    </div>
    {qrOpen && createPortal(
      <div className={styles.qrModal} onClick={() => setQrOpen(false)}>
        <div className={styles.qrModalCard} onClick={e => e.stopPropagation()}>
          <button type="button" className={styles.qrModalClose} onClick={() => setQrOpen(false)} aria-label="Close">×</button>
          <img src={upiQrCode} alt="UPI QR code for payment, enlarged" />
        </div>
      </div>,

      document.body
    )}
    <div className={styles.twoColumns}>
      <Field label="UPI Transaction / Reference No. (UTR) *" name="payment.utr" placeholder="12-digit UTR" rules={utrRules} register={register} errors={errors} />
      <div className={styles.row}><label>Payment Screenshot *</label><input type="file" accept="image/png,image/jpeg,image/webp" {...register('payment.screenshot', screenshotRules)} />{errors.payment?.screenshot?.message && <span className="error">{errors.payment.screenshot.message}</span>}</div>
    </div>
    <hr /><h2>Declaration</h2><label className={styles.declaration}><input type="checkbox" {...register('declaration', { required: 'Please accept the declaration' })} /> I hereby declare that the information provided is true and I agree to follow all rules and regulations of Kalanilayam Dance Competitions 2026.</label>{errors.declaration && <span className="error">{errors.declaration.message}</span>}
    <div className={styles.submit}><button className="button" disabled={submitting}>{submitting ? 'Submitting…' : `Submit Registration (₹${total})`}</button></div>
    </form>
    <HangingBanner side="right" />
  </div></section>;
}



