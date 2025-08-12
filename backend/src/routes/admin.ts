// ================================
// FIXED: backend/src/routes/admin.ts - Complete Admin API Routes
// ================================

import { Router, Request, Response, NextFunction } from 'express';
import { AdminController } from '../controllers/adminController';
import { JWTUtils } from '../utils/jwt';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    id?: string;
    first_name?: string;
    last_name?: string;
  };
}

const router = Router();

// ✅ FIXED: Enhanced admin authentication middleware
router.use(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    console.log('🔐 Admin auth middleware - START');
    console.log('🔍 Headers received:', {
      authorization: req.headers.authorization ? 'Present' : 'Missing',
      'content-type': req.headers['content-type'],
      'user-agent': req.headers['user-agent']
    });
    
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No valid auth header');
      res.status(401).json({ 
        success: false, 
        message: 'No authentication token provided',
        error: 'MISSING_TOKEN'
      });
      return;
    }

    const token = authHeader.substring(7);
    console.log('🔑 Token extracted:', `${token.substring(0, 20)}...`);
    
    // ✅ FIXED: Enhanced JWT verification
    const decoded = JWTUtils.verifyToken(token);
    
    if (!decoded) {
      console.log('❌ Token verification failed');
      res.status(401).json({ 
        success: false, 
        message: 'Invalid or expired authentication token',
        error: 'INVALID_TOKEN'
      });
      return;
    }
    
    console.log('✅ Token decoded successfully:', {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      iat: decoded.iat,
      exp: decoded.exp
    });
    
    // ✅ FIXED: Flexible role checking (allow admin and manager)
    if (!['admin', 'manager'].includes(decoded.role)) {
      console.log('❌ User lacks admin/manager privileges, role:', decoded.role);
      res.status(403).json({ 
        success: false, 
        message: 'Admin or manager access required',
        error: 'INSUFFICIENT_PERMISSIONS',
        userRole: decoded.role
      });
      return;
    }
    
    // ✅ FIXED: Consistent user object structure
    req.user = {
      userId: decoded.id,
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      first_name: decoded.first_name,
      last_name: decoded.last_name
    };

    console.log('✅ Admin authentication successful for:', decoded.email, 'Role:', decoded.role);
    next();
    
  } catch (error: any) {
    console.error('💥 Admin auth error:', error);
    res.status(401).json({ 
      success: false, 
      message: 'Authentication verification failed',
      error: error.message || 'AUTH_ERROR'
    });
  }
});

// ================================
// DASHBOARD ROUTES
// ================================

/**
 * GET /api/v1/admin/dashboard
 * Get comprehensive admin dashboard data
 */
router.get('/dashboard', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('📊 Dashboard endpoint hit by:', req.user?.email);
  await AdminController.getDashboard(req, res);
});

// ================================
// PRODUCT MANAGEMENT ROUTES  
// ================================

/**
 * GET /api/v1/admin/products
 * Get all products with pagination and filters
 */
router.get('/products', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('📦 Products list endpoint hit');
  await AdminController.getProducts(req, res);
});

/**
 * POST /api/v1/admin/products
 * Create a new product
 */
router.post('/products', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('➕ Create product endpoint hit');
  console.log('📝 Product data received:', req.body);
  await AdminController.createProduct(req, res);
});

/**
 * PUT /api/v1/admin/products/:id
 * Update an existing product
 */
router.put('/products/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('📝 Update product endpoint hit for ID:', req.params.id);
  await AdminController.updateProduct(req, res);
});

/**
 * DELETE /api/v1/admin/products/:id
 * Delete or archive a product
 */
router.delete('/products/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('🗑️ Delete product endpoint hit for ID:', req.params.id);
  await AdminController.deleteProduct(req, res);
});

// ================================
// STOCK MANAGEMENT ROUTES
// ================================

/**
 * PUT /api/v1/admin/stock/:id
 * Update product stock levels
 */
router.put('/stock/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('📊 Update stock endpoint hit for product:', req.params.id);
  await AdminController.updateStock(req, res);
});

/**
 * POST /api/v1/admin/stock/bulk-update
 * Bulk update multiple product stock levels
 */
router.post('/stock/bulk-update', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('📊 Bulk stock update endpoint hit');
  await AdminController.bulkUpdateStock(req, res);
});

/**
 * GET /api/v1/admin/stock/low-stock
 * Get products with low or out of stock
 */
router.get('/stock/low-stock', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('⚠️ Low stock products endpoint hit');
  await AdminController.getLowStockProducts(req, res);
});

// ================================
// CATEGORY MANAGEMENT ROUTES
// ================================

/**
 * GET /api/v1/admin/categories
 * Get all categories with product counts
 */
router.get('/categories', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('🏷️ Categories list endpoint hit');
  await AdminController.getCategories(req, res);
});

/**
 * POST /api/v1/admin/categories
 * Create a new category
 */
router.post('/categories', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('➕ Create category endpoint hit');
  await AdminController.createCategory(req, res);
});

/**
 * PUT /api/v1/admin/categories/:id
 * Update an existing category
 */
router.put('/categories/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('📝 Update category endpoint hit for ID:', req.params.id);
  await AdminController.updateCategory(req, res);
});

/**
 * DELETE /api/v1/admin/categories/:id
 * Delete a category (if no products)
 */
router.delete('/categories/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('🗑️ Delete category endpoint hit for ID:', req.params.id);
  await AdminController.deleteCategory(req, res);
});

// ================================
// ORDER MANAGEMENT ROUTES
// ================================

