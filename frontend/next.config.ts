// ================================
// FIXED: frontend/next.config.ts - Proper TypeScript Types
// ================================

import { NextConfig } from 'next';
import { Configuration } from 'webpack';

/** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  // ✅ FIXED: Enhanced image optimization with local image support
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
        port: '',
        pathname: '/**',
      },
      // ✅ FIXED: Add support for local development images
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
        pathname: '/images/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5000',
        pathname: '/uploads/**',
      }
    ],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // ✅ FIXED: Allow unoptimized images for local development
    unoptimized: process.env.NODE_ENV === 'development',
    // ✅ FIXED: Custom loader for better error handling
    loader: 'default',
  },

  // ✅ FIXED: Enhanced compiler options
  compiler: {
    // Remove console logs in production
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn']
    } : false,
  },

  // ✅ FIXED: Enhanced security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          // ✅ FIXED: CORS headers for API communication
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.NODE_ENV === 'development' ? '*' : 'https://yourdomain.com',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
      // ✅ FIXED: Specific headers for images
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },

  // ✅ FIXED: Enhanced environment variables
  env: {
    NEXT_PUBLIC_APP_NAME: 'HealthSupplements',
    NEXT_PUBLIC_APP_VERSION: '1.0.0',
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1',
  },

  // ✅ FIXED: Enhanced proxy configuration for API calls
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}/:path*`,
      },
      // ✅ FIXED: Handle image proxy for backend images
      {
        source: '/api/images/:path*',
        destination: `${process.env.BACKEND_URL || 'http://localhost:5000'}/uploads/:path*`,
      },
    ];
  },

  // ✅ FIXED: Enhanced redirects for better UX
  async redirects() {
    return [
      {
        source: '/admin',
        destination: '/admin/dashboard',
        permanent: false,
      },
      {
        source: '/dashboard',
        destination: '/admin/dashboard',
        permanent: false,
      },
    ];
  },

  // ✅ FIXED: TypeScript configuration
  typescript: {
    // Dangerously allow production builds to successfully complete even if
    // your project has TypeScript errors (not recommended)
    ignoreBuildErrors: process.env.NODE_ENV === 'development',
  },

  // ✅ FIXED: ESLint configuration
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLint errors (not recommended)
    ignoreDuringBuilds: process.env.NODE_ENV === 'development',
  },

  // ✅ FIXED: Experimental features for better performance
  experimental: {
    // Server actions for form handling
    serverActions: true,
    // Optimized package imports
    optimizePackageImports: ['@headlessui/react', '@heroicons/react'],
  },

  // ✅ FIXED: Webpack configuration with proper types
  webpack: (
    config: Configuration, 
    { 
      buildId, 
      dev, 
      isServer, 
      defaultLoaders, 
      webpack 
    }: {
      buildId: string;
      dev: boolean;
      isServer: boolean;
      defaultLoaders: any;
      webpack: any;
    }
  ): Configuration => {
    // ✅ FIXED: Handle SVG imports
    config.module = config.module || {};
    config.module.rules = config.module.rules || [];
    config.module.rules.push({
      test: /\.svg$/,
      use: ['@svgr/webpack'],
    });

    // ✅ FIXED: Optimize bundle size
    if (!dev && !isServer) {
      config.optimization = config.optimization || {};
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
          },
        },
      };
    }

    // ✅ FIXED: Add fallbacks for node modules
    config.resolve = config.resolve || {};
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
      crypto: false,
    };

    return config;
  },

  // ✅ FIXED: Output configuration
  output: process.env.NODE_ENV === 'development' ? 'standalone' : undefined,

  // ✅ FIXED: Compression and optimization
  compress: true,
  poweredByHeader: false,

  // ✅ FIXED: Development configuration
  ...(process.env.NODE_ENV === 'development' && {
    reactStrictMode: true,
    swcMinify: true,
  }),

  // ✅ FIXED: Production optimizations
  ...(process.env.NODE_ENV === 'production' && {
    reactStrictMode: true,
    swcMinify: true,
    // Enable static optimization
    trailingSlash: false,
    // Enable build-time optimizations
    optimizeFonts: true,
  }),
};

export default nextConfig;