import { Router } from 'express';
import authRoutes from './authRoutes.js';
import accessRequestRoutes from './accessRequestRoutes.js';
import userRoutes from './userRoutes.js';
import planRoutes from './planRoutes.js';
import quoteRoutes from './quoteRoutes.js';
import proposalRoutes from './proposalRoutes.js';
import policyRoutes from './policyRoutes.js';
import proposerRoutes from './proposerRoutes.js';
import systemRoutes from './systemRoutes.js';
import installmentRoutes from './installmentRoutes.js';
import receiptRoutes from './receiptRoutes.js';
import revivalRoutes from './revivalRoutes.js';
import maturityRoutes from './maturityRoutes.js';
import claimRoutes from './claimRoutes.js';
import timelineRoutes from './timelineRoutes.js';
import surrenderRoutes from './surrenderRoutes.js';
import loanRoutes from './loanRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import reportRoutes from './reportRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok' }, message: '' });
});

router.use('/auth', authRoutes);
router.use('/accessRequests', accessRequestRoutes);
router.use('/users', userRoutes);
router.use('/plans', planRoutes);
router.use('/quotes', quoteRoutes);
router.use('/proposals', proposalRoutes);
router.use('/policies', policyRoutes);
router.use('/proposers', proposerRoutes);
router.use('/system', systemRoutes);
router.use('/installments', installmentRoutes);
router.use('/receipts', receiptRoutes);
router.use('/revivals', revivalRoutes);
router.use('/maturity', maturityRoutes);
router.use('/claims', claimRoutes);
router.use('/timeline', timelineRoutes);
router.use('/surrenders', surrenderRoutes);
router.use('/loans', loanRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);

export default router;
