import multer from 'multer';
import path from 'path';
import fs from 'fs';
const directory = path.resolve('uploads/payment'); fs.mkdirSync(directory, { recursive: true });
const storage = multer.diskStorage({ destination: directory, filename: (_, file, done) => done(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`) });
export const paymentUpload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_, file, done) => done(null, /^image\/(png|jpeg|webp)$/.test(file.mimetype)) });
