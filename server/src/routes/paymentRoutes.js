import { Router } from 'express';
import { createOrder, verifyAndRegister } from '../controllers/paymentController.js';
const router = Router();
router.post('/order', createOrder);
router.post('/verify', verifyAndRegister);
export default router;
