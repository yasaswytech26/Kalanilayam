import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const middlewareDir = path.dirname(fileURLToPath(import.meta.url));
const directory = path.resolve(middlewareDir, '../../uploads/payment');
fs.mkdirSync(directory, { recursive: true });

const storage = multer.diskStorage({
  destination: directory,
  filename: (_, file, done) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    done(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

export const MAX_SCREENSHOT_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME = /^image\/(png|jpe?g|webp|heic|heif)$/i;
const ALLOWED_EXT = /\.(png|jpe?g|webp|heic|heif)$/i;

export const paymentUpload = multer({
  storage,
  limits: { fileSize: MAX_SCREENSHOT_SIZE },
  fileFilter: (_, file, done) => {
    const mimeOk = ALLOWED_MIME.test(file.mimetype || '');
    const extOk = ALLOWED_EXT.test(file.originalname || '');
    if (mimeOk || ((!file.mimetype || file.mimetype === 'application/octet-stream') && extOk)) {
      return done(null, true);
    }
    return done(Object.assign(new Error('Only PNG, JPEG, WEBP, or HEIC images are allowed.'), { status: 400 }));
  }
});
