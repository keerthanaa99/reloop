import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;
let app;
let User;
let ReturnItem;
let errorHandler;

const TEST_USER = {
  name: 'Demo User',
  email: 'demo@reloop.test',
  password: 'TestPassword123!',
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();

  process.env.NODE_ENV = 'test';
  process.env.PORT = '5000';
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-secret-key-at-least-32-characters-long';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  await mongoose.connect(process.env.MONGODB_URI);

  ({ default: app } = await import('../src/app.js'));
  ({ User } = await import('../src/models/User.js'));
  ({ ReturnItem } = await import('../src/models/ReturnItem.js'));
  ({ errorHandler } = await import('../src/middleware/error.js'));
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  await ReturnItem.deleteMany({});

  const passwordHash = await bcrypt.hash(TEST_USER.password, 10);
  await User.create({
    name: TEST_USER.name,
    email: TEST_USER.email,
    passwordHash,
  });
});

describe('auth API', () => {
  it('logs in successfully with valid credentials and omits passwordHash', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email, password: TEST_USER.password });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTypeOf('string');
    expect(res.body.data.user).toMatchObject({
      name: TEST_USER.name,
      email: TEST_USER.email,
    });
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('returns the exact same 401 UNAUTHORIZED error for wrong password and unknown email', async () => {
    const wrongPasswordRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email, password: 'WrongPassword!' });

    const unknownEmailRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@reloop.test', password: TEST_USER.password });

    expect(wrongPasswordRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);
    expect(wrongPasswordRes.body.error.code).toBe('UNAUTHORIZED');
    expect(unknownEmailRes.body).toEqual(wrongPasswordRes.body);
  });

  it('rejects invalid login body, unknown fields, and operator objects with 400 VALIDATION_ERROR', async () => {
    const missingPasswordRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email });

    expect(missingPasswordRes.status).toBe(400);
    expect(missingPasswordRes.body.error.code).toBe('VALIDATION_ERROR');

    const extraFieldRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email, password: TEST_USER.password, role: 'admin' });

    expect(extraFieldRes.status).toBe(400);
    expect(extraFieldRes.body.error.code).toBe('VALIDATION_ERROR');

    const injectionObjectRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email, password: { $ne: null } });

    expect(injectionObjectRes.status).toBe(400);
    expect(injectionObjectRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects /api/auth/me with missing token -> 401 UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects /api/auth/me with bad or wrongly signed token -> 401 UNAUTHORIZED', async () => {
    const malformedRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-jwt');

    expect(malformedRes.status).toBe(401);
    expect(malformedRes.body.error.code).toBe('UNAUTHORIZED');

    const wrongSecretToken = jwt.sign({ sub: new mongoose.Types.ObjectId().toString() }, 'wrong-secret-key');
    const wrongSecretRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${wrongSecretToken}`);

    expect(wrongSecretRes.status).toBe(401);
    expect(wrongSecretRes.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns the current user on /api/auth/me with valid token', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_USER.email, password: TEST_USER.password });

    const token = loginRes.body.data.token;
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data).toMatchObject({
      name: TEST_USER.name,
      email: TEST_USER.email,
    });
    expect(meRes.body.data.passwordHash).toBeUndefined();
  });

  it('sets trust proxy to 1 so rate limiting tracks forwarded client IPs', async () => {
    expect(app.get('trust proxy')).toBe(1);

    const firstIp = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.10')
      .send({ email: TEST_USER.email, password: 'WrongPassword!' });

    const secondIp = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.11')
      .send({ email: TEST_USER.email, password: 'WrongPassword!' });

    expect(firstIp.status).toBe(401);
    expect(secondIp.status).toBe(401);
    expect(firstIp.headers.ratelimit).toContain('r=19');
    expect(secondIp.headers.ratelimit).toContain('r=19');
  });
});

describe('models and central error handler mapping', () => {
  function runErrorHandler(err) {
    let statusCode = 200;
    let body = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };
    errorHandler(err, {}, res, () => {});
    return { statusCode, body };
  }

  it('enforces ReturnItem unique productId (DUPLICATE_PRODUCT_ID 409) and optimisticConcurrency (CONFLICT 409)', async () => {
    await ReturnItem.syncIndexes();

    const baseItem = {
      productId: 'rl-0001',
      productName: 'Headphones',
      category: 'ELECTRONICS',
      originalPrice: 10000,
      returnReason: 'No sound on left side',
      returnDate: new Date('2026-12-14'),
    };

    const first = await ReturnItem.create(baseItem);
    expect(first.productId).toBe('RL-0001');
    expect(first.status).toBe('RECEIVED');

    let duplicateErr = null;
    try {
      await ReturnItem.create(baseItem);
    } catch (err) {
      duplicateErr = err;
    }
    const dupMapped = runErrorHandler(duplicateErr);
    expect(dupMapped.statusCode).toBe(409);
    expect(dupMapped.body.error.code).toBe('DUPLICATE_PRODUCT_ID');

    const copyA = await ReturnItem.findById(first._id);
    const copyB = await ReturnItem.findById(first._id);
    copyA.productName = 'Updated Headphones A';
    await copyA.save();

    let versionErr = null;
    try {
      copyB.productName = 'Updated Headphones B';
      await copyB.save();
    } catch (err) {
      versionErr = err;
    }
    const versionMapped = runErrorHandler(versionErr);
    expect(versionMapped.statusCode).toBe(409);
    expect(versionMapped.body.error.code).toBe('CONFLICT');
  });

  it('maps Mongoose ValidationError and CastError to 400 VALIDATION_ERROR', async () => {
    let validationErr = null;
    try {
      await ReturnItem.create({ productId: 'RL-BAD' });
    } catch (err) {
      validationErr = err;
    }
    const valMapped = runErrorHandler(validationErr);
    expect(valMapped.statusCode).toBe(400);
    expect(valMapped.body.error.code).toBe('VALIDATION_ERROR');

    let castErr = null;
    try {
      await ReturnItem.findById('not-an-object-id');
    } catch (err) {
      castErr = err;
    }
    const castMapped = runErrorHandler(castErr);
    expect(castMapped.statusCode).toBe(400);
    expect(castMapped.body.error.code).toBe('VALIDATION_ERROR');
  });
});
