/**
 * Router Pesanan (Orders)
 */
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import {
  createOrder,
  deactivateOrder,
  getOrder,
  getOrders,
  getOrderSummary,
  trackOrder,
  updateOrderStatus,
} from '../controllers/order.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/roleGuard.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const paymentUploadDir = path.join(__dirname, '..', '..', 'uploads', 'payments');
if (!fs.existsSync(paymentUploadDir)) {
  fs.mkdirSync(paymentUploadDir, { recursive: true });
}

const paymentStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, paymentUploadDir);
  },
  filename(_req, file, cb) {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1e4);
    const ext = path.extname(file.originalname);
    cb(null, `proof-${timestamp}-${random}${ext}`);
  },
});

const uploadPayment = multer({
  storage: paymentStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const router = Router();

// Endpoint publik
router.post('/', createOrder);
router.get('/track', trackOrder);
router.get('/summary', authenticate, authorize('owner', 'admin'), getOrderSummary);
router.get('/:code', getOrder);

// Endpoint terproteksi
router.get('/', authenticate, authorize('owner', 'admin', 'kitchen'), getOrders);
router.patch('/:id/status', authenticate, authorize('admin', 'kitchen'), updateOrderStatus);
router.patch('/:id/deactivate', authenticate, authorize('admin'), deactivateOrder);
router.delete('/:id', authenticate, authorize('admin'), deactivateOrder);

// Upload bukti transfer pembayaran (Admin only)
router.post('/upload-proof', authenticate, authorize('admin'), uploadPayment.array('files', 5), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'Tidak ada file bukti yang diunggah.' });
  }
  const urls = req.files.map(f => `/uploads/payments/${f.filename}`);
  return res.json({ success: true, urls });
});

export default router;
