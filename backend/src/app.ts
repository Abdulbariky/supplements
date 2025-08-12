// src/app.ts - Fixed TypeScript return value issues
import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import morgan from 'morgan';
import { getDatabase } from './config/database';
import { initializeModels, Models } from './models';
import dashboardRoutes from './routes/dashboard';


// Import routes
import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import categoryRoutes from './routes/categories';
import cartRoutes from './routes/cart';
import userRoutes from './routes/users';
import orderRoutes from './routes/orders';
import wishlistRoutes from './routes/wishlist';
import adminRoutes from './routes/admin';

// Load environment variables
dotenv.config();

/**
 * Initialize Express application with all middleware and routes
 */
export async function createApp(): Promise<Express> {
  console.log('🚀 Starting HealthSupplements Backend Server...');
  console.log('=====================================');

  const app = express();

  try {
    // Initialize database connection
    console.log('📊 Initializing PostgreSQL database...');
    console.log('🔌 Connecting to PostgreSQL database...');
    const knex = getDatabase();

    // Test database connection
    await knex.raw('SELECT 1');
    console.log('✅ Database connected successfully!');
    console.log(`🏠 Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}`);
    console.log(`📊 Database: ${process.env.DB_NAME || 'healthsupplements'}`);
    console.log(`👤 User: ${process.env.DB_USER || 'hsuser'}`);

    // Initialize models with knex instance
    await initializeModels(knex);

    // Configure middleware
    console.log('⚙️  Setting up Express application...');

    // Security middleware
    app.use(helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: false, // Disable for development
    }));

    // Logging middleware
    if (process.env.NODE_ENV === 'development') {
      app.use(morgan('dev'));
    }

    // CORS configuration
    app.use(cors({
      origin: [
        process.env.FRONTEND_URL || 'http://localhost:3000',
        process.env.CLIENT_URL || 'http://localhost:3000',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
      ],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'X-Requested-With',
        'Accept',
        'Origin'
      ]
    }));

    // Body parsing middleware
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Health check endpoints
    app.get('/health', async (req: Request, res: Response): Promise<void> => {
      try {
        // Test database connection
        await knex.raw('SELECT 1');

        res.json({
          success: true,
          message: '🏥 HealthSupplements API is running!',
          timestamp: new Date().toISOString(),
          environment: process.env.NODE_ENV || 'development',
          version: '1.0.0',
          uptime: process.uptime(),
          memory: process.memoryUsage()
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: '❌ Health check failed',
          error: process.env.NODE_ENV === 'development' ? error : 'Internal server error',
          timestamp: new Date().toISOString()
        });
      }
    });

    // Database health check
    app.get('/health/db', async (req: Request, res: Response): Promise<void> => {
      try {
        // Test database connection
        await knex.raw('SELECT 1');

        // Get table counts
        const tables = ['users', 'categories', 'products', 'orders', 'cart', 'wishlist_items'];
        const recordCounts: Record<string, number> = {};

        for (const table of tables) {
          try {
            const result = await knex(table).count('* as count').first();
            recordCounts[table] = parseInt(result?.count as string) || 0;
          } catch (error) {
            recordCounts[table] = 0;
          }
        }

        // Get table status
        const tableStatuses = [];
        for (const table of tables) {
          try {
            await knex.raw(`SELECT 1 FROM ${table} LIMIT 1`);
            tableStatuses.push({ table, status: '✅' });
          } catch (error) {
            tableStatuses.push({ table, status: '❌' });
          }
        }

        res.json({
          success: true,
          message: '📊 Database connection healthy',
          timestamp: new Date().toISOString(),
          database: {
            connection: '✅ Connected',
            models: '✅ Loaded',
            tables: tableStatuses,
            record_counts: recordCounts
          }
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: '❌ Database connection failed',
          error: process.env.NODE_ENV === 'development' ? error : 'Database error',
          timestamp: new Date().toISOString()
        });
      }
    });

    // Models health check
    app.get('/health/models', async (req: Request, res: Response): Promise<void> => {
      try {
        const modelInfo = Object.keys(Models).map(name => ({
          name,
          tableName: (Models as any)[name].tableName,
          status: '✅ Loaded'
        }));

        res.json({
          success: true,
          message: '📋 Models information',
          timestamp: new Date().toISOString(),
          models: {
            count: modelInfo.length,
            list: modelInfo
          }
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: '❌ Failed to retrieve models information',
          error: process.env.NODE_ENV === 'development' ? error : 'Models error',
          timestamp: new Date().toISOString()
        });
      }
    });

    // API info endpoint
    app.get('/api', (req: Request, res: Response): void => {
      res.json({
        success: true,
        message: '🔌 HealthSupplements API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
          health: '/health',
          database: '/health/db',
          models: '/health/models',
          api: '/api/v1'
        },
        routes: {
          auth: '/api/v1/auth',
          products: '/api/v1/products',
          categories: '/api/v1/categories',
          cart: '/api/v1/cart',
          users: '/api/v1/users',
          orders: '/api/v1/orders',
          wishlist: '/api/v1/wishlist',
          
        }
      });
    });

    // API routes with proper versioning
    const API_PREFIX = process.env.API_PREFIX || '/api/v1';

    app.use(`${API_PREFIX}/auth`, authRoutes);
    app.use(`${API_PREFIX}/products`, productRoutes);
    app.use(`${API_PREFIX}/categories`, categoryRoutes);
    app.use(`${API_PREFIX}/cart`, cartRoutes);
    app.use(`${API_PREFIX}/users`, userRoutes);
    app.use(`${API_PREFIX}/orders`, orderRoutes);
    app.use(`${API_PREFIX}/wishlist`, wishlistRoutes);
    app.use(`${API_PREFIX}/dashboard`, dashboardRoutes);
    app.use(`${API_PREFIX}/admin`, adminRoutes);

    // Root API endpoint
    app.get(API_PREFIX, (req: Request, res: Response): void => {
      res.json({
        success: true,
        message: '🏥 HealthSupplements API v1',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
          auth: `${API_PREFIX}/auth`,
          products: `${API_PREFIX}/products`,
          categories: `${API_PREFIX}/categories`,
          cart: `${API_PREFIX}/cart`,
          users: `${API_PREFIX}/users`,
          orders: `${API_PREFIX}/orders`,
          wishlist: `${API_PREFIX}/wishlist`,
          admin: `${API_PREFIX}/admin`,
          dashboard: `${API_PREFIX}/dashboard`
        }
      });
    });

    // 404 handler for unmatched routes
    app.use('*', (req: Request, res: Response): void => {
      res.status(404).json({
        success: false,
        message: `❌ Route ${req.originalUrl} not found`,
        suggestion: 'Check the API documentation for available endpoints',
        availableRoutes: [
          '/health',
          '/health/db',
          '/health/models',
          '/api',
          `${API_PREFIX}/*`
        ],
        timestamp: new Date().toISOString()
      });
    });

    // Global error handler
    app.use((error: Error, req: Request, res: Response, next: NextFunction): void => {
      console.error('❌ Global error handler:', error);

      // Handle specific error types
      if (error.name === 'ValidationError') {
        res.status(400).json({
          success: false,
          message: '❌ Validation error',
          errors: error.message,
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (error.name === 'UnauthorizedError') {
        res.status(401).json({
          success: false,
          message: '❌ Unauthorized',
          timestamp: new Date().toISOString()
        });
        return;
      }

      res.status(500).json({
        success: false,
        message: '❌ Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
        timestamp: new Date().toISOString()
      });
    });

    console.log('=====================================');
    console.log('✅ EXPRESS APP CONFIGURED SUCCESSFULLY!');
    console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌍 CORS enabled for: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
    console.log(`📍 API Base: ${API_PREFIX}`);
    console.log('=====================================');

    return app;

  } catch (error) {
    console.error('❌ Failed to initialize application:', error);
    console.log('=====================================');
    console.log('❌ SERVER STARTUP FAILED!');
    console.log('=====================================');
    throw error;
  }
}

// Optional: Add graceful shutdown
process.on('SIGTERM', (): void => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', (): void => {
  console.log('🛑 SIGINT received, shutting down gracefully...');
  process.exit(0);
});