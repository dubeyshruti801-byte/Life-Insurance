import { z } from 'zod';
import { env } from '../config/env.js';
import { ok } from '../utils/response.js';
import { authService } from '../services/authService.js';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const authController = {
  async login(req, res, next) {
    try {
      const result = await authService.login(req.body);
      res.cookie(env.cookieName, result.token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.nodeEnv === 'production',
        maxAge: env.jwtExpiresInSeconds * 1000,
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

  async changePassword(req, res, next) {
    try {
      await authService.changePassword(req.user.id, req.body);
      return ok(res, null, 'Password updated successfully.');
    } catch (err) {
      return next(err);
    }
  },
};
