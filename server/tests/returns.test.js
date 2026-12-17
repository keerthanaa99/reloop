import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;
let app;
let User;
let ReturnItem;
let authToken;
let authUserId;

const TEST_USER = {
  name: 'Returns Desk Agent',
  email: 'agent@reloop.test',
  password: 'AgentPassword123!',
};

const BASE_RETURN = {
  productId: 'RL-0001',
  productName: 'Headphones',
  category: 'ELECTRONICS',
  originalPrice: 10000,
  returnReason: 'No sound on left side',
  returnDate: '2026-12-14',
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();

  process.env.NODE_ENV = 'test';
  process.env.PORT = '5000';
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'returns-test-secret-at-least-32-characters-long';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  await mongoose.connect(process.env.MONGODB_URI);

  ({ default: app } = await import('../src/app.js'));
  ({ User } = await import('../src/models/User.js'));
  ({ ReturnItem } = await import('../src/models/ReturnItem.js'));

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

function authHeader() {
  return { Authorization: `Bearer ${authToken}` };
}

async function createReturnItem(overrides = {}) {
  const res = await request(app)
    .post('/api/returns')
    .set(authHeader())
    .send({ ...BASE_RETURN, ...overrides });
  return res;
}

describe('returns API — auth and validation (section 11)', () => {
  it('rejects unauthenticated requests with 401 UNAUTHORIZED', async () => {
    const validId = new mongoose.Types.ObjectId().toString();

    const listRes = await request(app).get('/api/returns');
    expect(listRes.status).toBe(401);
    expect(listRes.body.error.code).toBe('UNAUTHORIZED');

    const createRes = await request(app).post('/api/returns').send(BASE_RETURN);
    expect(createRes.status).toBe(401);

    const getRes = await request(app).get(`/api/returns/${validId}`);
    expect(getRes.status).toBe(401);

    const patchRes = await request(app)
      .patch(`/api/returns/${validId}`)
      .send({ productName: 'Updated' });
    expect(patchRes.status).toBe(401);

    const assessRes = await request(app)
      .put(`/api/returns/${validId}/assessment`)
      .send({});
    expect(assessRes.status).toBe(401);

    const decideRes = await request(app)
      .post(`/api/returns/${validId}/decision`)
      .send({});
    expect(decideRes.status).toBe(401);

    const transitionRes = await request(app)
      .post(`/api/returns/${validId}/transitions`)
      .send({});
    expect(transitionRes.status).toBe(401);
  });

  it('rejects duplicate productId with 409 DUPLICATE_PRODUCT_ID', async () => {
    const first = await createReturnItem();
    expect(first.status).toBe(201);

    const second = await createReturnItem({ productId: 'rl-0001' });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('DUPLICATE_PRODUCT_ID');
  });

  it('rejects body containing status or other unknown fields with 400 VALIDATION_ERROR', async () => {
    const postRes = await createReturnItem({ status: 'SOLD' });
    expect(postRes.status).toBe(400);
    expect(postRes.body.error.code).toBe('VALIDATION_ERROR');

    const created = await createReturnItem();
    const id = created.body.data._id;

    const patchRes = await request(app)
      .patch(`/api/returns/${id}`)
      .set(authHeader())
      .send({ status: 'INSPECTED' });
    expect(patchRes.status).toBe(400);
    expect(patchRes.body.error.code).toBe('VALIDATION_ERROR');

    const assessRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'WORKING',
        cosmeticGrade: 'B',
        safetyHazard: false,
        status: 'SOLD',
      });
    expect(assessRes.status).toBe(400);
    expect(assessRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects invalid ObjectIds with 400 VALIDATION_ERROR and unknown ObjectIds with 404 NOT_FOUND', async () => {
    const badGet = await request(app)
      .get('/api/returns/not-a-valid-id')
      .set(authHeader());
    expect(badGet.status).toBe(400);
    expect(badGet.body.error.code).toBe('VALIDATION_ERROR');

    const badAssess = await request(app)
      .put('/api/returns/12345/assessment')
      .set(authHeader())
      .send({
        functionalStatus: 'WORKING',
        cosmeticGrade: 'B',
        safetyHazard: false,
      });
    expect(badAssess.status).toBe(400);
    expect(badAssess.body.error.code).toBe('VALIDATION_ERROR');

    const missingId = new mongoose.Types.ObjectId().toString();
    const notFoundRes = await request(app)
      .get(`/api/returns/${missingId}`)
      .set(authHeader());
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects future return dates, non-integer prices, zero repairCost when repair is eligible, and missingParts without cost', async () => {
    const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const futureRes = await createReturnItem({ returnDate: tomorrow });
    expect(futureRes.status).toBe(400);
    expect(futureRes.body.error.code).toBe('VALIDATION_ERROR');

    const floatPriceRes = await createReturnItem({ originalPrice: 99.5 });
    expect(floatPriceRes.status).toBe(400);
    expect(floatPriceRes.body.error.code).toBe('VALIDATION_ERROR');

    const created = await createReturnItem();
    const id = created.body.data._id;

    const zeroRepairRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'FAULTY',
        cosmeticGrade: 'B',
        safetyHazard: false,
        repairCost: 0,
      });
    expect(zeroRepairRes.status).toBe(400);
    expect(zeroRepairRes.body.error.code).toBe('VALIDATION_ERROR');

    const missingPartsNoCostRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'WORKING',
        cosmeticGrade: 'A',
        safetyHazard: false,
        missingParts: ['stand'],
        repairCost: 500,
      });
    expect(missingPartsNoCostRes.status).toBe(400);
    expect(missingPartsNoCostRes.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('returns API — list, search, pagination, and PATCH', () => {
  it('supports status/category filters, escaped search, pagination, and rejects limit > 50', async () => {
    await createReturnItem({
      productId: 'RL-1001',
      productName: 'Monitor (Pro)',
      category: 'ELECTRONICS',
    });
    await createReturnItem({
      productId: 'RL-1002',
      productName: 'Desk Chair',
      category: 'FURNITURE',
    });
    await createReturnItem({
      productId: 'RL-1003',
      productName: 'Headphones',
      category: 'ELECTRONICS',
    });

    const filtered = await request(app)
      .get('/api/returns?status=RECEIVED&category=ELECTRONICS&page=1&limit=1')
      .set(authHeader());

    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.meta).toEqual({ page: 1, limit: 1, total: 2 });

    const regexEscaped = await request(app)
      .get('/api/returns?search=(Pro)')
      .set(authHeader());
    expect(regexEscaped.status).toBe(200);
    expect(regexEscaped.body.data).toHaveLength(1);
    expect(regexEscaped.body.data[0].productId).toBe('RL-1001');

    const wildcardNotAll = await request(app)
      .get('/api/returns?search=.*')
      .set(authHeader());
    expect(wildcardNotAll.status).toBe(200);
    expect(wildcardNotAll.body.data).toHaveLength(0);

    const tooMany = await request(app)
      .get('/api/returns?limit=51')
      .set(authHeader());
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('allows PATCH while RECEIVED and rejects PATCH after inspection (409 INVALID_TRANSITION)', async () => {
    const created = await createReturnItem();
    const id = created.body.data._id;

    const patchOk = await request(app)
      .patch(`/api/returns/${id}`)
      .set(authHeader())
      .send({ productName: 'Wireless Headphones', originalPrice: 11000 });
    expect(patchOk.status).toBe(200);
    expect(patchOk.body.data.productName).toBe('Wireless Headphones');
    expect(patchOk.body.data.originalPrice).toBe(11000);

    const assessRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'WORKING',
        cosmeticGrade: 'B',
        safetyHazard: false,
      });
    expect(assessRes.status).toBe(200);
    expect(assessRes.body.data.status).toBe('INSPECTED');

    const patchAfter = await request(app)
      .patch(`/api/returns/${id}`)
      .set(authHeader())
      .send({ productName: 'Should Fail' });
    expect(patchAfter.status).toBe(409);
    expect(patchAfter.body.error.code).toBe('INVALID_TRANSITION');
  });
});

