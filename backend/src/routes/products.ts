// src/routes/products.ts
import { Router } from 'express';
import { ProductsController } from '../controllers/productsController';
import { AuthMiddleware } from '../middleware/auth';

const router = Router();

/**
 * Products Routes
 * Base path: /api/v1/products
 */

// Public routes (no authentication required)
router.get('/', ProductsController.getProducts);
router.get('/featured', ProductsController.getFeaturedProducts);
router.get('/search', ProductsController.searchProducts);
router.get('/category/:categoryId', ProductsController.getProductsByCategory);
router.get('/slug/:slug', ProductsController.getProductBySlug);
router.get('/:id', ProductsController.getProductById);

// Optional authentication routes (user data enhances response but not required)
router.use(AuthMiddleware.optionalAuth);

// These routes work better with user context but don't require it
// (e.g., they might show wishlist status, personalized recommendations, etc.)
// For now, they're the same as above, but you can enhance them later

export default router;