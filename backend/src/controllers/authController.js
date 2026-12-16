import { z } from 'zod';
import { env } from '../config/env.js';
import { ok } from '../utils/response.js';
import { authService } from '../services/authService.js';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const authController = {
  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);
      res.cookie(env.cookieName, result.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.nodeEnv === 'production',
        path: '/',
      });
      return ok(res, result, 'Signed in successfully.');
    } catch (err) {
      return next(err);
    }
  },

  async logout(req, res, next) {
    try {
      await authService.logout(req.sessionId, req.user?.id);
      res.clearCookie(env.cookieName, { path: '/' });
      return ok(res, null, 'Signed out.');
    } catch (err) {
      return next(err);
    }
  },

  async me(req, res) {
    return ok(res, { user: req.user });
  },

  changePassword(_req, res) {
    return res.status(501).json({
      success: false,
      error: { code: 'NOT_IMPLEMENTED', message: 'Not implemented yet.', fields: {} },
    });
  },
};
