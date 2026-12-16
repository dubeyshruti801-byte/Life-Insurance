import { Router } from 'express';
import { timelineController } from '../controllers/timelineController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/:policyId', timelineController.get);

export default router;
