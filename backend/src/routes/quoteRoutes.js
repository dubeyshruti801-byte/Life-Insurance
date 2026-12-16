import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { quoteController } from '../controllers/quoteController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();
const publicQuoteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/public', publicQuoteLimiter, quoteController.calculatePublic);
router.post('/', requireAuth, quoteController.calculate);

export default router;
