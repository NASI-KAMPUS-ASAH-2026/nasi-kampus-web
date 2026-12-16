/**
 * Router Manajemen Akun (Users)
 * Hanya dapat diakses oleh Owner
 */
import { Router } from 'express';
import {
  createUser,
  getUsers,
  toggleUserStatus,
  updateUser,
} from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/roleGuard.js';
import {
  handleValidation,
  validateCreateUser,
  validateUpdateUser,
} from '../utils/validation.js';

const router = Router();

router.use(authenticate);
router.use(authorize('owner'));

router.get('/', getUsers);
router.post('/', validateCreateUser, handleValidation, createUser);
router.put('/:id', validateUpdateUser, handleValidation, updateUser);
router.patch('/:id/status', toggleUserStatus);

export default router;
