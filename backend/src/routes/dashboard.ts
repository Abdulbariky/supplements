// ================================
// backend/src/routes/dashboard.ts - Missing dashboard routes
// ================================
import { Router } from 'express';
import { DashboardController } from '../controllers/dashboardController';
import { AuthMiddleware } from '../middleware/auth';

const router = Router();

/**
 * Dashboard routes - Require authentication
 * Base path: /api/v1/dashboard
 */

/**
 * GET /api/v1/dashboard
 * Get dashboard data based on user role
 */
router.get('/', AuthMiddleware.authenticate, DashboardController.getDashboard);

/**
 * GET /api/v1/dashboard/user/overview
 * Get user-specific dashboard overview
 */
router.get('/user/overview', AuthMiddleware.authenticate, DashboardController.getUserOverview);

/**
 * GET /api/v1/dashboard/admin/overview  
 * Get admin overview stats (basic version)
 */
router.get('/admin/overview', AuthMiddleware.authenticate, DashboardController.getAdminOverview);

export default router;