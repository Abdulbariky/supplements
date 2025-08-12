// src/utils/password.ts

import bcrypt from 'bcryptjs';

/**
 * Password utilities for hashing, verification, strength checking, etc.
 */
export class PasswordUtils {
  private static readonly SALT_ROUNDS = 12;

  /* ──────────────────────────────────────────
     Hashing & verification
  ─────────────────────────────────────────── */
  static async hashPassword(password: string): Promise<string> {
    try {
      return await bcrypt.hash(password, this.SALT_ROUNDS);
    } catch (error) {
      console.error('Password hashing failed:', error);
      throw new Error('Failed to hash password');
    }
  }

  /** Controller code expects comparePassword – keep alias for backward‑compat */
  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return this.verifyPassword(password, hash);
  }

  /** Primary verification method */
  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      console.error('Password verification failed:', error);
      return false;
    }
  }

  /* ──────────────────────────────────────────
     Strength validation
  ─────────────────────────────────────────── */
  static validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const { isValid, errors } = this.validatePasswordStrength(password);
    return { isValid, errors };
  }

  static validatePasswordStrength(password: string): {
    isValid: boolean;
    errors: string[];
    score: number;
  } {
    const errors: string[] = [];
    let score = 0;

    // Length check
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    } else {
      score += 1;
    }

    // Uppercase check
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    } else {
      score += 1;
    }

    // Lowercase check
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    } else {
      score += 1;
    }

    // Number check
    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    } else {
      score += 1;
    }

    // Special character check
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    } else {
      score += 1;
    }

    // Common patterns check
    const commonPatterns = [
      /(.)\1{2,}/, // Repeated characters
      /123456|654321|qwerty|password|admin/i, // Common sequences
    ];

    for (const pattern of commonPatterns) {
      if (pattern.test(password)) {
        errors.push('Password contains common patterns that are easy to guess');
        score = Math.max(0, score - 1);
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      score
    };
  }

  /* ──────────────────────────────────────────
     Extras
  ─────────────────────────────────────────── */
  static generateRandomPassword(length: number = 12): string {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';

    // Ensure at least one character from each required category
    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
    password += '0123456789'[Math.floor(Math.random() * 10)];
    password += '!@#$%^&*'[Math.floor(Math.random() * 8)];

    // Fill the rest randomly
    for (let i = 4; i < length; i++) {
      password += charset[Math.floor(Math.random() * charset.length)];
    }

    // Shuffle the password
    return password.split('').sort(() => Math.random() - 0.5).join('');
  }

  static needsRehashing(hash: string): boolean {
    try {
      const rounds = bcrypt.getRounds(hash);
      return rounds < this.SALT_ROUNDS;
    } catch {
      return true; // If we can't determine rounds, assume it needs rehashing
    }
  }

  /* ──────────────────────────────────────────
     Testing utility
  ─────────────────────────────────────────── */
  static async testHashAndCompare(password: string): Promise<void> {
    console.log('🧪 TESTING PASSWORD UTILS:');
    console.log('Input password:', password);

    try {
      const hash = await this.hashPassword(password);
      console.log('Generated hash:', hash);

      const result = await this.comparePassword(password, hash);
      console.log('Comparison result:', result);

      // Test with bcrypt directly
      const bcrypt = require('bcryptjs');
      const directResult = await bcrypt.compare(password, hash);
      console.log('Direct bcrypt result:', directResult);
    } catch (error) {
      console.log('Test error:', error);
    }
  }
}

export default PasswordUtils;