/**
 * GET /api/v1/admin/orders
 * Get all orders with pagination and filters
 */
router.get('/orders', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('🛒 Orders list endpoint hit');
  await AdminController.getOrders(req, res);
});

/**
 * GET /api/v1/admin/orders/:id
 * Get specific order details
 */
router.get('/orders/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('🛒 Order details endpoint hit for ID:', req.params.id);
  await AdminController.getOrderById(req, res);
});

/**
 * PUT /api/v1/admin/orders/:id/status
 * Update order status
 */
router.put('/orders/:id/status', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('📝 Update order status endpoint hit for ID:', req.params.id);
  await AdminController.updateOrderStatus(req, res);
});

// ================================
// USER MANAGEMENT ROUTES
// ================================

/**
 * GET /api/v1/admin/users
 * Get all users with pagination and filters
 */
router.get('/users', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('👥 Users list endpoint hit');
  await AdminController.getUsers(req, res);
});

/**
 * GET /api/v1/admin/users/:id
 * Get specific user details
 */
router.get('/users/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('👤 User details endpoint hit for ID:', req.params.id);
  await AdminController.getUserById(req, res);
});

/**
 * PUT /api/v1/admin/users/:id/role
 * Update user role or status
 */
router.put('/users/:id/role', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('👤 Update user role endpoint hit for ID:', req.params.id);
  await AdminController.updateUserRole(req, res);
});

/**
 * DELETE /api/v1/admin/users/:id
 * Deactivate/delete user account
 */
router.delete('/users/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  console.log('🗑️ Delete user endpoint hit for ID:', req.params.id);
  await AdminController.deleteUser(req, res);
});

// ================================
// ANALYTICS & REPORTING ROUTES
// ================================

/**
 * GET /api/v1/admin/analytics/sales
 * Get sales analytics data
 */
router.get('/analytics/sales', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    console.log('📈 Sales analytics endpoint hit');
    // Implementation would go here
    res.json({
      success: true,
      message: 'Sales analytics endpoint - coming soon',
      data: {
        daily_sales: [],
        monthly_sales: [],
        top_products: [],
        sales_by_category: []
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics data'
    });
  }
});

/**
 * GET /api/v1/admin/analytics/users
 * Get user analytics data
 */
router.get('/analytics/users', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    console.log('👥 User analytics endpoint hit');
    // Implementation would go here
    res.json({
      success: true,
      message: 'User analytics endpoint - coming soon',
      data: {
        new_users: [],
        user_activity: [],
        retention_rates: []
      }
    });
  } catch (error) {
    console.error('User analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user analytics data'
    });
  }
});

// ================================
// SYSTEM & UTILITY ROUTES
// ================================

/**
 * GET /api/v1/admin/health
 * Admin system health check
 */
router.get('/health', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    console.log('🏥 Admin health check endpoint hit');
    res.json({
      success: true,
      message: 'Admin service healthy',
      data: {
        user: {
          id: req.user?.id,
          email: req.user?.email,
          role: req.user?.role
        },
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        environment: process.env.NODE_ENV || 'development'
      }
    });
  } catch (error) {
    console.error('Admin health check error:', error);
    res.status(500).json({
      success: false,
      message: 'Admin health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/v1/admin/test
 * Test admin authentication and routes
 */
router.get('/test', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    console.log('🧪 Admin test endpoint hit');
    res.json({ 
      success: true, 
      message: 'Admin authentication and routes working correctly!', 
      data: {
        user: req.user,
        timestamp: new Date().toISOString(),
        test_passed: true,
        available_endpoints: [
          'GET /api/v1/admin/dashboard',
          'GET /api/v1/admin/products',
          'POST /api/v1/admin/products',
          'PUT /api/v1/admin/products/:id',
          'DELETE /api/v1/admin/products/:id',
          'GET /api/v1/admin/categories',
          'POST /api/v1/admin/categories',
          'PUT /api/v1/admin/categories/:id',
          'DELETE /api/v1/admin/categories/:id',
          'GET /api/v1/admin/orders',
          'GET /api/v1/admin/orders/:id',
          'PUT /api/v1/admin/orders/:id/status',
          'GET /api/v1/admin/users',
          'GET /api/v1/admin/users/:id',
          'PUT /api/v1/admin/users/:id/role',
          'DELETE /api/v1/admin/users/:id',
          'PUT /api/v1/admin/stock/:id',
          'POST /api/v1/admin/stock/bulk-update',
          'GET /api/v1/admin/stock/low-stock',
          'GET /api/v1/admin/health',
          'GET /api/v1/admin/test'
        ]
      }
    });
  } catch (error) {
    console.error('Admin test error:', error);
    res.status(500).json({
      success: false,
      message: 'Admin test failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ================================
// ERROR HANDLING MIDDLEWARE
// ================================

/**
 * Admin route error handler
 */
router.use((error: Error, req: Request, res: Response, next: NextFunction): void => {
  console.error('❌ Admin route error:', error);
  
  res.status(500).json({
    success: false,
    message: 'Admin operation failed',
    error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    timestamp: new Date().toISOString()
  });
});

/**
 * Admin 404 handler for unmatched routes
 */
router.use('*', (req: Request, res: Response): void => {
  console.log('❌ Admin route not found:', req.originalUrl);
  res.status(404).json({
    success: false,
    message: `Admin route ${req.originalUrl} not found`,
    availableRoutes: [
      '/dashboard',
      '/products',
      '/categories', 
      '/orders',
      '/users',
      '/stock',
      '/health',
      '/test'
    ],
    timestamp: new Date().toISOString()
  });
});

export default router;