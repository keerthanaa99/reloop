import {
  ACTION,
  ACTIONS,
  CATEGORIES,
  COSMETIC_GRADES,
  FUNCTIONAL_STATUS,
  FUNCTIONAL_STATUSES,
  HANDLING_COST,
  REPAIR_ELIGIBLE_GRADES,
  REPAIR_RESALE_SHARE,
  RESALE_GRADE_SHARE,
  RULES_VERSION,
  SCRAP_SHARE_BY_CATEGORY,
} from './rules.js';

function assertValidInput({
  originalPrice,
  category,
  functionalStatus,
  cosmeticGrade,
  repairCost,
  missingPartsCost,
}) {
  if (typeof originalPrice !== 'number' || !Number.isFinite(originalPrice) || originalPrice <= 0) {
    throw new Error('originalPrice must be a positive number');
  }
  if (!CATEGORIES.includes(category)) {
    throw new Error(`Unsupported category: ${category}`);
  }
  if (!FUNCTIONAL_STATUSES.includes(functionalStatus)) {
    throw new Error(`Unsupported functionalStatus: ${functionalStatus}`);
  }
  if (!COSMETIC_GRADES.includes(cosmeticGrade)) {
    throw new Error(`Unsupported cosmeticGrade: ${cosmeticGrade}`);
  }
  if (typeof repairCost !== 'number' || !Number.isFinite(repairCost) || repairCost < 0) {
    throw new Error('repairCost must be a non-negative number');
  }
  if (typeof missingPartsCost !== 'number' || !Number.isFinite(missingPartsCost) || missingPartsCost < 0) {
    throw new Error('missingPartsCost must be a non-negative number');
  }
}

function ineligibleOption(action, reason) {
  return {
    action,
    eligible: false,
    revenue: null,
    cost: null,
    netValue: null,
    reason,
  };
}

function eligibleOption(action, rawRevenue, cost, reason) {
  const revenue = Math.round(rawRevenue);
  return {
    action,
    eligible: true,
    revenue,
    cost,
    netValue: revenue - cost,
    reason,
  };
}

function evaluateResell({ originalPrice, functionalStatus, cosmeticGrade, safetyHazard, hasMissingParts }) {
  if (safetyHazard) {
    return ineligibleOption(ACTION.RESELL, 'Item has a safety hazard');
  }
  if (functionalStatus !== FUNCTIONAL_STATUS.WORKING) {
    const reason =
      functionalStatus === FUNCTIONAL_STATUS.FAULTY
        ? 'Item is faulty'
        : 'Item is not repairable';
    return ineligibleOption(ACTION.RESELL, reason);
  }
  if (hasMissingParts) {
    return ineligibleOption(ACTION.RESELL, 'Item has missing parts');
  }

  const share = RESALE_GRADE_SHARE[cosmeticGrade];
  const cost = HANDLING_COST[ACTION.RESELL];
  return eligibleOption(
    ACTION.RESELL,
    originalPrice * share,
    cost,
    `Working item, grade ${cosmeticGrade}, no safety hazard or missing parts`
  );
}

function evaluateRepair({
  originalPrice,
  functionalStatus,
  cosmeticGrade,
  safetyHazard,
  hasMissingParts,
  missingPartsCost,
  repairCost,
}) {
  if (safetyHazard) {
    return ineligibleOption(ACTION.REPAIR, 'Item has a safety hazard');
  }
  if (functionalStatus === FUNCTIONAL_STATUS.NOT_REPAIRABLE) {
    return ineligibleOption(ACTION.REPAIR, 'Item is not repairable');
  }

  const needsRepair =
    functionalStatus === FUNCTIONAL_STATUS.FAULTY ||
    hasMissingParts ||
    REPAIR_ELIGIBLE_GRADES.includes(cosmeticGrade);

  if (!needsRepair) {
    return ineligibleOption(
      ACTION.REPAIR,
      'Item is working with no missing parts and acceptable cosmetic grade'
    );
  }

  const cost = repairCost + missingPartsCost + HANDLING_COST[ACTION.REPAIR];
  return eligibleOption(
    ACTION.REPAIR,
    originalPrice * REPAIR_RESALE_SHARE,
    cost,
    'Repairable item eligible for repair and resale'
  );
}

function evaluateRecycle({ originalPrice, category }) {
  const share = SCRAP_SHARE_BY_CATEGORY[category];
  const cost = HANDLING_COST[ACTION.RECYCLE];
  return eligibleOption(
    ACTION.RECYCLE,
    originalPrice * share,
    cost,
    `Scrap recovery for category ${category}`
  );
}

function evaluateDispose() {
  const cost = HANDLING_COST[ACTION.DISPOSE];
  return eligibleOption(
    ACTION.DISPOSE,
    0,
    cost,
    'Standard disposal option'
  );
}

const EVALUATORS = Object.freeze({
  [ACTION.RESELL]: evaluateResell,
  [ACTION.REPAIR]: evaluateRepair,
  [ACTION.RECYCLE]: evaluateRecycle,
  [ACTION.DISPOSE]: evaluateDispose,
});

export function recommendDisposition(input) {
  const normalized = {
    originalPrice: input?.originalPrice,
    category: input?.category,
    functionalStatus: input?.functionalStatus,
    cosmeticGrade: input?.cosmeticGrade,
    safetyHazard: Boolean(input?.safetyHazard),
    hasMissingParts: Array.isArray(input?.missingParts) && input.missingParts.length > 0,
    missingPartsCost: input?.missingPartsCost ?? 0,
    repairCost: input?.repairCost ?? 0,
  };

  assertValidInput(normalized);

  const options = ACTIONS.map((action) => EVALUATORS[action](normalized));

  let best = null;
  for (const option of options) {
    if (!option.eligible) {
      continue;
    }
    if (!best || option.netValue > best.netValue) {
      best = option;
    }
  }

  return {
    action: best.action,
    options,
    summary: `Recommended ${best.action} with estimated net value ${best.netValue}`,
    rulesVersion: RULES_VERSION,
  };
}
