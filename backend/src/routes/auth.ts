// src/routes/auth.ts
import { Router, Request, Response } from 'express';
import { AuthController } from '../controllers/authController';
import { AuthMiddleware } from '../middleware/auth';
import { PasswordUtils } from '../utils/password';
import { ResponseUtils } from '../utils/response';

const router = Router();

/**
 * Authentication Routes
 * Base path: /api/v1/auth
 */

// Public routes
router.post('/register', 
  AuthMiddleware.rateLimit(5, 15 * 60 * 1000), // 5 requests per 15 minutes
  AuthController.register
);

router.post('/login', 
  AuthMiddleware.rateLimit(10, 15 * 60 * 1000), // 10 requests per 15 minutes
  AuthController.login
);

// Temporary password test route
router.post('/test-password', async (req: Request, res: Response) => {
  const { password, hash } = req.body;

  console.log('🧪 TEST RESULTS:');
  console.log('Test password:', password);
  console.log('Against hash:', hash);

  try {
    // Generate a new hash from the test password (for learning purposes)
    const generatedHash = await PasswordUtils.hashPassword(password);
    const directCompare = await PasswordUtils.comparePassword(password, generatedHash);
    const result = await PasswordUtils.comparePassword(password, hash);

    console.log('Generated hash from input:', generatedHash);
    console.log('Immediate self-compare:', directCompare);
    console.log('Comparison with provided hash:', result);

    return ResponseUtils.success(res, 'Password test complete', {
      inputPassword: password,
      generatedHash,
      directCompare,
      storedHash: hash,
      storedComparison: result
    });

  } catch (error) {
    console.error('Error during password test:', error);
    return ResponseUtils.error(res, 'Error comparing password', 500);
  }
});

// Protected routes (require authentication)
router.use(AuthMiddleware.authenticate);

router.get('/profile', AuthController.getProfile);
router.put('/profile', AuthController.updateProfile);
router.put('/change-password', AuthController.changePassword);
router.post('/logout', AuthController.logout);
router.get('/verify', AuthController.verifyToken);

export default router;
