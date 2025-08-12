// src/routes/orders.ts
import { Router } from 'express';
import { OrdersController } from '../controllers/ordersController';
import { AuthMiddleware } from '../middleware/auth';

const router = Router();

/**
 * Orders routes
 * All routes require authentication
 */

// Get user's orders with pagination and filtering
// GET /api/v1/orders?page=1&limit=10&status=pending
router.get('/', AuthMiddleware.authenticate, OrdersController.getUserOrders);

// Get order statistics for user
// GET /api/v1/orders/stats
router.get('/stats', AuthMiddleware.authenticate, OrdersController.getOrderStats);

// Get single order by ID
// GET /api/v1/orders/:id
router.get('/:id', AuthMiddleware.authenticate, OrdersController.getOrderById);

// Create new order from cart
// POST /api/v1/orders
router.post('/', AuthMiddleware.authenticate, OrdersController.createOrder);

// Update order status (for admin/payment webhooks)
// PATCH /api/v1/orders/:id/status
router.patch('/:id/status', OrdersController.updateOrderStatus);

// Cancel order
// DELETE /api/v1/orders/:id
router.delete('/:id', AuthMiddleware.authenticate, OrdersController.cancelOrder);

export default router;