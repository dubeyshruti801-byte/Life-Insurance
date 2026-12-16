import { z } from 'zod';
import { ok } from '../utils/response.js';
import { userService } from '../services/userService.js';

const ROLES = ['ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER'];

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().email('Enter a valid email address').max(160),
  mobile: z.string().regex(/^[0-9]{10}$/, 'Mobile must be 10 digits').optional().nullable(),
  role: z.enum(ROLES),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  mobile: z.string().regex(/^[0-9]{10}$/, 'Mobile must be 10 digits').optional().nullable(),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
});

export const userController = {
  async list(req, res, next) {
    try {
      const data = await userService.list(req.query);
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async listAgents(_req, res, next) {
    try {
      const data = await userService.listAgents();
      return ok(res, data);
    } catch (err) {
      return next(err);
    }
  },

  async create(req, res, next) {
    try {
      const data = await userService.create(req.user.id, req.body);
      return ok(res, data, 'User created.', 201);
    } catch (err) {
      return next(err);
    }
  },

  async update(req, res, next) {
    try {
      const data = await userService.update(req.user.id, Number(req.params.id), req.body);
      return ok(res, data, 'User updated.');
    } catch (err) {
      return next(err);
    }
  },

  async unlock(req, res, next) {
    try {
      const data = await userService.unlock(req.user.id, Number(req.params.id));
      return ok(res, data, 'User account unlocked.');
    } catch (err) {
      return next(err);
    }
  },
};
