import bcrypt from 'bcrypt';
import { pool, withTransaction } from '../config/db.js';
import { AppError, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';

export const userService = {
  async list(query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const where = ['1=1'];
    const params = [];

    if (query.role) {
      where.push('u.role = ?');
      params.push(query.role);
    }
    if (search) {
      where.push('(u.fullName LIKE ? OR u.email LIKE ? OR u.mobile LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM users u WHERE ${whereSql}`, params);

    const [rows] = await pool.query(
      `SELECT u.id, u.fullName, u.email, u.mobile, u.role, u.isActive, u.failedAttempts, u.lockedUntil, u.createdAt,
              TIMESTAMPDIFF(SECOND, NOW(), u.lockedUntil) AS lockSecondsRemaining
       FROM users u
       WHERE ${whereSql}
       ORDER BY u.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map((u) => ({
        ...u,
        isActive: Boolean(u.isActive),
        isLocked: u.lockSecondsRemaining !== null && u.lockSecondsRemaining > 0,
      })),
      total: countRow.total,
      page,
      limit,
    };
  },

  async listAgents() {
    const [rows] = await pool.query(
      `SELECT id, fullName, email, mobile FROM users WHERE role = 'AGENT' AND isActive = TRUE ORDER BY fullName ASC`
    );
    return { items: rows };
  },

  async createInConn(conn, actorId, { fullName, email, mobile, role, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const [dup] = await conn.query('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1', [normalizedEmail]);
    if (dup.length) {
      throw new AppError(409, 'EMAIL_EXISTS', 'A user with this email already exists.', {
        email: 'Email already registered.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [res] = await conn.query(
      `INSERT INTO users (fullName, email, mobile, passwordHash, role, isActive)
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [fullName.trim(), normalizedEmail, mobile?.trim() || null, passwordHash, role]
    );
    const newUserId = res.insertId;

    // Link proposer with matching mobile when creating a CUSTOMER
    if (role === 'CUSTOMER' && mobile?.trim()) {
      await conn.query('UPDATE proposers SET userId = ? WHERE mobile = ? AND userId IS NULL', [
        newUserId,
        mobile.trim(),
      ]);
    }

    await auditService.log(conn, actorId, 'USER_CREATED', 'user', newUserId, {
      email: normalizedEmail,
      role,
    });

    return {
      id: newUserId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      mobile: mobile?.trim() || null,
      role,
      isActive: true,
    };
  },

  async create(actorId, payload) {
    return withTransaction((conn) => this.createInConn(conn, actorId, payload));
  },

  async update(actorId, userId, payload) {
    const [rows] = await pool.query('SELECT id, role, isActive, fullName, mobile FROM users WHERE id = ? LIMIT 1', [
      userId,
    ]);
    if (!rows.length) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }

    const next = {
      fullName: payload.fullName?.trim() ?? rows[0].fullName,
      mobile: payload.mobile !== undefined ? payload.mobile?.trim() || null : rows[0].mobile,
      role: payload.role ?? rows[0].role,
      isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : Boolean(rows[0].isActive),
    };

    await pool.query(
      'UPDATE users SET fullName = ?, mobile = ?, role = ?, isActive = ? WHERE id = ?',
      [next.fullName, next.mobile, next.role, next.isActive, userId]
    );

    if (next.role === 'CUSTOMER' && next.mobile) {
      await pool.query('UPDATE proposers SET userId = ? WHERE mobile = ? AND userId IS NULL', [
        userId,
        next.mobile,
      ]);
    }

    await auditService.log(null, actorId, 'USER_UPDATED', 'user', userId, next);
    return { id: userId, ...next };
  },

  async unlock(actorId, userId) {
    const [rows] = await pool.query('SELECT id FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!rows.length) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
    }
    await pool.query('UPDATE users SET failedAttempts = 0, lockedUntil = NULL WHERE id = ?', [userId]);
    await auditService.log(null, actorId, 'USER_UNLOCKED', 'user', userId, {});
    return { id: userId, isLocked: false };
  },
};
