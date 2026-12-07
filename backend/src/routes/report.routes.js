/**
 * Router Laporan (Reports)
 */
import { Router } from 'express';
import { getKitchenReport, getOwnerReport } from '../controllers/report.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/roleGuard.js';

const router = Router();

router.use(authenticate);

router.get('/kitchen', authorize('kitchen', 'owner', 'admin'), getKitchenReport);
router.get('/owner', authorize('owner', 'admin'), getOwnerReport);

export default router;
