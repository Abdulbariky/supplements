// ================================
// BACKEND - Update src/routes/index.ts (Add new routes)
// ================================
import { Router } from 'express';
import { ResponseUtils } from '../utils/response';


// Import route modules
import authRoutes from './auth';
import userRoutes from './users';
import productRoutes from './products';
import categoryRoutes from './categories';
import cartRoutes from './cart';
import orderRoutes from './orders';
import dashboardRoutes from './dashboard'; // NEW
import adminRoutes from './admin'; // NEW

const router = Router();

/**
 * API Health Check
 */
router.get('/health', (req, res) => {
  ResponseUtils.success(res, 'API is healthy', {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

/**
 * API Information
 */
router.get('/', (req, res) => {
  ResponseUtils.success(res, 'HealthSupplements API v1', {
    version: '1.0.0',
    description: 'E-commerce API for health supplements',
    endpoints: {
      auth: '/api/v1/auth',
      users: '/api/v1/users',
      products: '/api/v1/products',
      categories: '/api/v1/categories',
      cart: '/api/v1/cart',
      orders: '/api/v1/orders',
      dashboard: '/api/v1/dashboard', // NEW
      admin: '/api/v1/admin' // NEW
    },
    documentation: '/api/v1/docs'
  });
});

/**
 * Mount route modules
 */
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/dashboard', dashboardRoutes); // NEW
router.use('/admin', adminRoutes); // NEW

/**
 * 404 handler for API routes
 */
router.use('*', (req, res) => {
  ResponseUtils.notFound(res, `Route ${req.originalUrl} not found`);
});

export default router;