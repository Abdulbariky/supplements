// ================================
// FIXED: backend/src/utils/jwt.ts - JWT Token Management with Proper Types
// ================================

import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';

export interface JWTPayload {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'customer' | 'admin' | 'manager';
  iat?: number;
  exp?: number;
}

export class JWTUtils {
  private static readonly JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
  private static readonly JWT_EXPIRY = process.env.JWT_EXPIRY || '7d';
  private static readonly REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '30d';

  /**
   * ✅ FIXED: Generate access token for user with proper types
   */
  static generateToken(payload: JWTPayload): string {
    try {
      console.log('🔑 Generating JWT token for user:', payload.email);
      
      const tokenPayload = {
        id: payload.id,
        email: payload.email,
        first_name: payload.first_name,
        last_name: payload.last_name,
        role: payload.role
      };

      const signOptions: SignOptions = {
        expiresIn: this.JWT_EXPIRY,
        issuer: 'healthsupplements-api',
        audience: 'healthsupplements-app'
      };

      const token = jwt.sign(tokenPayload, this.JWT_SECRET, signOptions);

      console.log('✅ JWT token generated successfully');
      return token;
    } catch (error) {
      console.error('❌ Error generating JWT token:', error);
      throw new Error('Failed to generate authentication token');
    }
  }

  /**
   * ✅ FIXED: Generate refresh token for user with proper types
   */
  static generateRefreshToken(payload: JWTPayload): string {
    try {
      console.log('🔄 Generating refresh token for user:', payload.email);
      
      const refreshPayload = {
        id: payload.id,
        email: payload.email,
        type: 'refresh'
      };

      const signOptions: SignOptions = {
        expiresIn: this.REFRESH_TOKEN_EXPIRY,
        issuer: 'healthsupplements-api',
        audience: 'healthsupplements-app'
      };

      const refreshToken = jwt.sign(refreshPayload, this.JWT_SECRET, signOptions);

      console.log('✅ Refresh token generated successfully');
      return refreshToken;
    } catch (error) {
      console.error('❌ Error generating refresh token:', error);
      throw new Error('Failed to generate refresh token');
    }
  }

