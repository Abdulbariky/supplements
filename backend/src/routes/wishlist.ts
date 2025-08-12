// src/routes/wishlist.ts
import { Router } from 'express';
import { WishlistController } from '../controllers/wishlistController';
import { AuthMiddleware } from '../middleware/auth';

const router = Router();

/**
 * Wishlist routes
 * All routes require authentication
 */

// Get user's wishlist items with product details
// GET /api/v1/wishlist
router.get('/', AuthMiddleware.authenticate, WishlistController.getWishlistItems);

// Get wishlist stats (total items, priorities, etc.)
// GET /api/v1/wishlist/stats
router.get('/stats', AuthMiddleware.authenticate, WishlistController.getWishlistStats);

// Get wishlist alerts (price drops, back in stock)
// GET /api/v1/wishlist/alerts
router.get('/alerts', AuthMiddleware.authenticate, WishlistController.getWishlistAlerts);

// Add item to wishlist
// POST /api/v1/wishlist
router.post('/', AuthMiddleware.authenticate, WishlistController.addToWishlist);

// Update wishlist item (priority, notes, notifications)
// PUT /api/v1/wishlist/:id
router.put('/:id', AuthMiddleware.authenticate, WishlistController.updateWishlistItem);

// Move item from wishlist to cart
// POST /api/v1/wishlist/:id/move-to-cart
router.post('/:id/move-to-cart', AuthMiddleware.authenticate, WishlistController.moveToCart);

// Remove specific item from wishlist
// DELETE /api/v1/wishlist/:id
router.delete('/:id', AuthMiddleware.authenticate, WishlistController.removeFromWishlist);

// Clear entire wishlist
// DELETE /api/v1/wishlist
router.delete('/', AuthMiddleware.authenticate, WishlistController.clearWishlist);

export default router;