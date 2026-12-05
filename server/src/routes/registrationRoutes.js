import { Router } from 'express';
import * as controller from '../controllers/registrationController.js';

const router = Router();
router.post('/create-order', controller.createOrder);
router.post('/', controller.create);
router.get('/:registrationNumber/pdf', controller.downloadPdf);
router.get('/:registrationNumber', controller.getOne);

export default router;
