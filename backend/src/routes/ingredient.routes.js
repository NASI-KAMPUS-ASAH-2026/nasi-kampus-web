/**
 * Router Bahan Baku (Ingredients)
 */
import { Router } from 'express';
import {
  createIngredient,
  getIngredient,
  getIngredients,
  getStockSummary,
  toggleIngredientStatus,
  updateIngredient,
} from '../controllers/ingredient.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/roleGuard.js';
import { handleValidation, validateIngredient } from '../utils/validation.js';

const router = Router();

// Semua endpoint bahan baku memerlukan autentikasi
router.use(authenticate);

router.get('/summary', getStockSummary);
router.get('/', getIngredients);
router.get('/:id', getIngredient);

// Khusus Owner
router.post('/', authorize('owner'), validateIngredient, handleValidation, createIngredient);
router.put('/:id', authorize('owner'), validateIngredient, handleValidation, updateIngredient);
router.patch('/:id/status', authorize('owner'), toggleIngredientStatus);

export default router;
