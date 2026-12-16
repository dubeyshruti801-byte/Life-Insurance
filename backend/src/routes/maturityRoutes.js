import { Router } from 'express';
import { maturityController } from '../controllers/maturityController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/:policyId', maturityController.get);

export default router;
