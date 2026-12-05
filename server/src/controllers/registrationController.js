import prisma from '../utils/prisma.js';
import { createRegistration, includeRegistration, validateRegistrationData } from '../services/registrationService.js';
import { createRazorpayOrder } from '../services/razorpayService.js';
import { acknowledgementPdf } from '../utils/pdf.js';

export async function createOrder(req, res, next) {
  try {
    const validated = validateRegistrationData(req.body || {});
    const order = await createRazorpayOrder({
      amountInRupees: validated.amount,
      competition: validated.competition,
      guardian: validated.guardian
    });
    res.json(order);
  } catch (e) {
    next(e);
  }
}

export async function create(req, res, next) {
  try {
    const data = typeof req.body?.payload === 'string' ? JSON.parse(req.body.payload) : (req.body || {});
    const created = await createRegistration(data, data.payment);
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
