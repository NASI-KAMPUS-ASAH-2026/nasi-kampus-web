/**
 * Routes Produk
 * Endpoint CRUD produk menu Nasi Kampus
 */
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/roleGuard.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Konfigurasi Multer ──────────────────────────────────
const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, path.join(__dirname, '..', '..', 'uploads', 'products'));
  },
  filename(_req, file, cb) {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `${timestamp}${ext}`);
  },
});

const upload = multer({
  storage,
  fileFilter(_req, file, cb) {
    const allowed = /jpeg|jpg|png|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);

    if (ext && mime) {
      cb(null, true);
    } else {
      cb(new Error('Hanya file gambar (jpeg, jpg, png, webp) yang diizinkan.'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // Maks 5MB
});

const router = Router();

// GET /api/products — Daftar produk (publik)
router.get('/', getProducts);

// GET /api/products/:slug — Detail produk (publik)
router.get('/:slug', getProduct);

// POST /api/products — Tambah produk (owner only)
router.post('/', authenticate, authorize('owner'), upload.single('image'), createProduct);

// PUT /api/products/:id — Update produk (owner only)
router.put('/:id', authenticate, authorize('owner'), upload.single('image'), updateProduct);

// DELETE /api/products/:id — Soft delete produk (owner only)
router.delete('/:id', authenticate, authorize('owner'), deleteProduct);

export default router;
