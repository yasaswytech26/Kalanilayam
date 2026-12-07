import { Router } from 'express';
import { paymentUpload } from '../middleware/upload.js';
import * as controller from '../controllers/registrationController.js';

const router = Router();
router.post('/', paymentUpload.single('screenshot'), controller.create);
router.get('/:registrationNumber/pdf', controller.downloadPdf);
router.get('/:registrationNumber', controller.getOne);

export default router;
