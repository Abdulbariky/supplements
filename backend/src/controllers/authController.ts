// src/controllers/authController.ts
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Models } from '../models';
import { JWTUtils } from '../utils/jwt';
import { PasswordUtils } from '../utils/password';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest } from '../types';

/**
 * Authentication controller
 */
export class AuthController {
  /**
   * Register new user
   * POST /api/v1/auth/register
   */
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, first_name, last_name, phone, role = 'customer' } = req.body;

      console.log('📝 REGISTRATION ATTEMPT:');
      console.log('Email:', email);
      console.log('First Name:', first_name);
      console.log('Last Name:', last_name);

      // Validation
      if (!email || !email.includes('@')) {
        console.log('❌ Validation failed: Invalid email');
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'email', message: 'Valid email is required' }
        ]);
        return;
      }

      if (!password || password.length < 8) {
        console.log('❌ Validation failed: Password too short');
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'password', message: 'Password must be at least 8 characters long' }
        ]);
        return;
      }

      if (!first_name || !last_name) {
        console.log('❌ Validation failed: Missing name');
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'name', message: 'First name and last name are required' }
        ]);
        return;
      }

      // Validate password strength
      const passwordValidation = PasswordUtils.validatePassword(password);
      if (!passwordValidation.isValid) {
        console.log('❌ Password does not meet strength requirements:', passwordValidation.errors);
        ResponseUtils.validationError(res, 'Password does not meet requirements',
          passwordValidation.errors.map(error => ({ field: 'password', message: error }))
        );
        return;
      }

      // Check if user already exists
      const existingUser = await Models.User.query().where('email', email.toLowerCase()).first();
      console.log('🔍 Checking if user exists...');
      if (existingUser) {
        console.log('❌ Registration failed: Email already in use');
        ResponseUtils.conflict(res, 'User with this email already exists');
        return;
      }

      console.log('🔍 REGISTRATION DEBUG:');
      console.log('Input password (PLAIN):', password);
      console.log('Password length:', password.length);

      // ✅ FIXED: Let the User model handle password hashing automatically
      // The $beforeInsert hook in User model will hash the password
      console.log('🗄️ Creating user (model will auto-hash password)...');
      
      const user = await Models.User.query().insert({
        id: uuidv4(),
        email: email.toLowerCase(),
        first_name,
        last_name,
        phone: phone || null,
        password: password, // ← Pass PLAIN password - User model will hash it
        role: role as 'customer' | 'admin' | 'manager',
        is_active: true,
        email_verified: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      console.log('✅ User registered successfully');
      console.log('User ID:', user.id);
      console.log('✅ User registered:', user.email);

      // Generate JWT token
      const token = JWTUtils.generateToken({
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        is_active: user.is_active,
        email_verified: user.email_verified
      });

      const responseData = {
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          role: user.role,
          is_active: user.is_active,
          email_verified: user.email_verified
        },
        token
      };

      console.log('🎉 Registration complete and token generated');
      ResponseUtils.created(res, 'User registered successfully', responseData);
    } catch (error) {
      console.error('💥 Registration error:', error);
      ResponseUtils.internalError(res, 'Registration failed', error);
    }
  }

  /**
   * User login
   * POST /api/v1/auth/login
   */
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      console.log('🔍 LOGIN ATTEMPT:');
      console.log('Email:', email);
      console.log('Password length:', password?.length);

      // Validation
      if (!email || !password) {
        console.log('❌ Validation failed: missing email or password');
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'credentials', message: 'Email and password are required' }
        ]);
        return;
      }

      console.log('✅ Validation passed');

      // Find user
      const user = await Models.User.query()
        .where('email', email.toLowerCase())
        .where('is_active', true)
        .first();

      console.log('🔍 User search result:');
      console.log('User found:', !!user);
      if (user) {
        console.log('User email:', user.email);
        console.log('User is_active:', user.is_active);
        console.log('User id:', user.id);
        console.log('Stored password hash length:', user.password?.length);
      }

      if (!user) {
        console.log('❌ User not found or inactive');
        ResponseUtils.unauthorized(res, 'Invalid email or password');
        return;
      }

      console.log('✅ User found, checking password...');

      // Verify password using User model method
      console.log('🔍 Password check result:');
      console.log('Input password:', password);
      console.log('Stored hash starts with:', user.password?.substring(0, 10));
      
      const isValidPassword = await PasswordUtils.comparePassword(password, user.password);
      console.log('Password valid:', isValidPassword);

      if (!isValidPassword) {
        console.log('❌ Password comparison failed');
        ResponseUtils.unauthorized(res, 'Invalid email or password');
        return;
      }

      console.log('✅ Password verified successfully');

      // Update last login
      await Models.User.query()
        .findById(user.id)
        .patch({
          last_login: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      // Generate JWT token
      const token = JWTUtils.generateToken({
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        is_active: user.is_active,
        email_verified: user.email_verified
      });

      const responseData = {
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          role: user.role,
          is_active: user.is_active,
          email_verified: user.email_verified
        },
        token
      };

      console.log('✅ Login successful for user:', user.email);
      ResponseUtils.success(res, 'Login successful', responseData);
    } catch (error) {
      console.error('💥 Login error:', error);
      ResponseUtils.internalError(res, 'Login failed', error);
    }
  }

  /**
   * Get user profile
   * GET /api/v1/auth/profile
   */
  static async getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        ResponseUtils.unauthorized(res, 'User not found');
        return;
      }

      const userData = {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        is_active: user.is_active,
        email_verified: user.email_verified
      };

      ResponseUtils.success(res, 'Profile retrieved successfully', userData);
    } catch (error) {
      console.error('Get profile error:', error);
      ResponseUtils.internalError(res, 'Failed to retrieve profile', error);
    }
  }

  /**
   * Update user profile
   * PUT /api/v1/auth/profile
   */
  static async updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        ResponseUtils.unauthorized(res, 'User not found');
        return;
      }

      const { first_name, last_name, phone } = req.body;

      // Update user
      const updatedUser = await Models.User.query()
        .findById(userId)
        .patch({
          first_name: first_name || undefined,
          last_name: last_name || undefined,
          phone: phone || undefined,
          updated_at: new Date().toISOString()
        })
        .returning('*')
        .first();

      if (!updatedUser) {
        ResponseUtils.notFound(res, 'User not found');
        return;
      }

      const userData = {
        id: updatedUser.id,
        email: updatedUser.email,
        first_name: updatedUser.first_name,
        last_name: updatedUser.last_name,
        phone: updatedUser.phone,
        role: updatedUser.role,
        is_active: updatedUser.is_active,
        email_verified: updatedUser.email_verified
      };

      ResponseUtils.success(res, 'Profile updated successfully', userData);
    } catch (error) {
      console.error('Update profile error:', error);
      ResponseUtils.internalError(res, 'Failed to update profile', error);
    }
  }

  /**
   * Change password
   * PUT /api/v1/auth/change-password
   */
  static async changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;
      const { current_password, new_password } = req.body;

      // Validation
      if (!current_password || !new_password) {
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'passwords', message: 'Current password and new password are required' }
        ]);
        return;
      }

      // Validate new password strength
      const passwordValidation = PasswordUtils.validatePassword(new_password);
      if (!passwordValidation.isValid) {
        ResponseUtils.validationError(res, 'New password does not meet requirements',
          passwordValidation.errors.map(error => ({ field: 'new_password', message: error }))
        );
        return;
      }

      // Get user
      const user = await Models.User.query().findById(userId!);
      if (!user) {
        ResponseUtils.notFound(res, 'User not found');
        return;
      }

      // Verify current password
      const isValidCurrentPassword = await PasswordUtils.comparePassword(current_password, user.password);
      if (!isValidCurrentPassword) {
        ResponseUtils.unauthorized(res, 'Current password is incorrect');
        return;
      }

      // Check if new password is different
      const isSamePassword = await PasswordUtils.comparePassword(new_password, user.password);
      if (isSamePassword) {
        ResponseUtils.badRequest(res, 'New password must be different from current password');
        return;
      }

      // ✅ FIXED: Let User model handle password hashing automatically
      // The $beforeUpdate hook will hash the new password
      await Models.User.query()
        .findById(userId!)
        .patch({
          password: new_password, // ← Pass PLAIN password - User model will hash it
          updated_at: new Date().toISOString()
        });

      ResponseUtils.success(res, 'Password changed successfully');
    } catch (error) {
      console.error('Change password error:', error);
      ResponseUtils.internalError(res, 'Failed to change password', error);
    }
  }

  /**
   * Logout user
   * POST /api/v1/auth/logout
   */
  static async logout(req: AuthenticatedRequest, res: Response): Promise<void> {
    // In a stateless JWT system, logout is handled on the client side
    // The client should delete the token from storage
    // Optionally, implement token blacklisting here for enhanced security
    ResponseUtils.success(res, 'Logged out successfully');
  }

  /**
   * Verify token
   * GET /api/v1/auth/verify
   */
  static async verifyToken(req: AuthenticatedRequest, res: Response): Promise<void> {
    const verificationData = {
      valid: true,
      user: req.user,
      expires_at: req.token ? JWTUtils.getTokenExpiry(req.token) : null
    };

    ResponseUtils.success(res, 'Token is valid', verificationData);
  }
}