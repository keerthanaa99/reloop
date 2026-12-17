import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGINAL_ENV = { ...process.env };

describe('env configuration validation', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = {
      ...ORIGINAL_ENV,
      NODE_ENV: 'test',
      PORT: '5000',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/reloop-test',
      JWT_SECRET: 'test-secret-key-at-least-32-characters-long',
      CLIENT_ORIGIN: 'http://localhost:5173',
    };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.resetModules();
  });

  it('rejects wildcard CLIENT_ORIGIN "*" with a clear error message', async () => {
    process.env.CLIENT_ORIGIN = '*';

    await expect(import('../src/config/env.js')).rejects.toThrow(
      'Invalid environment configuration: CLIENT_ORIGIN cannot be "*". Specify an explicit origin URL.'
    );
  });

  it('accepts an explicit CLIENT_ORIGIN URL', async () => {
    const { env } = await import('../src/config/env.js');
    expect(env.clientOrigin).toBe('http://localhost:5173');
  });
});
