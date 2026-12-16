import { pool } from '../config/db.js';
import { DEFAULTS } from '../calculations/quoteCalculation.js';

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

export const settingsService = {
  async getSetting(key, conn = null) {
    const db = conn || pool;
    const [rows] = await db.query('SELECT settingValue FROM settings WHERE settingKey = ? LIMIT 1', [key]);
    if (!rows.length) return null;
    const val = rows[0].settingValue;
    if (typeof val !== 'string') return val;
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  },

  async setSetting(key, value, conn = null) {
    const db = conn || pool;
    const json = JSON.stringify(value);
    await db.query(
      'INSERT INTO settings (settingKey, settingValue) VALUES (?, ?) ON DUPLICATE KEY UPDATE settingValue = VALUES(settingValue)',
      [key, json]
    );
  },

  async getBusinessDate(conn = null) {
    const val = await this.getSetting('businessDate', conn);
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return val;
    }
    return todayUtc();
  },

  async setBusinessDate(dateStr, conn = null) {
    await this.setSetting('businessDate', dateStr, conn);
    return dateStr;
  },

  async getQuoteSettings(conn = null) {
    const stored = await this.getSetting('quoteDefaults', conn);
    return stored ? { ...DEFAULTS, ...stored } : { ...DEFAULTS };
  },
};
