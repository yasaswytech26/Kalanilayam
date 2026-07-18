import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const email = process.env.ADMIN_EMAIL;
if (!email || !process.env.ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
await prisma.admin.upsert({ where: { email }, update: {}, create: { email, passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12) } });
await prisma.$disconnect();
