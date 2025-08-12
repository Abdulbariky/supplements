// ================================
// FIXED: backend/src/middleware/auth.ts - Complete Authentication System
// ================================

import { Request, Response, NextFunction } from 'express';
import { JWTUtils } from '../utils/jwt';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest, AuthUser } from '../types';
import { Models } from '../models';

/**
 * Authentication middleware for protecting routes
 */
export class AuthMiddleware {
  /**
   * ✅ FIXED: Enhanced JWT token verification and user authentication
   */
  static authenticate = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      console.log('🔐 Authentication middleware - START');
      console.log('🔍 Request details:', {
        method: req.method,
        url: req.originalUrl,
        headers: {
          authorization: req.headers.authorization ? 'Present' : 'Missing',
          'content-type': req.headers['content-type'],
          'user-agent': req.headers['user-agent']?.substring(0, 50) + '...'
        }
      });

      // Extract token from Authorization header
      const authHeader = req.headers.authorization;
      const token = JWTUtils.extractTokenFromHeader(authHeader);

      if (!token) {
        console.log('❌ No authentication token provided');
        ResponseUtils.unauthorized(res, 'Authentication token is required');
        return;
      }

      // Verify token
      const decoded = JWTUtils.verifyToken(token);
      if (!decoded) {
        console.log('❌ Token verification failed');
        ResponseUtils.unauthorized(res, 'Invalid or expired authentication token');
        return;
      }

      console.log('✅ Token verified for user:', {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role
      });

