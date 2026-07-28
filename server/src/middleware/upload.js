import multer from 'multer';
import path from 'path';
import fs from 'fs';
const directory = path.resolve('uploads/payment'); fs.mkdirSync(directory, { recursive: true });
const storage = multer.diskStorage({ destination: directory, filename: (_, file, done) => done(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`) });
export const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024;
export const paymentUpload = multer({
  storage,
  limits: { fileSize: MAX_SCREENSHOT_SIZE },
  fileFilter: (_, file, done) => /^image\/(png|jpeg|webp)$/.test(file.mimetype)
    ? done(null, true)
    : done(Object.assign(new Error('Only PNG, JPEG or WEBP images are allowed.'), { status: 400 })),
});
