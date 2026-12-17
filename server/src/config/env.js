import dotenv from 'dotenv';

if (process.env.NODE_ENV !== 'test') {
  dotenv.config();
}

const REQUIRED_VARS = ['MONGODB_URI', 'CLIENT_ORIGIN', 'JWT_SECRET'];
const MIN_JWT_SECRET_LENGTH = 32;

function parsePort(rawPort) {
  if (rawPort === undefined || rawPort === '') {
    return 5000;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(
      `Invalid environment configuration: PORT must be an integer between 1 and 65535 (received "${rawPort}")`
    );
  }

  return parsed;
}

function loadEnv() {
  const missing = REQUIRED_VARS.filter((name) => !process.env[name]?.trim());

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Check server/.env against server/.env.example.`
    );
  }

  const jwtSecret = process.env.JWT_SECRET.trim();
  if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `Invalid environment configuration: JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters`
    );
  }

  const clientOrigin = process.env.CLIENT_ORIGIN.trim();
  if (clientOrigin === '*') {
    throw new Error(
      'Invalid environment configuration: CLIENT_ORIGIN cannot be "*". Specify an explicit origin URL.'
    );
  }

  return Object.freeze({
    port: parsePort(process.env.PORT),
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
    mongodbUri: process.env.MONGODB_URI.trim(),
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '8h',
    clientOrigin,
    seedUserEmail: process.env.SEED_USER_EMAIL?.trim() || '',
    seedUserPassword: process.env.SEED_USER_PASSWORD || '',
  });
}

export const env = loadEnv();
