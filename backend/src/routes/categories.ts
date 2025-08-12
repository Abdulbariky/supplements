// src/routes/categories.ts
import { Router } from 'express';
import { CategoriesController } from '../controllers/categoriesController';
import { AuthMiddleware } from '../middleware/auth';

const router = Router();

/**
 * Categories Routes
 * Base path: /api/v1/categories
 */

// Public routes (no authentication required)
router.get('/', CategoriesController.getCategories);
router.get('/featured', CategoriesController.getFeaturedCategories);
router.get('/stats', CategoriesController.getCategoryStats);
router.get('/with-products', CategoriesController.getCategoriesWithProducts);
router.get('/slug/:slug', CategoriesController.getCategoryBySlug);
router.get('/:id', CategoriesController.getCategoryById);

export default router;