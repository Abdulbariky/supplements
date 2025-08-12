// src/server.ts
import dotenv from 'dotenv';
import { createApp } from './app'; // Named import to match the export

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 5000;

/**
 * Start the server
 */
async function startServer() {
  try {
    console.log('🚀 Starting HealthSupplements Backend Server...');
    
    // Create and configure the Express application
    const app = await createApp();
    
    // Start listening
    const server = app.listen(PORT, () => {
      console.log('=====================================');
      console.log('✅ SERVER STARTED SUCCESSFULLY!');
      console.log('=====================================');
      console.log(`🌐 Server running on: http://localhost:${PORT}`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      console.log(`📊 Database check: http://localhost:${PORT}/health/db`);
      console.log(`🔌 API endpoint: http://localhost:${PORT}/api`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📁 API Prefix: /api/v1`);
      console.log('=====================================');
      console.log('💡 Press Ctrl+C to stop the server');
      console.log('🔄 Nodemon will restart on file changes');
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('🛑 SIGTERM signal received: closing HTTP server');
      server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('🛑 SIGINT signal received: closing HTTP server');
      server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    console.error('Error details:', error);
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

// Start the server
startServer();