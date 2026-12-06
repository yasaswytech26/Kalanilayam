import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const utilsDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(utilsDir, '../../.env') });
