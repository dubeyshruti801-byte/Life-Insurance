import { Router } from 'express';
import { surrenderController } from '../controllers/surrenderController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/value/:policyId', surrenderController.value);
router.post('/', requireRole('AGENT', 'CUSTOMER'), surrenderController.create);
router.get('/', surrenderController.list);
router.patch('/:id/decision', requireRole('CLAIMS_OFFICER'), surrenderController.decide);

export default router;
