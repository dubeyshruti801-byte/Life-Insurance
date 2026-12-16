import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { quoteController, quoteSchema } from '../controllers/quoteController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();
const publicQuoteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/public', publicQuoteLimiter, validate(quoteSchema), quoteController.calculatePublic);
router.post('/', requireAuth, validate(quoteSchema), quoteController.calculate);

export default router;
