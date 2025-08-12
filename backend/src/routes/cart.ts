// src/routes/cart.ts
import { Router } from 'express';
import { CartController } from '../controllers/cartController';
import { AuthMiddleware } from '../middleware/auth';

const router = Router();

/**
 * Shopping Cart routes
 * All routes require authentication
 */

// Get user's cart items with pricing and availability
// GET /api/v1/cart
router.get('/', AuthMiddleware.authenticate, CartController.getCartItems);

// Get cart item count (for header badge)
// GET /api/v1/cart/count
router.get('/count', AuthMiddleware.authenticate, CartController.getCartCount);

// Add item to cart
// POST /api/v1/cart/add
router.post('/add', AuthMiddleware.authenticate, CartController.addToCart);

// Update cart item quantity
// PUT /api/v1/cart/:id
router.put('/:id', AuthMiddleware.authenticate, CartController.updateCartItem);

// Remove specific item from cart
// DELETE /api/v1/cart/:id
router.delete('/:id', AuthMiddleware.authenticate, CartController.removeFromCart);

// Clear entire cart
// DELETE /api/v1/cart
router.delete('/', AuthMiddleware.authenticate, CartController.clearCart);

// Move item from cart to wishlist
// POST /api/v1/cart/:id/move-to-wishlist
router.post('/:id/move-to-wishlist', AuthMiddleware.authenticate, CartController.moveToWishlist);

export default router;