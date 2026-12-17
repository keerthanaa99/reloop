import {
  ACTIONS,
  ASSESSABLE_STATUSES,
  DECIDABLE_STATUSES,
  DECISION_TO_STATUS,
  FINAL_STATUSES,
  LIFECYCLE_ERROR_CODE,
  MANUAL_TRANSITIONS,
  MIN_OVERRIDE_REASON_LENGTH,
  RETURN_STATUSES,
  STATUS,
  STATUSES_CLEARING_DECISION_ON_ASSESS,
} from './rules.js';

function rejected(code, message) {
  return {
    allowed: false,
    code,
    message,
  };
}

export function canAssess(currentStatus) {
  if (!ASSESSABLE_STATUSES.includes(currentStatus)) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INVALID_TRANSITION,
      `Cannot assess item in status ${currentStatus}`
    );
  }

  return {
    allowed: true,
    from: currentStatus,
    to: STATUS.INSPECTED,
    clearDecision: STATUSES_CLEARING_DECISION_ON_ASSESS.includes(currentStatus),
    addHistory: true,
  };
}

export function canDecide({ currentStatus, action, recommendation, overrideReason }) {
  if (!DECIDABLE_STATUSES.includes(currentStatus)) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INVALID_TRANSITION,
      `Cannot decide item in status ${currentStatus}`
    );
  }

  if (!ACTIONS.includes(action)) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INELIGIBLE_ACTION,
      `Unsupported decision action: ${action}`
    );
  }

  const chosenOption = recommendation?.options?.find((opt) => opt.action === action);
  if (!chosenOption || !chosenOption.eligible) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INELIGIBLE_ACTION,
      chosenOption?.reason || `Action ${action} is not eligible`
    );
  }

  const isOverride = action !== recommendation?.action;
  if (isOverride) {
    const trimmedReason = typeof overrideReason === 'string' ? overrideReason.trim() : '';
    if (trimmedReason.length < MIN_OVERRIDE_REASON_LENGTH) {
      return rejected(
        LIFECYCLE_ERROR_CODE.VALIDATION_ERROR,
        `Override reason must be at least ${MIN_OVERRIDE_REASON_LENGTH} characters`
      );
    }

    return {
      allowed: true,
      from: currentStatus,
      to: STATUS.DECIDED,
      action,
      netValue: chosenOption.netValue,
      isOverride: true,
      overrideReason: trimmedReason,
    };
  }

  return {
    allowed: true,
    from: currentStatus,
    to: STATUS.DECIDED,
    action,
    netValue: chosenOption.netValue,
    isOverride: false,
    overrideReason: null,
  };
}

export function canTransition({ currentStatus, to, decisionAction }) {
  if (!RETURN_STATUSES.includes(currentStatus) || !RETURN_STATUSES.includes(to)) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INVALID_TRANSITION,
      `Invalid transition from ${currentStatus} to ${to}`
    );
  }

  if (FINAL_STATUSES.includes(currentStatus)) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INVALID_TRANSITION,
      `Cannot transition from final status ${currentStatus}`
    );
  }

  if (to === STATUS.INSPECTED || to === STATUS.DECIDED) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INVALID_TRANSITION,
      `Cannot manually transition to ${to}`
    );
  }

  const allowedTargets = MANUAL_TRANSITIONS[currentStatus] || [];
  if (!allowedTargets.includes(to)) {
    return rejected(
      LIFECYCLE_ERROR_CODE.INVALID_TRANSITION,
      `Cannot move from ${currentStatus} to ${to}`
    );
  }

  if (currentStatus === STATUS.DECIDED) {
    const expectedTarget = DECISION_TO_STATUS[decisionAction];
    if (!expectedTarget || to !== expectedTarget) {
      return rejected(
        LIFECYCLE_ERROR_CODE.INVALID_TRANSITION,
        `Cannot move from DECIDED to ${to} when decision is ${decisionAction || 'none'}`
      );
    }
  }

  return {
    allowed: true,
    from: currentStatus,
    to,
    setsRepairedAt: currentStatus === STATUS.IN_REPAIR && to === STATUS.REPAIRED,
  };
}
