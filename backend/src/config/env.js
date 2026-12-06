const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env'), quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  console.error('Copy backend/.env.example to backend/.env and fill in the values.');
  process.exit(1);
}

const toBool = (value, fallback) =>
  value === undefined || value === '' ? fallback : String(value).toLowerCase() === 'true';

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  emailMode: process.env.EMAIL_MODE || 'console',
  requireEmailVerification: toBool(process.env.REQUIRE_EMAIL_VERIFICATION, true),
  // EMAIL_MODE=relay: the API posts to a Google Apps Script web app (doc 6.5).
  // Never commit these values.
  emailRelayUrl: process.env.EMAIL_RELAY_URL,
  emailRelaySecret: process.env.EMAIL_RELAY_SECRET,
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM,
  },
  // Secret for the scheduled call POST /jobs/pending-reminders (header x-jobs-secret). Empty means the call is always refused.
  jobsSecret: process.env.JOBS_SECRET,
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL,
  seedPassword: process.env.SEED_PASSWORD,
};