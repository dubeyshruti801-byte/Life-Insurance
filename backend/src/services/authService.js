import bcrypt from 'bcrypt';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';
import { signJwt } from '../utils/jwt.js';
import { auditService } from './auditService.js';

export const authService = {
  async login({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const [rows] = await pool.query(
      `SELECT id, fullName, email, mobile, passwordHash, role, isActive, failedAttempts,
              TIMESTAMPDIFF(SECOND, NOW(), lockedUntil) AS lockSecondsRemaining
       FROM users
       WHERE LOWER(email) = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (!rows.length) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const user = rows[0];

    if (!user.isActive) {
      throw new AppError(401, 'ACCOUNT_DISABLED', 'Your account is deactivated. Contact an administrator.');
    }

    if (user.lockSecondsRemaining !== null && user.lockSecondsRemaining > 0) {
      const minutes = Math.ceil(user.lockSecondsRemaining / 60);
      throw new AppError(
        401,
        'ACCOUNT_LOCKED',
        `Account is locked for ${minutes} minute${minutes === 1 ? '' : 's'}. Please try again later.`
      );
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      const nextAttempts = (user.failedAttempts || 0) + 1;
      if (nextAttempts >= 5) {
        await pool.query(
          'UPDATE users SET failedAttempts = 0, lockedUntil = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?',
          [user.id]
        );
        await auditService.log(null, user.id, 'ACCOUNT_LOCKED', 'user', user.id, {
          reason: '5 consecutive failed login attempts',
        });
        throw new AppError(
          401,
          'ACCOUNT_LOCKED',
          'Account is locked for 15 minutes due to 5 failed login attempts.'
        );
      } else {
        await pool.query('UPDATE users SET failedAttempts = ?, lockedUntil = NULL WHERE id = ?', [
          nextAttempts,
          user.id,
        ]);
        await auditService.log(null, user.id, 'LOGIN_FAILED', 'user', user.id, {
          failedAttempts: nextAttempts,
        });
      }
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    await pool.query('UPDATE users SET failedAttempts = 0, lockedUntil = NULL WHERE id = ?', [user.id]);

    const userClaims = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
    };
    const token = signJwt(
      { sub: user.id, ...userClaims },
      env.jwtSecret,
      env.jwtExpiresInSeconds
    );

    await auditService.log(null, user.id, 'LOGIN_SUCCESS', 'user', user.id, { role: user.role });

    return {
      token,
      user: userClaims,
    };
  },

  async logout(_sessionId, userId) {
    if (userId) {
      await auditService.log(null, userId, 'LOGOUT', 'user', userId, {});
    }
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    const [rows] = await pool.query('SELECT id, passwordHash FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!rows.length) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }
    const match = await bcrypt.compare(currentPassword, rows[0].passwordHash);
    if (!match) {
      throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect.', {
        currentPassword: 'Current password is incorrect.',
      });
    }
    const nextHash = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET passwordHash = ? WHERE id = ?', [nextHash, userId]);
    await auditService.log(null, userId, 'PASSWORD_CHANGED', 'user', userId, {});
  },
};
