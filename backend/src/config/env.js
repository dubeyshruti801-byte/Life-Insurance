import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../../.env');

try {
  process.loadEnvFile(envPath);
} catch {
  // .env is optional when variables are provided by the environment
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  demoMode: String(process.env.DEMO_MODE || 'false').toLowerCase() === 'true',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'life_insurance',
  },
  cookieName: process.env.COOKIE_NAME || 'li_session',
  jwtSecret: process.env.JWT_SECRET || 'dev-life-insurance-jwt-secret-change-in-prod',
  jwtExpiresInSeconds: Number(process.env.JWT_EXPIRES_IN_SECONDS || 1800),
  seedPassword: process.env.SEED_PASSWORD || 'Demo@1234',
};
