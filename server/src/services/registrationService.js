import prisma from '../utils/prisma.js';
import { verifyAndValidateRazorpayPayment } from './razorpayService.js';

export const includeRegistration = { participants: true, guardian: true, performance: true, payment: true };

export function categoryFor(age) {
  return age < 8 ? 'Not Eligible' : age <= 16 ? 'Juniors' : 'Seniors';
}

export function parseDate(value) {
  const match = /^(?:(\d{2})-(\d{2})-(\d{4})|(\d{4})-(\d{2})-(\d{2}))$/.exec(value || '');
  if (!match) return null;
  const [, day, month, year, isoYear, isoMonth, isoDay] = match;
  const date = new Date(`${year || isoYear}-${month || isoMonth}-${day || isoDay}T00:00:00`);
  return Number.isNaN(date.getTime()) || date.getDate() !== Number(day || isoDay) || date.getMonth() + 1 !== Number(month || isoMonth) ? null : date;
}

export function ageFor(value) {
  const d = parseDate(value);
  if (!d) return null;
  const eventDate = new Date('2027-01-23T00:00:00');
  let age = eventDate.getFullYear() - d.getFullYear();
  if (eventDate < new Date(eventDate.getFullYear(), d.getMonth(), d.getDate())) age--;
  return age;
}

export async function nextRegistrationNumber() {
  const year = 2027;
  const prefix = `KDC${year}-`;
  const latest = await prisma.registration.findFirst({
    where: { registrationNumber: { startsWith: prefix } },
    orderBy: { registrationNumber: 'desc' }
  });
  return `${prefix}${String((Number(latest?.registrationNumber.split('-')[1]) || 0) + 1).padStart(4, '0')}`;
}

export const CONVENIENCE_FEE = 0;
export const BASE_FEES = { SOLO: 2000, GROUP: 5000 };

const ALLOWED_STYLES = ['kuchipudi', 'bharatanatyam', 'bharatnatyam', 'andhra natyam', 'andram natyam'];

/**
 * Validates registration input before initiating payment or persisting a record.
 */
export function validateRegistrationData(data) {
  const deadline = new Date('2027-01-10T23:59:59+05:30');
  if (Date.now() > deadline.getTime()) {
    throw Object.assign(new Error('Registrations for this competition closed on 10 January 2027.'), { status: 400 });
  }

  const competition = data.competition === 'GROUP' ? 'GROUP' : 'SOLO';

  let people = [];
  if (competition === 'GROUP') {
    people = Array.isArray(data.participants) && data.participants.length
      ? data.participants
      : [data.participant, data.participant2, data.participant3, data.participant4, data.participant5].filter(Boolean);

    if (people.length < 3 || people.length > 5) {
      throw Object.assign(new Error('Group registration must have between 3 and 5 participants.'), { status: 400 });
    }
  } else {
    people = [data.participant || (Array.isArray(data.participants) ? data.participants[0] : null)].filter(Boolean);
    if (people.length !== 1) {
      throw Object.assign(new Error('Solo registration requires exactly 1 participant.'), { status: 400 });
    }
  }

  if (people.some(p => !p?.name?.trim() || !p?.dateOfBirth)) {
    throw Object.assign(new Error('Participant information is incomplete.'), { status: 400 });
  }

  const participants = people.map((p, i) => {
    const dateOfBirth = parseDate(p.dateOfBirth);
    const age = ageFor(p.dateOfBirth);
    if (!dateOfBirth) throw Object.assign(new Error('Date of birth must use DD-MM-YYYY format.'), { status: 400 });
    return {
      name: p.name.trim(),
      gender: p.gender || 'Not specified',
      dateOfBirth,
      age,
      category: categoryFor(age),
      position: i + 1
    };
  });

  if (participants.some(p => p.category === 'Not Eligible' || p.age < 8)) {
    throw Object.assign(new Error('All participants must be at least 8 years old on 23 January 2027.'), { status: 400 });
  }

  const guardian = data.guardian || {};
  if (!guardian.name?.trim() || !guardian.mobile?.trim() || !guardian.whatsapp?.trim() || !guardian.email?.trim() || !guardian.address?.trim()) {
    throw Object.assign(new Error('Parent / Guardian details are incomplete.'), { status: 400 });
  }

  const performance = data.performance || {};
  if (!performance.guruName?.trim() || !performance.academy?.trim() || !performance.item?.trim()) {
    throw Object.assign(new Error('Guru, institution, and item details are required.'), { status: 400 });
  }

  const styleNormalized = (performance.danceStyle || '').toLowerCase().trim();
  if (!ALLOWED_STYLES.includes(styleNormalized)) {
    throw Object.assign(new Error('Dance style must be Kuchipudi, Bharatanatyam, or Andhra Natyam.'), { status: 400 });
  }

  if (!performance.duration || !performance.duration.trim()) {
    throw Object.assign(new Error('Performance duration is required.'), { status: 400 });
  }

  return {
    competition,
    participants,
    amount: BASE_FEES[competition],
    guardian: {
      name: guardian.name.trim(),
      mobile: guardian.mobile.trim(),
      whatsapp: guardian.whatsapp.trim(),
      email: guardian.email.trim(),
      address: guardian.address.trim()
    },
    performance: {
      danceStyle: performance.danceStyle.trim(),
      guruName: performance.guruName.trim(),
      academy: performance.academy.trim(),
      item: performance.item.trim(),
      song: (performance.song || '').trim(),
      duration: performance.duration.trim(),
      specialRequirements: performance.specialRequirements ? performance.specialRequirements.trim() : null
    }
  };
}

/**
 * Verifies Razorpay payment and creates the registration record in a single database transaction.
 */
export async function createRegistration(data, paymentDetails, verifyPayment = verifyAndValidateRazorpayPayment) {
  const validated = validateRegistrationData(data);

  const verifiedPayment = await verifyPayment({
    razorpay_order_id: paymentDetails?.razorpay_order_id,
    razorpay_payment_id: paymentDetails?.razorpay_payment_id,
    razorpay_signature: paymentDetails?.razorpay_signature,
    expectedAmountRupees: validated.amount
  });

  const duplicate = await prisma.payment.findFirst({
    where: {
      OR: [
        { razorpayPaymentId: verifiedPayment.razorpayPaymentId },
        { razorpayOrderId: verifiedPayment.razorpayOrderId }
      ]
    }
  });
  if (duplicate) {
    throw Object.assign(new Error('This payment has already been used for a registration.'), { status: 409 });
  }

  try {
    return await prisma.registration.create({
      data: {
        registrationNumber: await nextRegistrationNumber(),
        competition: validated.competition,
        status: 'CONFIRMED',
        participants: { create: validated.participants },
        guardian: { create: validated.guardian },
        performance: { create: validated.performance },
        payment: {
          create: {
            amount: validated.amount,
            method: 'RAZORPAY',
            razorpayOrderId: verifiedPayment.razorpayOrderId,
            razorpayPaymentId: verifiedPayment.razorpayPaymentId,
            razorpaySignature: verifiedPayment.razorpaySignature
          }
        }
      },
      include: includeRegistration
    });
  } catch (error) {
    if (error.code === 'P2002') {
      throw Object.assign(new Error('This payment has already been used for a registration.'), { status: 409 });
    }
    throw error;
  }
}
