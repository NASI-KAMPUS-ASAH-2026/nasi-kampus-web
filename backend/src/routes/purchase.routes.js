/**
 * Router Transaksi Pembelian Bahan Baku (Purchases)
 */
import { Router } from 'express';
import {
  createPurchase,
  getPurchase,
  getPurchases,
  getPurchaseSummary,
  updatePurchase,
} from '../controllers/purchase.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/roleGuard.js';
import { handleValidation, validatePurchase } from '../utils/validation.js';

const router = Router();

router.use(authenticate);

router.get('/summary', getPurchaseSummary);
router.get('/', getPurchases);
router.get('/:id', getPurchase);

// Pembuatan & pembaruan pembelian oleh Admin, Owner, atau Kitchen
router.post('/', authorize('owner', 'admin', 'kitchen'), validatePurchase, handleValidation, createPurchase);
router.put('/:id', authorize('owner', 'admin', 'kitchen'), validatePurchase, handleValidation, updatePurchase);

export default router;
