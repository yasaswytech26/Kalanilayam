import fs from 'fs'; import path from 'path'; import bcrypt from 'bcrypt'; import jwt from 'jsonwebtoken'; import prisma from '../utils/prisma.js'; import { includeRegistration } from '../services/registrationService.js';
export async function login(req, res, next) { try { const admin = await prisma.admin.findUnique({ where: { email: req.body.email } }); if (!admin || !(await bcrypt.compare(req.body.password, admin.passwordHash))) return res.status(401).json({ message: 'Invalid email or password.' }); res.json({ token: jwt.sign({ id: admin.id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '8h' }) }); } catch (e) { next(e); } }
export async function dashboard(req, res, next) { try { const { search = '', status } = req.query; const where = { ...(status ? { status } : {}), ...(search ? { OR: [{ registrationNumber: { contains: search } }, { participants: { some: { name: { contains: search } } } }] } : {}) }; const [registrations, counts] = await Promise.all([prisma.registration.findMany({ where, include: includeRegistration, orderBy: { createdAt: 'desc' } }), prisma.registration.groupBy({ by: ['status'], _count: true })]); res.json({ registrations, statistics: Object.fromEntries(counts.map(x => [x.status, x._count])) }); } catch (e) { next(e); } }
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
  if (registration.payment?.screenshotPath) fs.unlink(path.resolve('.' + registration.payment.screenshotPath), () => {});
  res.status(204).end();
} catch (e) { next(e); } }
export async function exportRows(req, res, next) { try { const rows = await prisma.registration.findMany({ include: includeRegistration, orderBy: { createdAt: 'desc' } }); const csv = ['Registration ID,Competition,Participant,Guardian,Mobile,Amount,UTR,Slot Number,Slot Time,Status']; rows.forEach(r => csv.push([r.registrationNumber,r.competition,r.participants.map(p=>p.name).join(' & '),r.guardian.name,r.guardian.mobile,r.payment.amount,r.payment.utr,r.slotNumber||'',r.slot?new Date(r.slot).toLocaleString():'',r.status].map(v => `"${String(v).replaceAll('"','""')}"`).join(','))); res.type('text/csv').attachment('kalanilayam-registrations.csv').send(csv.join('\n')); } catch (e) { next(e); } }
