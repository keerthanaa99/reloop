import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const execFileAsync = promisify(execFile);

let mongoServer;
let app;
let User;
let ReturnItem;
let seedReturns;
let authToken;
let authUserId;

const TEST_USER = {
  name: 'Analytics Tester',
  email: 'analytics@reloop.test',
  password: 'AnalyticsPassword123!',
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();

  process.env.NODE_ENV = 'test';
  process.env.PORT = '5000';
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'analytics-test-secret-at-least-32-characters-long';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  await mongoose.connect(process.env.MONGODB_URI);

  ({ default: app } = await import('../src/app.js'));
  ({ User } = await import('../src/models/User.js'));
  ({ ReturnItem } = await import('../src/models/ReturnItem.js'));
  ({ seedReturns } = await import('../scripts/seed.js'));

  await ReturnItem.syncIndexes();

  const passwordHash = await bcrypt.hash(TEST_USER.password, 10);
  const user = await User.create({
    name: TEST_USER.name,
    email: TEST_USER.email,
    passwordHash,
  });
  authUserId = user._id.toString();

  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: TEST_USER.email, password: TEST_USER.password });

  authToken = loginRes.body.data.token;
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await ReturnItem.deleteMany({});
});

describe('analytics API and seed verification', () => {
  it('requires authentication for GET /api/analytics/summary', async () => {
    const res = await request(app).get('/api/analytics/summary');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('handles an empty database cleanly with zero totals and empty arrays', async () => {
    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 0,
      pendingInspections: 0,
      pendingProducts: 0,
      repaired: 0,
      resold: 0,
      recycled: 0,
      disposed: 0,
      totalEstimatedRecovery: 0,
      recoveryRate: 0,
      byAction: [],
      byCategory: [],
      byStatus: [],
    });
  });

  it('seeds the 10 section 14 items through services and matches exact dashboard totals', async () => {
    const created = await seedReturns(authUserId);
    expect(created).toHaveLength(10);

    // Ensure demo user is kept intact
    const usersCount = await User.countDocuments();
    expect(usersCount).toBe(1);

    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      total: 10,
      pendingInspections: 2,
      pendingProducts: 6,
      repaired: 2,
      resold: 2,
      recycled: 1,
      disposed: 1,
      totalEstimatedRecovery: 32110,
      recoveryRate: 42.9,
    });

    const repairAction = res.body.data.byAction.find((entry) => entry.action === 'REPAIR');
    expect(repairAction).toEqual({
      action: 'REPAIR',
      count: 3,
      value: 23150,
    });

    expect(res.body.data.byCategory.length).toBeGreaterThan(0);
    expect(res.body.data.byStatus.length).toBeGreaterThan(0);
  });

  it('seed CLI refuses to run in production without --force', async () => {
    let failed = false;
    let stderr = '';

    try {
      await execFileAsync(process.execPath, ['scripts/seed.js'], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          NODE_ENV: 'production',
          MONGODB_URI: 'mongodb://127.0.0.1:27017/unused',
          CLIENT_ORIGIN: 'http://localhost:5173',
          JWT_SECRET: 'production-check-secret-at-least-32-characters',
        },
      });
    } catch (err) {
      failed = true;
      stderr = err.stderr || '';
    }

    expect(failed).toBe(true);
    expect(stderr).toContain('--force');
  });
});
