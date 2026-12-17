export const RULES_VERSION = '1.0.0';

export const CATEGORY = Object.freeze({
  ELECTRONICS: 'ELECTRONICS',
  APPLIANCE: 'APPLIANCE',
  FURNITURE: 'FURNITURE',
  APPAREL: 'APPAREL',
  OTHER: 'OTHER',
});

export const CATEGORIES = Object.freeze(Object.values(CATEGORY));

export const STATUS = Object.freeze({
  RECEIVED: 'RECEIVED',
  INSPECTED: 'INSPECTED',
  DECIDED: 'DECIDED',
  IN_REPAIR: 'IN_REPAIR',
  REPAIRED: 'REPAIRED',
  SOLD: 'SOLD',
  RECYCLED: 'RECYCLED',
  DISPOSED: 'DISPOSED',
});

export const RETURN_STATUSES = Object.freeze(Object.values(STATUS));

export const FINAL_STATUSES = Object.freeze([
  STATUS.SOLD,
  STATUS.RECYCLED,
  STATUS.DISPOSED,
]);

export const FUNCTIONAL_STATUS = Object.freeze({
  WORKING: 'WORKING',
  FAULTY: 'FAULTY',
  NOT_REPAIRABLE: 'NOT_REPAIRABLE',
});

export const FUNCTIONAL_STATUSES = Object.freeze(Object.values(FUNCTIONAL_STATUS));

export const COSMETIC_GRADE = Object.freeze({
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'D',
});

export const COSMETIC_GRADES = Object.freeze(Object.values(COSMETIC_GRADE));

export const ACTION = Object.freeze({
  RESELL: 'RESELL',
  REPAIR: 'REPAIR',
  RECYCLE: 'RECYCLE',
  DISPOSE: 'DISPOSE',
});

// Fixed order also determines tie-breaking precedence.
export const ACTIONS = Object.freeze([
  ACTION.RESELL,
  ACTION.REPAIR,
  ACTION.RECYCLE,
  ACTION.DISPOSE,
]);

export const RESALE_GRADE_SHARE = Object.freeze({
  [COSMETIC_GRADE.A]: 0.85,
  [COSMETIC_GRADE.B]: 0.70,
  [COSMETIC_GRADE.C]: 0.50,
  [COSMETIC_GRADE.D]: 0.30,
});

export const REPAIR_RESALE_SHARE = 0.75;

export const REPAIR_ELIGIBLE_GRADES = Object.freeze([
  COSMETIC_GRADE.C,
  COSMETIC_GRADE.D,
]);

export const SCRAP_SHARE_BY_CATEGORY = Object.freeze({
  [CATEGORY.ELECTRONICS]: 0.08,
  [CATEGORY.APPLIANCE]: 0.10,
  [CATEGORY.FURNITURE]: 0.05,
  [CATEGORY.APPAREL]: 0.02,
  [CATEGORY.OTHER]: 0.03,
});

export const HANDLING_COST = Object.freeze({
  [ACTION.RESELL]: 200,
  [ACTION.REPAIR]: 300,
  [ACTION.RECYCLE]: 200,
  [ACTION.DISPOSE]: 100,
});

export const MIN_OVERRIDE_REASON_LENGTH = 10;

export const ASSESSABLE_STATUSES = Object.freeze([
  STATUS.RECEIVED,
  STATUS.INSPECTED,
  STATUS.DECIDED,
  STATUS.IN_REPAIR,
]);

export const STATUSES_CLEARING_DECISION_ON_ASSESS = Object.freeze([
  STATUS.DECIDED,
  STATUS.IN_REPAIR,
]);

export const DECIDABLE_STATUSES = Object.freeze([STATUS.INSPECTED]);

export const DECISION_TO_STATUS = Object.freeze({
  [ACTION.RESELL]: STATUS.SOLD,
  [ACTION.REPAIR]: STATUS.IN_REPAIR,
  [ACTION.RECYCLE]: STATUS.RECYCLED,
  [ACTION.DISPOSE]: STATUS.DISPOSED,
});

export const MANUAL_TRANSITIONS = Object.freeze({
  [STATUS.DECIDED]: Object.freeze([
    STATUS.IN_REPAIR,
    STATUS.SOLD,
    STATUS.RECYCLED,
    STATUS.DISPOSED,
  ]),
  [STATUS.IN_REPAIR]: Object.freeze([STATUS.REPAIRED]),
  [STATUS.REPAIRED]: Object.freeze([STATUS.SOLD]),
});

export const LIFECYCLE_ERROR_CODE = Object.freeze({
  INVALID_TRANSITION: 'INVALID_TRANSITION',
  INELIGIBLE_ACTION: 'INELIGIBLE_ACTION',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
});
