import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_VARS = ['MONGODB_URI', 'CLIENT_ORIGIN'];

function parsePort(rawPort) {
  if (rawPort === undefined || rawPort === '') {
    return 5000;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid environment configuration: PORT must be an integer between 1 and 65535 (received "${rawPort}")`);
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

  return Object.freeze({
    port: parsePort(process.env.PORT),
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
    mongodbUri: process.env.MONGODB_URI.trim(),
    clientOrigin: process.env.CLIENT_ORIGIN.trim(),
  });
}

export const env = loadEnv();
