import { pool, withTransaction } from '../config/db.js';
import { AppError, parsePagination } from '../utils/response.js';
import { auditService } from './auditService.js';
import { userService } from './userService.js';

export const accessRequestService = {
  async create({ fullName, email, mobile, requestedRole, message }) {
    const normalizedEmail = email.trim().toLowerCase();
    const [existingUsers] = await pool.query('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1', [normalizedEmail]);
    if (existingUsers.length) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.', {
        email: 'An account with this email already exists.',
      });
    }
    const [existingPending] = await pool.query(
      `SELECT id FROM accessRequests WHERE LOWER(email) = ? AND status = 'PENDING' LIMIT 1`,
      [normalizedEmail]
    );
    if (existingPending.length) {
      throw new AppError(409, 'REQUEST_PENDING', 'An access request for this email is already pending review.', {
        email: 'A request for this email is already pending review.',
      });
    }

    const [res] = await pool.query(
      `INSERT INTO accessRequests (fullName, email, mobile, requestedRole, message, status)
       VALUES (?, ?, ?, ?, ?, 'PENDING')`,
      [fullName.trim(), normalizedEmail, mobile.trim(), requestedRole, message?.trim() || null]
    );
    return {
      id: res.insertId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      mobile: mobile.trim(),
      requestedRole,
      status: 'PENDING',
    };
  },

  async list(query = {}) {
    const { page, limit, offset, search } = parsePagination(query);
    const where = ['1=1'];
    const params = [];

    if (query.status && ['PENDING', 'APPROVED', 'REJECTED'].includes(query.status)) {
      where.push('ar.status = ?');
      params.push(query.status);
    }
    if (search) {
      where.push('(ar.fullName LIKE ? OR ar.email LIKE ? OR ar.mobile LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = where.join(' AND ');
    const [[countRow]] = await pool.query(`SELECT COUNT(*) AS total FROM accessRequests ar WHERE ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT ar.*, u.fullName AS decidedByName
       FROM accessRequests ar
       LEFT JOIN users u ON u.id = ar.decidedBy
       WHERE ${whereSql}
       ORDER BY ar.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return { items: rows, total: countRow.total, page, limit };
  },

  async decide(actorId, id, { decision, role, temporaryPassword }) {
    return withTransaction(async (conn) => {
      const [rows] = await conn.query('SELECT * FROM accessRequests WHERE id = ? FOR UPDATE', [id]);
      if (!rows.length) {
        throw new AppError(404, 'REQUEST_NOT_FOUND', 'Access request not found.');
      }
      const reqRow = rows[0];
      if (reqRow.status !== 'PENDING') {
        throw new AppError(422, 'INVALID_STATE', `Access request is already ${reqRow.status}.`);
      }

      if (decision === 'REJECTED') {
        await conn.query(
          `UPDATE accessRequests SET status = 'REJECTED', decidedBy = ?, decidedAt = NOW() WHERE id = ?`,
          [actorId, id]
        );
        await auditService.log(conn, actorId, 'ACCESS_REQUEST_REJECTED', 'accessRequest', id, {});
        return { id, status: 'REJECTED' };
      }

      if (!temporaryPassword || temporaryPassword.length < 8) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Temporary password (8+ chars) is required to approve.', {
          temporaryPassword: 'Enter a temporary password with at least 8 characters.',
        });
      }

      const createdUser = await userService.createInConn(conn, actorId, {
        fullName: reqRow.fullName,
        email: reqRow.email,
        mobile: reqRow.mobile,
        role: role || reqRow.requestedRole,
        password: temporaryPassword,
      });

      await conn.query(
        `UPDATE accessRequests SET status = 'APPROVED', decidedBy = ?, decidedAt = NOW() WHERE id = ?`,
        [actorId, id]
      );
      await auditService.log(conn, actorId, 'ACCESS_REQUEST_APPROVED', 'accessRequest', id, {
        createdUserId: createdUser.id,
        role: createdUser.role,
      });

      return { id, status: 'APPROVED', user: createdUser };
    });
  },
};
