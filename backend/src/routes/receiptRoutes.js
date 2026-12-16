import { Router } from 'express';
import {
  receiptController,
  createReceiptSchema,
  reverseReceiptSchema,
} from '../controllers/receiptController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireAuth);
router.post('/', requireRole('CASHIER', 'AGENT'), validate(createReceiptSchema), receiptController.create);
router.get('/', receiptController.list);
router.get('/:id', receiptController.getById);
router.post('/:id/reverse', requireRole('CASHIER'), validate(reverseReceiptSchema), receiptController.reverse);

export default router;
