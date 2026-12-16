import { Router } from 'express';
import { receiptController } from '../controllers/receiptController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.post('/', requireRole('CASHIER', 'AGENT'), receiptController.create);
router.get('/', receiptController.list);
router.get('/:id', receiptController.getById);
router.post('/:id/reverse', requireRole('CASHIER'), receiptController.reverse);

export default router;