      // ✅ FIXED: Check if user still exists and is active
      const user = await Models.User.query()
        .findById(decoded.id)
        .select('id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'email_verified');

      if (!user) {
        console.log('❌ User not found in database:', decoded.id);
        ResponseUtils.unauthorized(res, 'User account not found');
        return;
      }

      if (!user.is_active) {
        console.log('❌ User account is deactivated:', user.email);
        ResponseUtils.unauthorized(res, 'User account has been deactivated');
        return;
      }

      // ✅ FIXED: Set user and token in request with proper typing
      req.user = {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role as 'customer' | 'admin' | 'manager',
        is_active: user.is_active,
        email_verified: user.email_verified
      } as AuthUser;
      req.token = token;

      console.log('✅ Authentication successful for:', user.email);

      // ✅ FIXED: Update last login timestamp (optional)
      try {
        await Models.User.query()
          .findById(user.id)
          .patch({
            last_login: new Date().toISOString(),
            last_login_ip: req.ip || req.connection.remoteAddress
          });
      } catch (updateError) {
        // Non-critical error, don't fail the request
        console.warn('⚠️ Failed to update last login:', updateError);
      }

      next();
    } catch (error: any) {
      console.error('💥 Authentication error:', error);
      ResponseUtils.internalError(res, 'Authentication system error', error.message);
    }
  };

  /**
   * ✅ FIXED: Optional authentication - doesn't fail if no token
   */
  static optionalAuth = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      console.log('🔐 Optional authentication middleware');
      
      const authHeader = req.headers.authorization;
      const token = JWTUtils.extractTokenFromHeader(authHeader);

      if (token) {
        const decoded = JWTUtils.verifyToken(token);
        if (decoded) {
          const user = await Models.User.query()
            .findById(decoded.id)
            .select('id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'email_verified');

          if (user && user.is_active) {
            req.user = {
              id: user.id,
              email: user.email,
              first_name: user.first_name,
              last_name: user.last_name,
              role: user.role as 'customer' | 'admin' | 'manager',
              is_active: user.is_active,
              email_verified: user.email_verified
            } as AuthUser;
            req.token = token;
            
            console.log('✅ Optional auth successful for:', user.email);
          }
        }
      }

      // Always proceed to next middleware (no authentication required)
      next();
    } catch (error) {
      // Don't fail on optional auth errors, just proceed without user
      console.warn('⚠️ Optional auth error (proceeding anyway):', error);
      next();
    }
  };

  /**
   * ✅ FIXED: Enhanced role-based authorization
   */
  static requireRole = (roles: string | string[]) => {
    const allowedRoles = Array.isArray(roles) ? roles : [roles];

    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      console.log('👮 Role authorization check:', {
        requiredRoles: allowedRoles,
        userRole: req.user?.role,
        userId: req.user?.id
      });

      if (!req.user) {
        console.log('❌ No authenticated user for role check');
        ResponseUtils.unauthorized(res, 'Authentication required for this action');
        return;
      }

      if (!allowedRoles.includes(req.user.role)) {
        console.log('❌ Insufficient permissions:', {
          required: allowedRoles,
          actual: req.user.role
        });
        ResponseUtils.forbidden(res, `Access denied. Required roles: ${allowedRoles.join(', ')}`);
        return;
      }

      console.log('✅ Role authorization passed for:', req.user.email);
      next();
    };
  };

  /**
   * ✅ FIXED: Admin-only access
   */
  static requireAdmin = AuthMiddleware.requireRole('admin');

  /**
   * ✅ FIXED: Admin or manager access
   */
  static requireManager = AuthMiddleware.requireRole(['admin', 'manager']);

  /**
   * ✅ FIXED: Any authenticated customer (or higher)
   */
  static requireCustomer = AuthMiddleware.requireRole(['customer', 'manager', 'admin']);

  /**
   * ✅ FIXED: Email verification requirement
   */
  static requireEmailVerified = (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    console.log('📧 Email verification check for:', req.user?.email);

    if (!req.user) {
      ResponseUtils.unauthorized(res, 'Authentication required');
      return;
    }

    if (!req.user.email_verified) {
      console.log('❌ Email not verified for user:', req.user.email);
      ResponseUtils.forbidden(res, 'Email verification required to access this resource');
      return;
    }

    console.log('✅ Email verification passed');
    next();
  };

  /**
   * ✅ FIXED: Enhanced rate limiting middleware
   */
  private static requests = new Map<string, { count: number; resetTime: number; blocked?: boolean }>();
  private static readonly CLEANUP_INTERVAL = 60000; // 1 minute
  private static cleanupTimer: NodeJS.Timeout;

  static rateLimit = (maxRequests: number, windowMs: number, options?: {
    skipSuccessfulRequests?: boolean;
    skipFailedRequests?: boolean;
    message?: string;
  }) => {
    // Start cleanup timer if not already running
    if (!this.cleanupTimer) {
      this.cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [ip, data] of this.requests.entries()) {
          if (data.resetTime < now) {
            this.requests.delete(ip);
          }
        }
      }, this.CLEANUP_INTERVAL);
    }

    return (req: Request, res: Response, next: NextFunction): void => {
      const identifier = req.ip || req.connection.remoteAddress || 'unknown';
      const now = Date.now();
      const windowStart = now - windowMs;

      let requestData = this.requests.get(identifier);
      
      if (!requestData || requestData.resetTime < now) {
        // Reset or create new window
        requestData = { count: 1, resetTime: now + windowMs };
      } else {
        requestData.count++;
      }

      this.requests.set(identifier, requestData);

      // Check if limit exceeded
      if (requestData.count > maxRequests) {
        console.log('🚫 Rate limit exceeded for:', identifier);
        
        // Set rate limit headers
        res.setHeader('X-RateLimit-Limit', maxRequests);
        res.setHeader('X-RateLimit-Remaining', 0);
        res.setHeader('X-RateLimit-Reset', new Date(requestData.resetTime).toISOString());
        res.setHeader('Retry-After', Math.ceil((requestData.resetTime - now) / 1000));

        ResponseUtils.error(res, options?.message || 'Too many requests, please try again later', 429);
        return;
      }

      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - requestData.count));
      res.setHeader('X-RateLimit-Reset', new Date(requestData.resetTime).toISOString());

      next();
    };
  };

  /**
   * ✅ FIXED: CORS middleware for API routes
   */
  static corsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
    const allowedOrigins = [
      process.env.CLIENT_URL || 'http://localhost:3000',
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3001', // Admin dashboard
      'http://localhost:3002', // Mobile app
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001'
    ];

    const origin = req.headers.origin;
    
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin || allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
    }

    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      console.log('✅ CORS preflight request handled');
      res.status(200).end();
      return;
    }

    next();
  };

  /**
   * ✅ FIXED: User ownership verification
   */
  static requireOwnership = (userIdParam: string = 'userId') => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      const resourceUserId = req.params[userIdParam];
      const currentUserId = req.user?.id;

      console.log('🔒 Ownership check:', {
        resourceUserId,
        currentUserId,
        userRole: req.user?.role
      });

      if (!req.user) {
        ResponseUtils.unauthorized(res, 'Authentication required');
        return;
      }

      // Admins can access any resource
      if (req.user.role === 'admin') {
        console.log('✅ Admin access granted');
        next();
        return;
      }

      // Users can only access their own resources
      if (resourceUserId !== currentUserId) {
        console.log('❌ Ownership check failed');
        ResponseUtils.forbidden(res, 'Access denied - you can only access your own resources');
        return;
      }

      console.log('✅ Ownership verified');
      next();
    };
  };

  /**
   * ✅ FIXED: API key authentication (for webhooks, etc.)
   */
  static authenticateApiKey = (req: Request, res: Response, next: NextFunction): void => {
    const apiKey = req.headers['x-api-key'] || req.query.api_key;
    const validApiKeys = process.env.API_KEYS?.split(',') || [];

    console.log('🔑 API key authentication check');

    if (!apiKey) {
      ResponseUtils.unauthorized(res, 'API key required');
      return;
    }

    if (!validApiKeys.includes(apiKey as string)) {
      console.log('❌ Invalid API key provided');
      ResponseUtils.unauthorized(res, 'Invalid API key');
      return;
    }

    console.log('✅ API key authentication successful');
    next();
  };

  /**
   * ✅ FIXED: Development-only bypass (for testing)
   */
  static developmentBypass = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (process.env.NODE_ENV === 'development' && req.headers['x-dev-bypass'] === 'true') {
      console.log('🚧 Development bypass activated');
      
      // Create a test user for development
      req.user = {
        id: 'dev-user-123',
        email: 'dev@test.com',
        first_name: 'Dev',
        last_name: 'User',
        role: 'admin',
        is_active: true,
        email_verified: true
      } as AuthUser;
      
      next();
      return;
    }

    // Proceed with normal authentication
    AuthMiddleware.authenticate(req, res, next);
  };

  /**
   * ✅ FIXED: Clean up rate limiting data on process exit
   */
  static cleanup = (): void => {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
    this.requests.clear();
    console.log('🧹 Auth middleware cleanup completed');
  };
}

// Handle process cleanup
process.on('SIGTERM', AuthMiddleware.cleanup);
process.on('SIGINT', AuthMiddleware.cleanup);