  /**
   * ✅ FIXED: Verify and decode JWT token with proper type handling
   */
  static verifyToken(token: string): JWTPayload | null {
    try {
      if (!token) {
        console.log('❌ No token provided for verification');
        return null;
      }

      console.log('🔍 Verifying JWT token:', `${token.substring(0, 20)}...`);
      
      const verifyOptions = {
        issuer: 'healthsupplements-api',
        audience: 'healthsupplements-app'
      };

      const decoded = jwt.verify(token, this.JWT_SECRET, verifyOptions) as JwtPayload & JWTPayload;

      console.log('✅ JWT token verified successfully for user:', decoded.email);
      return decoded;
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        console.log('⏰ JWT token has expired');
      } else if (error.name === 'JsonWebTokenError') {
        console.log('❌ Invalid JWT token');
      } else if (error.name === 'NotBeforeError') {
        console.log('⏰ JWT token not active yet');
      } else {
        console.error('❌ JWT verification error:', error.message);
      }
      return null;
    }
  }

  /**
   * Extract token from Authorization header
   */
  static extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader) {
      console.log('❌ No authorization header provided');
      return null;
    }

    if (!authHeader.startsWith('Bearer ')) {
      console.log('❌ Authorization header does not start with Bearer');
      return null;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    console.log('✅ Token extracted from header:', `${token.substring(0, 20)}...`);
    return token;
  }

  /**
   * ✅ FIXED: Decode token without verification (for debugging)
   */
  static decodeToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.decode(token) as JwtPayload;
      console.log('🔍 Token decoded (unverified):', decoded);
      return decoded;
    } catch (error) {
      console.error('❌ Error decoding token:', error);
      return null;
    }
  }

  /**
   * Check if token is expired without verification
   */
  static isTokenExpired(token: string): boolean {
    try {
      const decoded = jwt.decode(token) as JwtPayload;
      if (!decoded || !decoded.exp) {
        return true;
      }

      const currentTime = Math.floor(Date.now() / 1000);
      const isExpired = decoded.exp < currentTime;
      
      console.log('⏰ Token expiry check:', {
        exp: decoded.exp,
        current: currentTime,
        expired: isExpired
      });
      
      return isExpired;
    } catch (error) {
      console.error('❌ Error checking token expiry:', error);
      return true;
    }
  }

  /**
   * Get token expiry time
   */
  static getTokenExpiry(token: string): Date | null {
    try {
      const decoded = jwt.decode(token) as JwtPayload;
      if (!decoded || !decoded.exp) {
        return null;
      }

      return new Date(decoded.exp * 1000);
    } catch (error) {
      console.error('❌ Error getting token expiry:', error);
      return null;
    }
  }

  /**
   * ✅ FIXED: Refresh access token using refresh token with proper typing
   */
  static refreshAccessToken(refreshToken: string): string | null {
    try {
      console.log('🔄 Refreshing access token');
      
      const decoded = this.verifyToken(refreshToken);
      if (!decoded || (decoded as any).type !== 'refresh') {
        console.log('❌ Invalid refresh token');
        return null;
      }

      // Here you would typically fetch the latest user data from database
      // For now, we'll use the decoded data
      const newToken = this.generateToken({
        id: decoded.id,
        email: decoded.email,
        first_name: decoded.first_name,
        last_name: decoded.last_name,
        role: decoded.role
      });

      console.log('✅ Access token refreshed successfully');
      return newToken;
    } catch (error) {
      console.error('❌ Error refreshing access token:', error);
      return null;
    }
  }

  /**
   * Validate JWT secret configuration
   */
  static validateConfiguration(): boolean {
    try {
      if (!this.JWT_SECRET || this.JWT_SECRET === 'your-super-secret-jwt-key-change-in-production') {
        console.warn('⚠️ WARNING: Using default JWT secret! Change JWT_SECRET in production!');
        
        if (process.env.NODE_ENV === 'production') {
          throw new Error('Default JWT secret not allowed in production');
        }
      }

      console.log('✅ JWT configuration validated');
      console.log('🔧 JWT Settings:', {
        secret_length: this.JWT_SECRET.length,
        expiry: this.JWT_EXPIRY,
        refresh_expiry: this.REFRESH_TOKEN_EXPIRY
      });
      
      return true;
    } catch (error) {
      console.error('❌ JWT configuration validation failed:', error);
      return false;
    }
  }

  /**
   * Generate test token (for development/testing)
   */
  static generateTestToken(role: 'customer' | 'admin' | 'manager' = 'customer'): string {
    console.log('🧪 Generating test token for role:', role);
    
    return this.generateToken({
      id: '550e8400-e29b-41d4-a716-446655440000',
      email: `test-${role}@healthsupplements.com`,
      first_name: 'Test',
      last_name: 'User',
      role: role
    });
  }

  /**
   * Create admin token for initial setup
   */
  static createAdminToken(userDetails: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
  }): string {
    console.log('👑 Creating admin token for:', userDetails.email);
    
    return this.generateToken({
      ...userDetails,
      role: 'admin'
    });
  }

  /**
   * ✅ FIXED: Get token info without verification (for debugging)
   */
  static getTokenInfo(token: string): {
    header: any;
    payload: any;
    valid: boolean;
    expired: boolean;
  } | null {
    try {
      const decoded = jwt.decode(token, { complete: true });
      return {
        header: decoded?.header || null,
        payload: decoded?.payload || null,
        valid: !!this.verifyToken(token),
        expired: this.isTokenExpired(token)
      };
    } catch (error) {
      console.error('❌ Error getting token info:', error);
      return null;
    }
  }
}

// Validate configuration on module load
JWTUtils.validateConfiguration();