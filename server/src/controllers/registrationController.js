import prisma from '../utils/prisma.js';
import { createRegistration, includeRegistration } from '../services/registrationService.js';
import { acknowledgementPdf } from '../utils/pdf.js';

export async function create(req, res, next) {
  try {
    const data = JSON.parse(req.body.payload || '{}');
    if (!req.file) throw Object.assign(new Error('Payment screenshot is required.'), { status: 400 });
    const created = await createRegistration(data, {
      utr: data.payment?.utr,
      screenshotPath: `/uploads/payment/${req.file.filename}`
    });
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
}

export async function getOne(req, res, next) {
  try {
    const item = await prisma.registration.findUnique({
      where: { registrationNumber: req.params.registrationNumber },
      include: includeRegistration
    });
    if (!item) return res.status(404).json({ message: 'Registration not found.' });
    res.json(item);
  } catch (e) {
    next(e);
  }
}

export async function downloadPdf(req, res, next) {
  try {
    const item = await prisma.registration.findUnique({
      where: { registrationNumber: req.params.registrationNumber },
      include: includeRegistration
    });
    if (!item) return res.status(404).json({ message: 'Registration not found.' });
    const bytes = await acknowledgementPdf(item);
    res.type('application/pdf').attachment(`${item.registrationNumber}.pdf`).send(Buffer.from(bytes));
  } catch (e) {
    next(e);
  }
}
