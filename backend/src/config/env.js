import dotenv from 'dotenv';

dotenv.config();

const requiredInProd = ['MONGODB_URI', 'JWT_SECRET'];
if (process.env.NODE_ENV === 'production') {
  for (const key of requiredInProd) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable in production: ${key}`);
    }
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/savora',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-savora-change-me-in-production-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  publicAppUrl: (process.env.PUBLIC_APP_URL || process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, ''),
  allowedOrigins: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean),
  serveFrontend: process.env.SERVE_FRONTEND === 'true',
  superAdmin: {
    email: process.env.SUPER_ADMIN_EMAIL || 'superadmin@savora.app',
    password: process.env.SUPER_ADMIN_PASSWORD || 'Admin@12345',
    name: process.env.SUPER_ADMIN_NAME || 'Savora Founder',
  },
};