describe('returns API — decisions, overrides, re-assessment, and full repair-to-sold flow', () => {
  it('rejects override without reason (400) and hazard override to RESELL (422)', async () => {
    const normalRes = await createReturnItem({ productId: 'RL-2001' });
    const normalId = normalRes.body.data._id;

    await request(app)
      .put(`/api/returns/${normalId}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'FAULTY',
        cosmeticGrade: 'B',
        safetyHazard: false,
        repairCost: 1500,
      });

    const overrideNoReason = await request(app)
      .post(`/api/returns/${normalId}/decision`)
      .set(authHeader())
      .send({ action: 'RECYCLE' });
    expect(overrideNoReason.status).toBe(400);
    expect(overrideNoReason.body.error.code).toBe('VALIDATION_ERROR');

    const hazardRes = await createReturnItem({
      productId: 'RL-2002',
      category: 'APPLIANCE',
      originalPrice: 25000,
    });
    const hazardId = hazardRes.body.data._id;

    await request(app)
      .put(`/api/returns/${hazardId}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'WORKING',
        cosmeticGrade: 'A',
        safetyHazard: true,
      });

    const hazardOverride = await request(app)
      .post(`/api/returns/${hazardId}/decision`)
      .set(authHeader())
      .send({ action: 'RESELL' });
    expect(hazardOverride.status).toBe(422);
    expect(hazardOverride.body.error.code).toBe('INELIGIBLE_ACTION');
  });

  it('completes register -> assess -> decide -> repair -> repaired -> sold with full history', async () => {
    const regRes = await createReturnItem();
    expect(regRes.status).toBe(201);
    const id = regRes.body.data._id;

    const assessRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'FAULTY',
        cosmeticGrade: 'B',
        safetyHazard: false,
        missingParts: [],
        missingPartsCost: 0,
        repairCost: 1500,
        notes: 'Left driver issue',
      });
    expect(assessRes.status).toBe(200);
    expect(assessRes.body.data.status).toBe('INSPECTED');
    expect(assessRes.body.data.recommendation.action).toBe('REPAIR');

    const decideRes = await request(app)
      .post(`/api/returns/${id}/decision`)
      .set(authHeader())
      .send({ action: 'REPAIR', overrideReason: 'ignored because matches recommendation' });
    expect(decideRes.status).toBe(200);
    expect(decideRes.body.data.status).toBe('DECIDED');
    expect(decideRes.body.data.decision).toMatchObject({
      action: 'REPAIR',
      netValue: 5700,
      isOverride: false,
      overrideReason: null,
    });

    const invalidTransition = await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'SOLD', note: 'Skip repair' });
    expect(invalidTransition.status).toBe(409);
    expect(invalidTransition.body.error.code).toBe('INVALID_TRANSITION');

    const inRepairRes = await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'IN_REPAIR', note: 'Sent to repair bench' });
    expect(inRepairRes.status).toBe(200);
    expect(inRepairRes.body.data.status).toBe('IN_REPAIR');

    const repairedRes = await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'REPAIRED', note: 'Driver replaced and tested' });
    expect(repairedRes.status).toBe(200);
    expect(repairedRes.body.data.status).toBe('REPAIRED');
    expect(repairedRes.body.data.repairedAt).toBeTruthy();

    const soldRes = await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'SOLD', note: 'Sold as refurbished' });
    expect(soldRes.status).toBe(200);
    expect(soldRes.body.data.status).toBe('SOLD');

    const history = soldRes.body.data.history;
    expect(history).toHaveLength(6);
    expect(history.map((h) => [h.from, h.to])).toEqual([
      [null, 'RECEIVED'],
      ['RECEIVED', 'INSPECTED'],
      ['INSPECTED', 'DECIDED'],
      ['DECIDED', 'IN_REPAIR'],
      ['IN_REPAIR', 'REPAIRED'],
      ['REPAIRED', 'SOLD'],
    ]);
    for (const entry of history) {
      expect(entry.by._id).toBe(authUserId);
      expect(entry.at).toBeTruthy();
    }

    const afterFinal = await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'RECYCLED' });
    expect(afterFinal.status).toBe(409);
    expect(afterFinal.body.error.code).toBe('INVALID_TRANSITION');
  });

  it('re-assessment from DECIDED returns status to INSPECTED, clears decision, and records history', async () => {
    const regRes = await createReturnItem({ productId: 'RL-3001' });
    const id = regRes.body.data._id;

    await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'FAULTY',
        cosmeticGrade: 'B',
        safetyHazard: false,
        repairCost: 1500,
      });

    await request(app)
      .post(`/api/returns/${id}/decision`)
      .set(authHeader())
      .send({
        action: 'RECYCLE',
        overrideReason: 'Parts unavailable at initial check',
      });

    const reassessRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'WORKING',
        cosmeticGrade: 'B',
        safetyHazard: false,
      });

    expect(reassessRes.status).toBe(200);
    expect(reassessRes.body.data.status).toBe('INSPECTED');
    expect(reassessRes.body.data.decision).toBeUndefined();
    expect(reassessRes.body.data.recommendation.action).toBe('RESELL');
    expect(reassessRes.body.data.history.map((h) => [h.from, h.to])).toEqual([
      [null, 'RECEIVED'],
      ['RECEIVED', 'INSPECTED'],
      ['INSPECTED', 'DECIDED'],
      ['DECIDED', 'INSPECTED'],
    ]);
  });

  it('from IN_REPAIR, a new assessment returns 200, sets INSPECTED, clears decision, and adds history', async () => {
    const regRes = await createReturnItem({ productId: 'RL-3002' });
    const id = regRes.body.data._id;

    await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'FAULTY',
        cosmeticGrade: 'B',
        safetyHazard: false,
        repairCost: 1500,
      });

    await request(app)
      .post(`/api/returns/${id}/decision`)
      .set(authHeader())
      .send({ action: 'REPAIR' });

    await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'IN_REPAIR', note: 'Started repair' });

    const reassessRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'NOT_REPAIRABLE',
        cosmeticGrade: 'C',
        safetyHazard: false,
      });

    expect(reassessRes.status).toBe(200);
    expect(reassessRes.body.data.status).toBe('INSPECTED');
    expect(reassessRes.body.data.decision).toBeUndefined();
    expect(reassessRes.body.data.history.map((h) => [h.from, h.to])).toEqual([
      [null, 'RECEIVED'],
      ['RECEIVED', 'INSPECTED'],
      ['INSPECTED', 'DECIDED'],
      ['DECIDED', 'IN_REPAIR'],
      ['IN_REPAIR', 'INSPECTED'],
    ]);
  });

  it('from IN_REPAIR, POST transitions to INSPECTED returns 409', async () => {
    const regRes = await createReturnItem({ productId: 'RL-3003' });
    const id = regRes.body.data._id;

    await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'FAULTY',
        cosmeticGrade: 'B',
        safetyHazard: false,
        repairCost: 1500,
      });

    await request(app)
      .post(`/api/returns/${id}/decision`)
      .set(authHeader())
      .send({ action: 'REPAIR' });

    await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'IN_REPAIR' });

    const manualToInspected = await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'INSPECTED' });

    expect(manualToInspected.status).toBe(409);
    expect(manualToInspected.body.error.code).toBe('INVALID_TRANSITION');
  });

  it('overrides REPAIR to RECYCLE with a valid reason giving isOverride=true and netValue=600', async () => {
    const regRes = await createReturnItem({ productId: 'RL-3004' });
    const id = regRes.body.data._id;

    const assessRes = await request(app)
      .put(`/api/returns/${id}/assessment`)
      .set(authHeader())
      .send({
        functionalStatus: 'FAULTY',
        cosmeticGrade: 'B',
        safetyHazard: false,
        repairCost: 1500,
      });
    expect(assessRes.body.data.recommendation.action).toBe('REPAIR');

    const decideRes = await request(app)
      .post(`/api/returns/${id}/decision`)
      .set(authHeader())
      .send({
        action: 'RECYCLE',
        overrideReason: 'Repair parts are not available',
      });

    expect(decideRes.status).toBe(200);
    expect(decideRes.body.data.status).toBe('DECIDED');
    expect(decideRes.body.data.decision).toMatchObject({
      action: 'RECYCLE',
      netValue: 600,
      isOverride: true,
      overrideReason: 'Repair parts are not available',
    });
  });

  it('POST transitions with an unknown status returns 400 VALIDATION_ERROR from Zod boundary validation', async () => {
    const regRes = await createReturnItem({ productId: 'RL-3005' });
    const id = regRes.body.data._id;

    const res = await request(app)
      .post(`/api/returns/${id}/transitions`)
      .set(authHeader())
      .send({ to: 'UNKNOWN_STATUS' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
