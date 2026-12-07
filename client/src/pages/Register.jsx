import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FaCalendarTimes, FaCheck, FaCopy } from 'react-icons/fa';
import { useRegistration } from '../context/RegistrationContext';
import { closedRegistrationMessage, event, isRegistrationClosed } from '../data/event';
import api from '../services/api';
import upiQrCode from '../assets/UPI_QR_Code.jpeg';
import HangingBanner from '../components/HangingBanner';
import styles from './Register.module.css';

const eventDate = new Date('2027-01-23T00:00:00');
const parseDate = value => {
  const match = /^(?:(\d{2})-(\d{2})-(\d{4})|(\d{4})-(\d{2})-(\d{2}))$/.exec(value || '');
  if (!match) return null;
  const [, day, month, year, isoYear, isoMonth, isoDay] = match;
  const date = new Date(`${year || isoYear}-${month || isoMonth}-${day || isoDay}T00:00:00`);
  return Number.isNaN(date.getTime()) || date.getDate() !== Number(day || isoDay) || date.getMonth() + 1 !== Number(month || isoMonth) ? null : date;
};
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
  return age === '' ? '' : age < 8 ? 'Not Eligible (<8 yrs)' : age <= 16 ? 'Juniors' : 'Seniors';
};

const dayOptions = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const monthOptions = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Eligible birth years (>=8 on 23 Jan 2027), newest first (2019 down to 1965)
const yearOptions = Array.from({ length: 55 }, (_, i) => String(eventDate.getFullYear() - 8 - i));
const dobRules = {
  required: 'Date of birth is required',
  validate: value => {
    if (!parseDate(value)) return 'Choose a valid date';
    const age = ageFor(value);
    if (age < 8) return 'Participant must be at least 8 years old on 23 January 2027';
    return true;
  }
};
const utrRules = {
  required: 'UPI reference number (UTR) is required',
  pattern: { value: /^\d{12}$/, message: 'Enter the 12-digit UPI reference number (UTR)' }
};
const MAX_RAW_SCREENSHOT_SIZE = 15 * 1024 * 1024;
const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const screenshotRules = {
  validate: files => !files?.length ? 'Upload the payment screenshot' : files[0].size > MAX_RAW_SCREENSHOT_SIZE ? 'Payment screenshot must be smaller than 15MB' : true
};

/**
 * Compresses large mobile screenshots/photos so uploads succeed reliably on slow mobile networks.
 */
