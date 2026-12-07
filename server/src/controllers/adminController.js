import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import bcrypt from 'bcrypt'; import jwt from 'jsonwebtoken'; import prisma from '../utils/prisma.js'; import { includeRegistration } from '../services/registrationService.js';
const controllerDir = path.dirname(fileURLToPath(import.meta.url));
export async function login(req, res, next) { try { const admin = await prisma.admin.findUnique({ where: { email: req.body.email } }); if (!admin || !(await bcrypt.compare(req.body.password, admin.passwordHash))) return res.status(401).json({ message: 'Invalid email or password.' }); res.json({ token: jwt.sign({ id: admin.id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '8h' }) }); } catch (e) { next(e); } }
export async function dashboard(req, res, next) {
  try {
    const { search = '', status, event = '' } = req.query;
    const where = {
      ...(status ? { status } : {}),
      ...(event && event !== 'ALL' ? { registrationNumber: { startsWith: event } } : {}),
      ...(search ? {
        OR: [
          { registrationNumber: { contains: search } },
          { participants: { some: { name: { contains: search } } } }
        ]
      } : {})
    };
    const [registrations, counts] = await Promise.all([
      prisma.registration.findMany({ where, include: includeRegistration, orderBy: { createdAt: 'desc' } }),
      prisma.registration.groupBy({
        by: ['status'],
        where: event && event !== 'ALL' ? { registrationNumber: { startsWith: event } } : undefined,
        _count: true
      })
    ]);
    res.json({ registrations, statistics: Object.fromEntries(counts.map(x => [x.status, x._count])) });
  } catch (e) {
    next(e);
  }
}
export async function updateStatus(req, res, next) { try { res.json(await prisma.registration.update({ where: { id: req.params.id }, data: { status: req.body.status }, include: includeRegistration })); } catch (e) { next(e); } }
export async function assignSlot(req, res, next) { try {
  const slotNumber = Number(req.body.slotNumber);
  const slot = req.body.slot ? new Date(req.body.slot) : null;
  if (!Number.isInteger(slotNumber) || slotNumber < 1) throw Object.assign(new Error('A valid slot number is required.'), { status: 400 });
  if (!slot || Number.isNaN(slot.getTime())) throw Object.assign(new Error('A valid slot date & time is required.'), { status: 400 });
  if (slot.getTime() < Date.now()) throw Object.assign(new Error('Slot date & time cannot be in the past.'), { status: 400 });
  const numberClash = await prisma.registration.findFirst({ where: { slotNumber, id: { not: req.params.id } }, include: { participants: true } });
  if (numberClash) throw Object.assign(new Error(`Slot ${slotNumber} is already assigned to ${numberClash.participants.map(p => p.name).join(' & ')} (${numberClash.registrationNumber}).`), { status: 409 });
  const timeClash = await prisma.registration.findFirst({ where: { slot, id: { not: req.params.id } }, include: { participants: true } });
  if (timeClash) throw Object.assign(new Error(`This time is already taken by Slot ${timeClash.slotNumber} — ${timeClash.participants.map(p => p.name).join(' & ')} (${timeClash.registrationNumber}). Two performances can't share the same slot time.`), { status: 409 });
  res.json(await prisma.registration.update({ where: { id: req.params.id }, data: { slotNumber, slot }, include: includeRegistration }));
} catch (e) { next(e); } }
export async function deleteRegistration(req, res, next) { try {
  const registration = await prisma.registration.findUnique({ where: { id: req.params.id }, include: { payment: true } });
  if (!registration) throw Object.assign(new Error('Registration not found.'), { status: 404 });
  await prisma.registration.delete({ where: { id: req.params.id } });
  if (registration.payment?.screenshotPath) {
    const cleanRel = registration.payment.screenshotPath.replace(/^\/+/, '');
    fs.unlink(path.resolve(controllerDir, '../..', cleanRel), () => {});
  }
  res.status(204).end();
} catch (e) { next(e); } }
function calculateAgeYearsMonths(dobInput, eventDate) {
  if (!dobInput) return '';
  const dob = dobInput instanceof Date ? dobInput : new Date(dobInput);
  if (isNaN(dob.getTime())) return '';

  let years = eventDate.getFullYear() - dob.getFullYear();
  let months = eventDate.getMonth() - dob.getMonth();
  let days = eventDate.getDate() - dob.getDate();

  if (days < 0) {
    months--;
  }
  if (months < 0) {
    years--;
    months += 12;
  }

  if (years < 0) return '0 Years 0 Months';
  return `${years} Years ${months} Months`;
}

export async function exportRows(req, res, next) {
  try {
    const { event = '', search = '', status = '', competition = '', guru = '', category = '' } = req.query;
    const where = {
      ...(status ? { status } : {}),
      ...(event && event !== 'ALL' ? { registrationNumber: { startsWith: event } } : {}),
      ...(competition && competition !== 'ALL' ? { competition: { equals: competition } } : {}),
      ...(guru ? { performance: { guruName: { contains: guru } } } : {}),
      ...(category && category !== 'ALL' ? { participants: { some: { category: { contains: category } } } } : {}),
      ...(search ? {
        OR: [
          { registrationNumber: { contains: search } },
          { participants: { some: { name: { contains: search } } } },
          { performance: { guruName: { contains: search } } }
        ]
      } : {})
    };
    const rows = await prisma.registration.findMany({ where, include: includeRegistration, orderBy: { createdAt: 'desc' } });
    const csv = ['Registration ID,Name,Contact,Guru,Place,Age'];

    rows.forEach(r => {
      const eventDate = r.registrationNumber?.startsWith('KDC2026')
        ? new Date('2026-09-06T00:00:00')
        : new Date('2027-01-23T00:00:00');
      const contact = r.guardian?.mobile || r.guardian?.whatsapp || '';
      const guruName = r.performance?.guruName || '';
      const place = (r.guardian?.address || '').replace(/[\r\n]+/g, ' ').trim();

      if (r.participants && r.participants.length > 0) {
        r.participants.forEach(p => {
          const ageStr = calculateAgeYearsMonths(p.dateOfBirth, eventDate);
          csv.push([r.registrationNumber, p.name, contact, guruName, place, ageStr].map(v => `"${String(v || '').replaceAll('"', '""')}"`).join(','));
        });
      } else {
        csv.push([r.registrationNumber, '', contact, guruName, place, ''].map(v => `"${String(v || '').replaceAll('"', '""')}"`).join(','));
      }
    });

    res.type('text/csv').attachment(`kalanilayam-registrations${event ? `-${event.toLowerCase()}` : ''}.csv`).send(csv.join('\n'));
  } catch (e) {
    next(e);
  }
}
