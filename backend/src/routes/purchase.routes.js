/**
 * Router Transaksi Pembelian Bahan Baku (Purchases)
 */
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const purchaseUploadDir = path.join(__dirname, '..', '..', 'uploads', 'purchases');
if (!fs.existsSync(purchaseUploadDir)) {
  fs.mkdirSync(purchaseUploadDir, { recursive: true });
}

const receiptStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, purchaseUploadDir);
  },
  filename(_req, file, cb) {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1e4);
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `receipt-${timestamp}-${random}${ext}`);
  },
});

const uploadReceipt = multer({
  storage: receiptStorage,
  fileFilter(_req, file, cb) {
    const allowedExt = /\.(jpeg|jpg|png|webp)$/i;
    const allowedMime = /^image\/(jpeg|jpg|png|webp)$/i;
    const extValid = allowedExt.test(path.extname(file.originalname));
    const mimeValid = allowedMime.test(file.mimetype);

    if (extValid && mimeValid) {
      cb(null, true);
    } else {
      const err = new Error('Hanya file gambar (JPG, JPEG, PNG, WEBP) yang diizinkan untuk foto struk.');
      err.statusCode = 400;
      cb(err);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // Maks 5MB
});

const router = Router();

router.use(authenticate);

router.get('/summary', getPurchaseSummary);
router.get('/', getPurchases);
router.get('/:id', getPurchase);

// Upload foto struk pembelian bahan baku
router.post(
  '/upload-receipt',
  authorize('owner', 'admin', 'kitchen'),
  (req, res, next) => {
    uploadReceipt.single('receipt')(req, res, (err) => {
      if (err) {
        const message =
          err.code === 'LIMIT_FILE_SIZE'
            ? 'Ukuran foto struk maksimal 5MB.'
            : err.message || 'Gagal mengunggah foto struk.';
        return res.status(err.statusCode || 400).json({ success: false, message });
      }
      next();
    });
  },
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada file foto struk yang diunggah.',
      });
    }
    return res.json({
      success: true,
      url: `/uploads/purchases/${req.file.filename}`,
    });
  }
);

// Pembuatan & pembaruan pembelian oleh Admin, Owner, atau Kitchen
router.post('/', authorize('owner', 'admin', 'kitchen'), validatePurchase, handleValidation, createPurchase);
router.put('/:id', authorize('owner', 'admin', 'kitchen'), validatePurchase, handleValidation, updatePurchase);

export default router;