async function compressScreenshot(file) {
  if (!file || typeof document === 'undefined') return file;
  const isSmallEnough = file.size <= 450 * 1024 && /^image\/(png|jpeg|webp)$/i.test(file.type || '');
  if (isSmallEnough) return file;

  return new Promise(resolve => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(blob => {
          URL.revokeObjectURL(objectUrl);
          if (!blob || blob.size >= file.size && file.size <= MAX_UPLOAD_SIZE && /^image\/(png|jpeg|webp)$/i.test(file.type || '')) {
            resolve(file);
            return;
          }
          const baseName = (file.name || 'payment-screenshot').replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
        }, 'image/jpeg', 0.82);
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand on mobile WebViews or HTTP origins
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.className = styles.srOnly;
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

function DobPicker({ name, register, setValue, rules = dobRules }) {
  const [dd, setDd] = useState('');
  const [mm, setMm] = useState('');
  const [yy, setYy] = useState('');
  useEffect(() => {
    const v = (dd && mm && yy) ? `${dd}-${mm}-${yy}` : '';
    setValue(name, v, { shouldValidate: !!v, shouldDirty: true });
  }, [dd, mm, yy, name, setValue]);
  return (
    <div className={styles.dob}>
      <input type="hidden" {...register(name, rules)} />
      <select value={dd} onChange={e => setDd(e.target.value)} aria-label="Day">
        <option value="">Day</option>
        {dayOptions.map(d => <option key={d} value={d}>{Number(d)}</option>)}
      </select>
      <select value={mm} onChange={e => setMm(e.target.value)} aria-label="Month">
        <option value="">Month</option>
        {monthOptions.map((mo, i) => <option key={mo} value={String(i + 1).padStart(2, '0')}>{mo}</option>)}
      </select>
      <select value={yy} onChange={e => setYy(e.target.value)} aria-label="Year">
        <option value="">Year</option>
        {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
}

function Field({ label, name, type = 'text', rules, placeholder, register, errors, children, ...rest }) {
  const message = name.split('.').reduce((value, key) => value?.[key], errors)?.message;
  return (
    <div className={styles.row}>
      <label>
        {label}
        {children || <input type={type} placeholder={placeholder} {...rest} {...register(name, rules)} />}
      </label>
      {message && <span className="error">{message}</span>}
    </div>
  );
}

export default function Register() {
  const { update } = useRegistration();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [groupCount, setGroupCount] = useState(3);
  const [closed, setClosed] = useState(isRegistrationClosed);

  useEffect(() => {
    const id = setInterval(() => {
      if (isRegistrationClosed()) setClosed(true);
    }, 30000);
    return () => clearInterval(id);
  }, []);

  const handleCopyUpi = async () => {
    const ok = await copyText(event.upiId);
    if (ok) {
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2500);
    } else {
      alert(`UPI ID: ${event.upiId}`);
    }
  };

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    mode: 'onChange',
    defaultValues: {
      competition: 'SOLO',
      participant: {},
      participant2: {},
      participant3: {},
      participant4: {},
      participant5: {},
      guardian: {},
      performance: {},
      payment: {}
    }
  });

  const competition = watch('competition');
  const dobOne = watch('participant.dateOfBirth');
  const dobTwo = watch('participant2.dateOfBirth');
  const dobThree = watch('participant3.dateOfBirth');
  const dobFour = watch('participant4.dateOfBirth');
  const dobFive = watch('participant5.dateOfBirth');

  const submit = async data => {
    if (isRegistrationClosed()) {
      setClosed(true);
      return;
    }

    const isGroup = competition === 'GROUP';
    let participants = [];

    if (isGroup) {
      const groupList = [
        data.participant,
        data.participant2,
        data.participant3,
        ...(groupCount >= 4 ? [data.participant4] : []),
        ...(groupCount >= 5 ? [data.participant5] : []),
      ];

      if (groupList.length < 3 || groupList.length > 5) {
        alert('Group competition must have between 3 and 5 participants.');
        return;
      }

      for (let i = 0; i < groupList.length; i++) {
        const p = groupList[i];
        if (!p?.name || !p?.dateOfBirth || !p?.gender) {
          alert(`Please complete all required fields for Participant ${i + 1}.`);
          return;
        }
        const age = ageFor(p.dateOfBirth);
        if (age < 8) {
          alert(`Participant ${i + 1} (${p.name || 'Member'}) must be at least 8 years old on 23 January 2027.`);
          return;
        }
      }
      participants = groupList;
    } else {
      if (!data.participant?.name || !data.participant?.dateOfBirth || !data.participant?.gender) {
        alert('Please complete all participant fields.');
        return;
      }
      const age = ageFor(data.participant.dateOfBirth);
      if (age < 8) {
        alert('Participant must be at least 8 years old on 23 January 2027.');
        return;
      }
      participants = [data.participant];
    }

    setSubmitting(true);
    try {
      const rawFile = data.payment.screenshot[0];
      const uploadFile = await compressScreenshot(rawFile);
      if (uploadFile.size > MAX_UPLOAD_SIZE) {
        alert('Payment screenshot is too large (max 5MB). Please upload a smaller image.');
        setSubmitting(false);
        return;
      }

      const payloadData = {
        ...data,
        competition,
        participant: participants[0],
        participants,
        payment: { utr: (data.payment.utr || '').trim() }
      };

      const formData = new FormData();
      formData.append('payload', JSON.stringify(payloadData));
      formData.append('screenshot', uploadFile);

      const response = await api.post('/registrations', formData);
      update(payloadData);
      navigate('/success', { state: { registration: response.data } });
    } catch (error) {
      const serverMsg = error.response?.data?.message;
      const fallbackMsg = error.code === 'ECONNABORTED'
        ? 'Upload timed out on a slow connection. Please try again on a stable connection.'
        : error.message === 'Network Error'
          ? 'Network error while submitting. Please check your internet connection and try again.'
          : (error.message || 'Registration could not be submitted.');
      alert(serverMsg || fallbackMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const baseFee = competition === 'GROUP' ? 5000 : 2000;
  const total = baseFee;

  if (closed) {
    return (
      <section className={styles.page}>
        <div className={styles.layout}>
          <HangingBanner side="left" />
          <div className={`${styles.container} ${styles.closedCard}`}>
            <div className={styles.closedIcon}><FaCalendarTimes /></div>
            <h1>
              Registrations Closed
              <span>{event.title}</span>
            </h1>
            <p className={styles.closedText}>{closedRegistrationMessage}</p>
            <div className={styles.closedActions}>
              <Link className="button" to="/">Back to Home</Link>
              <Link className="button secondary" to="/events">View Event Details</Link>
              <Link className="button secondary" to="/contact">Contact Us</Link>
            </div>
          </div>
          <HangingBanner side="right" />
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <div className={styles.layout}>
        <HangingBanner side="left" />
        <form className={styles.container} onSubmit={handleSubmit(submit)} noValidate>
          <h1>
            Kalanilayam Registration Form
            <span>2nd Dance Competition — 23 Jan 2027 • Last Date: 10 Jan 2027</span>
          </h1>
          <hr />

          <h2>Competition Category</h2>
          <Field label="Competition Type *" name="competition" register={register} errors={errors}>
            <select {...register('competition')}>
              <option value="SOLO">Solo (₹2,000)</option>
              <option value="GROUP">Group (3 to 5 participants — ₹5,000)</option>
            </select>
          </Field>

          {competition === 'GROUP' && (
            <div className={styles.row}>
              <label>Number of Group Participants (Min 3, Max 5) *</label>
              <select value={groupCount} onChange={e => setGroupCount(Number(e.target.value))}>
                <option value={3}>3 Participants</option>
                <option value={4}>4 Participants</option>
                <option value={5}>5 Participants</option>
              </select>
            </div>
          )}

          <hr />

          {/* Participant 1 */}
          <h2>
            {competition === 'GROUP' ? (
              <><span className={styles.headingNum}>1.</span> Group Leader / Participant 1 Details</>
            ) : (
              'Participant Details'
            )}
          </h2>
          <div className={styles.twoColumns}>
            <Field label="Name *" name="participant.name" rules={{ required: 'Participant name is required' }} register={register} errors={errors} />
            <div className={styles.row}>
              <label>Date of Birth * (Min. 8 years)</label>
              <DobPicker name="participant.dateOfBirth" register={register} setValue={setValue} />
              {errors.participant?.dateOfBirth?.message && <span className="error">{errors.participant.dateOfBirth.message}</span>}
            </div>
            <Field label="Age" name="participant.age" register={register} errors={errors}>
              <input value={ageFor(dobOne)} readOnly />
            </Field>
            <Field label="Category" name="participant.category" register={register} errors={errors}>
              <input value={categoryFor(dobOne)} readOnly />
            </Field>
            <Field label="Gender *" name="participant.gender" register={register} errors={errors}>
              <select {...register('participant.gender', { required: 'Gender is required' })}>
                <option value="">Select gender</option>
                <option>Female</option>
                <option>Male</option>
                <option>Other</option>
              </select>
            </Field>
          </div>

          {/* Group: Participant 2 */}
          {competition === 'GROUP' && (
            <>
              <hr />
              <h2><span className={styles.headingNum}>2.</span> Participant 2 Details</h2>
              <div className={styles.twoColumns}>
                <Field label="Name *" name="participant2.name" rules={{ required: competition === 'GROUP' ? 'Participant 2 name is required' : false }} register={register} errors={errors} />
                <div className={styles.row}>
                  <label>Date of Birth * (Min. 8 years)</label>
                  <DobPicker name="participant2.dateOfBirth" register={register} setValue={setValue} rules={competition === 'GROUP' ? dobRules : undefined} />
                  {errors.participant2?.dateOfBirth?.message && <span className="error">{errors.participant2.dateOfBirth.message}</span>}
                </div>
                <Field label="Age" name="participant2.age" register={register} errors={errors}>
                  <input value={ageFor(dobTwo)} readOnly />
                </Field>
                <Field label="Category" name="participant2.category" register={register} errors={errors}>
                  <input value={categoryFor(dobTwo)} readOnly />
                </Field>
                <Field label="Gender *" name="participant2.gender" register={register} errors={errors}>
                  <select {...register('participant2.gender', { required: competition === 'GROUP' ? 'Gender is required' : false })}>
                    <option value="">Select gender</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                  </select>
                </Field>
              </div>
            </>
          )}

          {/* Group: Participant 3 */}
          {competition === 'GROUP' && (
            <>
              <hr />
              <h2><span className={styles.headingNum}>3.</span> Participant 3 Details</h2>
              <div className={styles.twoColumns}>
                <Field label="Name *" name="participant3.name" rules={{ required: competition === 'GROUP' ? 'Participant 3 name is required' : false }} register={register} errors={errors} />
                <div className={styles.row}>
                  <label>Date of Birth * (Min. 8 years)</label>
                  <DobPicker name="participant3.dateOfBirth" register={register} setValue={setValue} rules={competition === 'GROUP' ? dobRules : undefined} />
                  {errors.participant3?.dateOfBirth?.message && <span className="error">{errors.participant3.dateOfBirth.message}</span>}
                </div>
                <Field label="Age" name="participant3.age" register={register} errors={errors}>
                  <input value={ageFor(dobThree)} readOnly />
                </Field>
                <Field label="Category" name="participant3.category" register={register} errors={errors}>
                  <input value={categoryFor(dobThree)} readOnly />
                </Field>
                <Field label="Gender *" name="participant3.gender" register={register} errors={errors}>
                  <select {...register('participant3.gender', { required: competition === 'GROUP' ? 'Gender is required' : false })}>
                    <option value="">Select gender</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                  </select>
                </Field>
              </div>
            </>
          )}

          {/* Group: Participant 4 (if groupCount >= 4) */}
          {competition === 'GROUP' && groupCount >= 4 && (
            <>
              <hr />
              <h2><span className={styles.headingNum}>4.</span> Participant 4 Details</h2>
              <div className={styles.twoColumns}>
                <Field label="Name *" name="participant4.name" rules={{ required: groupCount >= 4 ? 'Participant 4 name is required' : false }} register={register} errors={errors} />
                <div className={styles.row}>
                  <label>Date of Birth * (Min. 8 years)</label>
                  <DobPicker name="participant4.dateOfBirth" register={register} setValue={setValue} rules={groupCount >= 4 ? dobRules : undefined} />
                  {errors.participant4?.dateOfBirth?.message && <span className="error">{errors.participant4.dateOfBirth.message}</span>}
                </div>
                <Field label="Age" name="participant4.age" register={register} errors={errors}>
                  <input value={ageFor(dobFour)} readOnly />
                </Field>
                <Field label="Category" name="participant4.category" register={register} errors={errors}>
                  <input value={categoryFor(dobFour)} readOnly />
                </Field>
                <Field label="Gender *" name="participant4.gender" register={register} errors={errors}>
                  <select {...register('participant4.gender', { required: groupCount >= 4 ? 'Gender is required' : false })}>
                    <option value="">Select gender</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                  </select>
                </Field>
              </div>
            </>
          )}

          {/* Group: Participant 5 (if groupCount >= 5) */}
          {competition === 'GROUP' && groupCount >= 5 && (
            <>
              <hr />
              <h2><span className={styles.headingNum}>5.</span> Participant 5 Details</h2>
              <div className={styles.twoColumns}>
                <Field label="Name *" name="participant5.name" rules={{ required: groupCount >= 5 ? 'Participant 5 name is required' : false }} register={register} errors={errors} />
                <div className={styles.row}>
                  <label>Date of Birth * (Min. 8 years)</label>
                  <DobPicker name="participant5.dateOfBirth" register={register} setValue={setValue} rules={groupCount >= 5 ? dobRules : undefined} />
                  {errors.participant5?.dateOfBirth?.message && <span className="error">{errors.participant5.dateOfBirth.message}</span>}
                </div>
                <Field label="Age" name="participant5.age" register={register} errors={errors}>
                  <input value={ageFor(dobFive)} readOnly />
                </Field>
                <Field label="Category" name="participant5.category" register={register} errors={errors}>
                  <input value={categoryFor(dobFive)} readOnly />
                </Field>
                <Field label="Gender *" name="participant5.gender" register={register} errors={errors}>
                  <select {...register('participant5.gender', { required: groupCount >= 5 ? 'Gender is required' : false })}>
                    <option value="">Select gender</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                  </select>
                </Field>
              </div>
            </>
          )}

          <hr />
          <h2>Parent / Guardian Details</h2>
          <div className={styles.twoColumns}>
            <Field label="Parent / Guardian Name *" name="guardian.name" rules={{ required: 'Guardian name is required' }} register={register} errors={errors} />
            <Field label="Mobile Number *" name="guardian.mobile" type="tel" inputMode="numeric" rules={{ required: 'Mobile number is required', pattern: { value: /^[6-9]\d{9}$/, message: 'Enter a valid 10-digit mobile number' } }} register={register} errors={errors} />
            <Field label="WhatsApp Number *" name="guardian.whatsapp" type="tel" inputMode="numeric" rules={{ required: 'WhatsApp number is required' }} register={register} errors={errors} />
            <Field label="Email *" name="guardian.email" type="email" rules={{ required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } }} register={register} errors={errors} />
          </div>
          <Field label="Address *" name="guardian.address" rules={{ required: 'Address is required' }} register={register} errors={errors}>
            <textarea rows="3" {...register('guardian.address', { required: 'Address is required' })} />
          </Field>

          <hr />
          <h2>Guru / Dance Institution</h2>
          <div className={styles.twoColumns}>
            <Field label="Guru Name *" name="performance.guruName" rules={{ required: 'Guru name is required' }} register={register} errors={errors} />
            <Field label="Dance Institution *" name="performance.academy" rules={{ required: 'Dance institution is required' }} register={register} errors={errors} />
          </div>

          <hr />
          <h2>Performance Details</h2>
          <div className={styles.twoColumns}>
            <Field label="Classical Dance Style *" name="performance.danceStyle" register={register} errors={errors}>
              <select {...register('performance.danceStyle', { required: 'Dance style is required' })}>
                <option value="">Select classical dance style</option>
                <option value="Kuchipudi">Kuchipudi</option>
                <option value="Bharatanatyam">Bharatanatyam</option>
                <option value="Andhra Natyam">Andhra Natyam</option>
              </select>
            </Field>
            <Field label="Item Name *" name="performance.item" rules={{ required: 'Item name is required' }} register={register} errors={errors} />
            <Field label="Performance Duration *" name="performance.duration" placeholder="Example: 07:30 or 8 mins" rules={{ required: 'Performance duration is required', validate: v => !!v?.trim() || 'Performance duration is required' }} register={register} errors={errors} />
            <Field label="Song / Composition Name" name="performance.song" placeholder="Song or composer" register={register} errors={errors} />
          </div>
          <Field label="Special Requirements" name="performance.specialRequirements" register={register} errors={errors}>
            <textarea rows="3" {...register('performance.specialRequirements')} />
          </Field>
          <div className={styles.noteBox}>
            <strong>Performance Note:</strong> There is no limit for performance, but management has the right to stop at any time if it is exceeding reasonable limits or if there is any vulgarity in performance.
          </div>

          <hr />
          <h2>Payment Details</h2>
          <p className={styles.paymentSummary}>
            Selected competition: <b>{competition === 'GROUP' ? `Group (${groupCount} Dancers)` : 'Solo'}</b><br />
            Registration Fee: <strong>₹{total.toLocaleString('en-IN')}</strong>
          </p>

          <div className={styles.paymentBox}>
            <button type="button" className={styles.qrThumb} onClick={() => setQrOpen(true)} aria-label="Click to pay: enlarge UPI QR code to scan">
              <img className={styles.qrImage} src={upiQrCode} alt="UPI QR code for payment" />
              <span className={styles.qrOverlay}>Tap to enlarge QR</span>
            </button>
            <div className={styles.paymentInstructions}>
              <p>Scan the QR code or copy the UPI ID below ({event.upiPayeeName}) to pay using GPay, PhonePe, Paytm, or any UPI app.</p>
              <div className={styles.upiRow}>
                <span className={styles.upiId}>{event.upiId}</span>
                <button
                  type="button"
                  className={`${styles.copyBtn} ${copiedUpi ? styles.copyBtnCopied : ''}`}
                  onClick={handleCopyUpi}
                >
                  {copiedUpi ? <><FaCheck /> Copied!</> : <><FaCopy /> Copy UPI ID</>}
                </button>
              </div>
              <p>Pay exactly <strong>₹{total.toLocaleString('en-IN')}</strong>, then enter the 12-digit UTR reference below and upload the payment screenshot.</p>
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

          <div className={`${styles.twoColumns} ${styles.paymentInputs}`}>
            <Field label="UPI Transaction / Reference No. (UTR) *" name="payment.utr" placeholder="12-digit UTR" inputMode="numeric" maxLength={12} rules={utrRules} register={register} errors={errors} />
            <div className={styles.row}>
              <label>Payment Screenshot *</label>
              <input type="file" accept="image/*" {...register('payment.screenshot', screenshotRules)} />
              {errors.payment?.screenshot?.message && <span className="error">{errors.payment.screenshot.message}</span>}
            </div>
          </div>

          <div className={styles.noteBox}>
            <p><strong>Awards &amp; Certificates:</strong> Prizes (1st, 2nd, and 3rd) will be awarded to winners in both Solo and Group categories. All participants will receive official <strong>Participation Certificates</strong>.</p>
            <p><strong>Performance Guideline:</strong> There is no limit for performance, but management has the right to stop at any time if it is exceeding reasonable limits or if there is any vulgarity in performance.</p>
          </div>

          <hr />
          <h2>Declaration</h2>
          <label className={styles.declaration}>
            <input type="checkbox" {...register('declaration', { required: 'Please accept the declaration' })} />
            I hereby declare that the information provided is true and I agree to follow all rules and regulations of Kalanilayam 2nd Dance Competition 2027.
          </label>
          {errors.declaration && <span className="error">{errors.declaration.message}</span>}

          <div className={styles.submit}>
            <button className="button" disabled={submitting}>
              {submitting ? 'Submitting…' : `Submit Registration (₹${total.toLocaleString('en-IN')})`}
            </button>
          </div>
        </form>
        <HangingBanner side="right" />
      </div>
    </section>
  );
}
