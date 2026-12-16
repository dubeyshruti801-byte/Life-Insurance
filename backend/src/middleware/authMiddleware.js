import crypto from 'node:crypto';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/response.js';
import { verifyJwt } from '../utils/jwt.js';

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function extractToken(req) {
  const cookieToken = req.cookies?.[env.cookieName];
  if (cookieToken) return cookieToken;
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Please sign in to continue.');
    }

    // Stateless HS256 JWT path (issued by /auth/login)
    if (token.split('.').length === 3) {
      const payload = verifyJwt(token, env.jwtSecret);
      if (!payload || !payload.sub || !payload.role) {
        throw new AppError(401, 'UNAUTHORIZED', 'Your JWT token is invalid or expired. Please sign in again.');
      }
      const [userRows] = await pool.query(
        'SELECT id, fullName, email, mobile, role, isActive FROM users WHERE id = ? LIMIT 1',
        [payload.sub]
      );
      if (!userRows.length || !userRows[0].isActive) {
        throw new AppError(401, 'ACCOUNT_DISABLED', 'Your account is deactivated.');
      }
      req.user = {
        id: userRows[0].id,
        fullName: userRows[0].fullName,
        email: userRows[0].email,
        mobile: userRows[0].mobile ?? null,
        role: userRows[0].role,
      };
      return next();
    }

    // Fallback for legacy/test session tokens
    const tokenHash = hashToken(token);
    const [rows] = await pool.query(
      `SELECT s.id AS sessionId, s.userId,
              TIMESTAMPDIFF(SECOND, s.lastActivityAt, NOW()) AS idleSeconds,
              u.fullName, u.email, u.mobile, u.role, u.isActive
       FROM sessions s
       JOIN users u ON u.id = s.userId
       WHERE s.tokenHash = ?
       LIMIT 1`,
      [tokenHash]
    );

    if (!rows.length) {
      throw new AppError(401, 'UNAUTHORIZED', 'Your session is invalid or expired. Please sign in again.');
    }

    const row = rows[0];
    if (row.idleSeconds > 30 * 60) {
      await pool.query('DELETE FROM sessions WHERE id = ?', [row.sessionId]);
      throw new AppError(401, 'SESSION_EXPIRED', 'Session timed out after 30 minutes of inactivity.');
    }

    if (!row.isActive) {
      throw new AppError(401, 'ACCOUNT_DISABLED', 'Your account is deactivated.');
    }

    await pool.query('UPDATE sessions SET lastActivityAt = NOW() WHERE id = ?', [row.sessionId]);
    req.user = {
      id: row.userId,
      fullName: row.fullName,
      email: row.email,
      mobile: row.mobile,
      role: row.role,
    };
    req.sessionId = row.sessionId;
    return next();
  } catch (err) {
    return next(err);
  }
}
