import { Request, Response, NextFunction } from 'express';

/**
 * Standardized API response utilities
 */
export class ResponseUtils {
  /* ─────────────────────────────
     Core success / error helpers
  ───────────────────────────── */

  /**
   * Success response – flexible argument order:
   *   success(res, 'Message', data)  ✅
   *   success(res, data, 'Message')  ✅
   */
  static success(
    res: Response,
    arg1: any,
    arg2?: any,
    statusCode: number = 200
  ): void {
    let message: string;
    let data: any;

    if (typeof arg1 === 'string') {
      message = arg1;
      data = arg2;
    } else {
      data = arg1;
      message = arg2 || 'Success';
    }

    res.status(statusCode).json({
      success: true,
      message,
      data,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Generic error helper (defaults to 500)
   */
  static error(
    res: Response,
    message: string,
    statusCode: number = 500,
    error?: any
  ): void {
    const response: any = {
      success: false,
      message,
      timestamp: new Date().toISOString()
    };

    // Add error details in development
    if (process.env.NODE_ENV === 'development' && error) {
      response.error = error.message || error;
    }

    res.status(statusCode).json(response);
  }

  /* ─────────────────────────────
     Convenience wrappers
  ───────────────────────────── */

  static validationError(
    res: Response,
    message: string,
    errors: any[],
    statusCode: number = 400
  ): void {
    res.status(statusCode).json({
      success: false,
      message,
      errors,
      timestamp: new Date().toISOString()
    });
  }

  static unauthorized(res: Response, message: string = 'Unauthorized'): void {
    res.status(401).json({ success: false, message, timestamp: new Date().toISOString() });
  }

  static forbidden(res: Response, message: string = 'Forbidden'): void {
    res.status(403).json({ success: false, message, timestamp: new Date().toISOString() });
  }

  static notFound(res: Response, message: string = 'Not found'): void {
    res.status(404).json({ success: false, message, timestamp: new Date().toISOString() });
  }

  static conflict(res: Response, message: string = 'Conflict'): void {
    res.status(409).json({ success: false, message, timestamp: new Date().toISOString() });
  }

  static badRequest(res: Response, message: string = 'Bad request'): void {
    res.status(400).json({ success: false, message, timestamp: new Date().toISOString() });
  }

  static created(res: Response, message: string, data?: any): void {
    this.success(res, message, data, 201);
  }

  static internalError(
    res: Response,
    message: string = 'Internal server error',
    error?: any
  ): void {
    const response: any = {
      success: false,
      message,
      timestamp: new Date().toISOString()
    };

    if (process.env.NODE_ENV === 'development' && error) {
      response.error = error;
    }

    res.status(500).json(response);
  }

  /* ─────────────────────────────
     Misc utilities
  ───────────────────────────── */

  /** Format price in KSh from cents */
  static formatPrice(priceInCents: number): string {
    const price = priceInCents / 100;
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(price);
  }

  /** Format arbitrary currency amount for Kenya */
  static formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES'
    }).format(amount);
  }

  /**
   * Express async error wrapper – use like:
   * router.get('/', ResponseUtils.asyncHandler(async (req, res) => { ... }))
   */
  static asyncHandler(
    fn: (req: Request, res: Response, next?: NextFunction) => Promise<any>
  ) {
    return (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }
}

export default ResponseUtils;
