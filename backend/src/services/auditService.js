import { pool } from '../config/db.js';

export const auditService = {
  async log(conn, userId, action, entityType, entityId, details = {}) {
    const db = conn || pool;
    await db.query(
      'INSERT INTO auditLogs (userId, action, entityType, entityId, details) VALUES (?, ?, ?, ?, ?)',
      [userId ?? null, action, entityType, entityId, JSON.stringify(details ?? {})]
    );
  },
};
