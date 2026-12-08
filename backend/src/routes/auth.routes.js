/**
 * Routes Autentikasi
 * Endpoint untuk login, profil, dan perubahan password
 */
import { Router } from 'express';
import { login, getMe, changePassword } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validateLogin, handleValidation } from '../utils/validation.js';

const router = Router();

// POST /api/auth/login — Login (publik)
router.post('/login', validateLogin, handleValidation, login);

// GET /api/auth/me — Profil user (autentikasi)
router.get('/me', authenticate, getMe);

// PUT /api/auth/change-password — Ubah password (autentikasi)
router.put('/change-password', authenticate, changePassword);

export default router;
