import { Router } from 'express';
import { z } from 'zod';
import { loanController } from '../controllers/loanController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const createSchema = z
  .object({
    policyId: z.coerce.number().int().positive('Policy ID is required.'),
    amount: z.coerce.number().positive('Loan amount must be greater than zero.').optional(),
    principalRequested: z.coerce.number().positive('Loan amount must be greater than zero.').optional(),
  })
  .refine((v) => (v.amount ?? v.principalRequested) != null, {
    message: 'Loan amount is required.',
    path: ['amount'],
  });

const decideSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  approvedAmount: z.coerce.number().positive('Approved amount must be greater than zero.').nullable().optional(),
  reason: z.string().trim().max(300).nullable().optional(),
});

const repaySchema = z.object({
  amount: z.coerce.number().positive('Repayment amount must be greater than zero.'),
  paymentMethod: z.enum(['CASH', 'CHEQUE', 'UPI', 'NET_BANKING']),
  referenceNumber: z.string().trim().max(60).nullable().optional(),
});

const router = Router();

router.use(requireAuth);
router.get('/eligibility/:policyId', loanController.eligibility);
router.post('/', requireRole('CUSTOMER'), validate(createSchema), loanController.create);
router.get('/', loanController.list);
router.get('/:id', loanController.getById);
router.patch('/:id/decision', requireRole('CLAIMS_OFFICER'), validate(decideSchema), loanController.decide);
router.post('/:id/repayments', requireRole('CUSTOMER', 'CASHIER'), validate(repaySchema), loanController.repay);

export default router;
