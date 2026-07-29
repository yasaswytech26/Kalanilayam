import prisma from '../utils/prisma.js';

export const includeRegistration = { participants: true, guardian: true, performance: true, payment: true };
export function categoryFor(age) { return age < 4 ? 'Not Eligible' : age <= 10 ? 'Sub Junior' : age <= 16 ? 'Junior' : 'Senior'; }
export function parseDate(value) { const match = /^(?:(\d{2})-(\d{2})-(\d{4})|(\d{4})-(\d{2})-(\d{2}))$/.exec(value || ''); if (!match) return null; const [, day, month, year, isoYear, isoMonth, isoDay] = match; const date = new Date(`${year || isoYear}-${month || isoMonth}-${day || isoDay}T00:00:00`); return Number.isNaN(date.getTime()) || date.getDate() !== Number(day || isoDay) || date.getMonth() + 1 !== Number(month || isoMonth) ? null : date; }
export function ageFor(value) { const d = parseDate(value); if (!d) return null; const eventDate = new Date('2026-09-06T00:00:00'); let age = eventDate.getFullYear() - d.getFullYear(); if (eventDate < new Date(eventDate.getFullYear(), d.getMonth(), d.getDate())) age--; return age; }
export async function nextRegistrationNumber() {
  const year = new Date().getFullYear(); const prefix = `KDC${year}-`;
  const latest = await prisma.registration.findFirst({ where: { registrationNumber: { startsWith: prefix } }, orderBy: { registrationNumber: 'desc' } });
  return `${prefix}${String((Number(latest?.registrationNumber.split('-')[1]) || 0) + 1).padStart(4, '0')}`;
}
export const CONVENIENCE_FEE = 50;
export const BASE_FEES = { SOLO: 2000, DUET: 3000 };

export async function createRegistration(data, paymentDetails) {
  const competition = data.competition === 'DUET' ? 'DUET' : 'SOLO';
  const people = [data.participant, ...(competition === 'DUET' ? [data.participant2] : [])];
  if (people.some(p => !p?.name || !p?.dateOfBirth)) throw Object.assign(new Error('Participant information is incomplete.'), { status: 400 });
  const participants = people.map((p, i) => { const dateOfBirth = parseDate(p.dateOfBirth); const age = ageFor(p.dateOfBirth); if (!dateOfBirth) throw Object.assign(new Error('Date of birth must use DD-MM-YYYY format.'), { status: 400 }); return { name: p.name.trim(), gender: p.gender, dateOfBirth, age, category: categoryFor(age), position: i + 1 }; });
  if (participants.some(p => p.category === 'Not Eligible')) throw Object.assign(new Error('Participants must be at least 4 years old on 6 September 2026.'), { status: 400 });
  if (competition === 'DUET' && participants[0].category !== participants[1].category) throw Object.assign(new Error('Both duet participants must be in the same age category.'), { status: 400 });
  if (!/^(?:0[0-5]:[0-5]\d|06:00)$/.test(data.performance?.duration || '')) throw Object.assign(new Error('Performance duration must be between 00:00 and 06:00.'), { status: 400 });
  if (!/^\d{12}$/.test(paymentDetails.utr || '')) throw Object.assign(new Error('Enter a valid 12-digit UPI reference number (UTR).'), { status: 400 });
  if (!paymentDetails.screenshotPath) throw Object.assign(new Error('Payment screenshot is required.'), { status: 400 });
  const duplicate = await prisma.payment.findFirst({ where: { utr: paymentDetails.utr } });
  if (duplicate) throw Object.assign(new Error('This UTR has already been used for another registration.'), { status: 409 });
  try {
    return await prisma.registration.create({ data: {
      registrationNumber: await nextRegistrationNumber(), competition,
      participants: { create: participants },
      guardian: { create: data.guardian }, performance: { create: { ...data.performance, song: data.performance.song || '' } },
      payment: { create: { amount: BASE_FEES[competition] + CONVENIENCE_FEE, utr: paymentDetails.utr, screenshotPath: paymentDetails.screenshotPath } }
    }, include: includeRegistration });
  } catch (error) {
    if (error.code === 'P2002' && error.meta?.target?.includes('utr')) throw Object.assign(new Error('This UTR has already been used for another registration.'), { status: 409 });
    throw error;
  }
}
