import { recommendDisposition } from '../domain/engine.js';
import { canAssess, canDecide, canTransition } from '../domain/lifecycle.js';
import { LIFECYCLE_ERROR_CODE, STATUS } from '../domain/rules.js';
import { ReturnItem } from '../models/ReturnItem.js';
import { ApiError } from '../utils/ApiError.js';

const LIFECYCLE_STATUS_CODE = Object.freeze({
  [LIFECYCLE_ERROR_CODE.INVALID_TRANSITION]: 409,
  [LIFECYCLE_ERROR_CODE.INELIGIBLE_ACTION]: 422,
  [LIFECYCLE_ERROR_CODE.VALIDATION_ERROR]: 400,
});

function throwLifecycleError(check) {
  const statusCode = LIFECYCLE_STATUS_CODE[check.code] || 400;
  throw new ApiError(statusCode, check.code, check.message);
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findReturnOrFail(id) {
  const item = await ReturnItem.findById(id);
  if (!item) {
    throw new ApiError(404, 'NOT_FOUND', 'Return item not found');
  }
  return item;
}

async function populateReturn(item) {
  return item.populate([
    { path: 'assessment.assessedBy', select: 'name email' },
    { path: 'decision.decidedBy', select: 'name email' },
    { path: 'history.by', select: 'name email' },
  ]);
}

export async function createReturn(data, userId) {
  const now = new Date();
  const item = await ReturnItem.create({
    ...data,
    status: STATUS.RECEIVED,
    history: [
      {
        from: null,
        to: STATUS.RECEIVED,
        note: 'Return registered',
        by: userId,
        at: now,
      },
    ],
  });

  return populateReturn(item);
}

export async function listReturns({ status, category, search, page, limit }) {
  const filter = {};

  if (status) {
    filter.status = status;
  }
  if (category) {
    filter.category = category;
  }
  if (search) {
    const regex = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ productId: regex }, { productName: regex }];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ReturnItem.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ReturnItem.countDocuments(filter),
  ]);

  return {
    items,
    meta: { page, limit, total },
  };
}

export async function getReturnById(id) {
  const item = await findReturnOrFail(id);
  return populateReturn(item);
}

export async function updateReturn(id, updates, _userId) {
  const item = await findReturnOrFail(id);

  if (item.status !== STATUS.RECEIVED) {
    throw new ApiError(
      409,
      'INVALID_TRANSITION',
      `Cannot edit return item while status is ${item.status}`
    );
  }

  Object.assign(item, updates);
  await item.save();
  return populateReturn(item);
}

export async function assessReturn(id, assessmentInput, userId) {
  const item = await findReturnOrFail(id);
  const check = canAssess(item.status);
  if (!check.allowed) {
    throwLifecycleError(check);
  }

  const missingPartsCost = assessmentInput.missingPartsCost ?? 0;
  const repairCost = assessmentInput.repairCost ?? 0;

  const recommendation = recommendDisposition({
    originalPrice: item.originalPrice,
    category: item.category,
    functionalStatus: assessmentInput.functionalStatus,
    cosmeticGrade: assessmentInput.cosmeticGrade,
    safetyHazard: assessmentInput.safetyHazard,
    missingParts: assessmentInput.missingParts,
    missingPartsCost,
    repairCost,
  });

  const now = new Date();
  item.assessment = {
    ...assessmentInput,
    missingPartsCost,
    repairCost,
    assessedBy: userId,
    assessedAt: now,
  };
  item.recommendation = {
    ...recommendation,
    generatedAt: now,
  };
  item.status = check.to;

  if (check.clearDecision) {
    item.decision = undefined;
  }

  if (check.addHistory) {
    item.history.push({
      from: check.from,
      to: check.to,
      note: check.clearDecision
        ? 'Re-assessed; previous decision cleared'
        : 'Assessment recorded',
      by: userId,
      at: now,
    });
  }

  await item.save();
  return populateReturn(item);
}

export async function decideReturn(id, { action, overrideReason }, userId) {
  const item = await findReturnOrFail(id);
  const check = canDecide({
    currentStatus: item.status,
    action,
    recommendation: item.recommendation,
    overrideReason,
  });
  if (!check.allowed) {
    throwLifecycleError(check);
  }

  const now = new Date();
  item.decision = {
    action: check.action,
    netValue: check.netValue,
    isOverride: check.isOverride,
    overrideReason: check.overrideReason,
    decidedBy: userId,
    decidedAt: now,
  };
  item.status = check.to;
  item.history.push({
    from: check.from,
    to: check.to,
    note: check.isOverride
      ? `Decision: ${check.action} (override: ${check.overrideReason})`
      : `Decision: ${check.action}`,
    by: userId,
    at: now,
  });

  await item.save();
  return populateReturn(item);
}

export async function transitionReturn(id, { to, note }, userId) {
  const item = await findReturnOrFail(id);
  const check = canTransition({
    currentStatus: item.status,
    to,
    decisionAction: item.decision?.action,
  });
  if (!check.allowed) {
    throwLifecycleError(check);
  }

  const now = new Date();
  item.status = check.to;
  if (check.setsRepairedAt) {
    item.repairedAt = now;
  }

  item.history.push({
    from: check.from,
    to: check.to,
    note: note || `Moved to ${check.to}`,
    by: userId,
    at: now,
  });

  await item.save();
  return populateReturn(item);
}
