import { describe, expect, it } from 'vitest';
import { recommendDisposition } from '../src/domain/engine.js';
import { canAssess, canDecide, canTransition } from '../src/domain/lifecycle.js';
import { ACTION, CATEGORY, COSMETIC_GRADE, FUNCTIONAL_STATUS, STATUS } from '../src/domain/rules.js';

describe('lifecycle — assessment transitions', () => {
  it.each([
    [STATUS.RECEIVED, false],
    [STATUS.INSPECTED, false],
    [STATUS.DECIDED, true],
    [STATUS.IN_REPAIR, true],
  ])('allows assessment from %s -> INSPECTED (clearDecision=%s, addHistory=true)', (from, clearDecision) => {
    const result = canAssess(from);
    expect(result).toEqual({
      allowed: true,
      from,
      to: STATUS.INSPECTED,
      clearDecision,
      addHistory: true,
    });
  });

  it.each([STATUS.REPAIRED, STATUS.SOLD, STATUS.RECYCLED, STATUS.DISPOSED])(
    'rejects assessment from %s',
    (from) => {
      const result = canAssess(from);
      expect(result.allowed).toBe(false);
      expect(result.code).toBe('INVALID_TRANSITION');
    }
  );
});

describe('lifecycle — decision checks', () => {
  const repairRecommendation = recommendDisposition({
    originalPrice: 10000,
    category: CATEGORY.ELECTRONICS,
    functionalStatus: FUNCTIONAL_STATUS.FAULTY,
    cosmeticGrade: COSMETIC_GRADE.B,
    safetyHazard: false,
    repairCost: 1500,
  });

  const hazardRecommendation = recommendDisposition({
    originalPrice: 25000,
    category: CATEGORY.APPLIANCE,
    functionalStatus: FUNCTIONAL_STATUS.WORKING,
    cosmeticGrade: COSMETIC_GRADE.A,
    safetyHazard: true,
  });

  it('accepts recommended action with isOverride=false and ignores overrideReason', () => {
    const result = canDecide({
      currentStatus: STATUS.INSPECTED,
      action: ACTION.REPAIR,
      recommendation: repairRecommendation,
      overrideReason: 'ignored',
    });

    expect(result).toEqual({
      allowed: true,
      from: STATUS.INSPECTED,
      to: STATUS.DECIDED,
      action: ACTION.REPAIR,
      netValue: 5700,
      isOverride: false,
      overrideReason: null,
    });
  });

  it('allows overriding to another eligible action when overrideReason is >= 10 chars', () => {
    const result = canDecide({
      currentStatus: STATUS.INSPECTED,
      action: ACTION.RECYCLE,
      recommendation: repairRecommendation,
      overrideReason: 'Repair parts are not available',
    });

    expect(result).toEqual({
      allowed: true,
      from: STATUS.INSPECTED,
      to: STATUS.DECIDED,
      action: ACTION.RECYCLE,
      netValue: 600,
      isOverride: true,
      overrideReason: 'Repair parts are not available',
    });
  });

  it('rejects override without a 10+ character reason', () => {
    const result = canDecide({
      currentStatus: STATUS.INSPECTED,
      action: ACTION.RECYCLE,
      recommendation: repairRecommendation,
      overrideReason: 'too short',
    });

    expect(result.allowed).toBe(false);
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  it('checks eligibility before override reason (hazard item overridden to RESELL without reason -> INELIGIBLE_ACTION)', () => {
    const result = canDecide({
      currentStatus: STATUS.INSPECTED,
      action: ACTION.RESELL,
      recommendation: hazardRecommendation,
      overrideReason: '',
    });

    expect(result.allowed).toBe(false);
    expect(result.code).toBe('INELIGIBLE_ACTION');
  });

  it('rejects decision when status is not INSPECTED', () => {
    const result = canDecide({
      currentStatus: STATUS.RECEIVED,
      action: ACTION.REPAIR,
      recommendation: repairRecommendation,
    });

    expect(result.allowed).toBe(false);
    expect(result.code).toBe('INVALID_TRANSITION');
  });
});

describe('lifecycle — manual transitions', () => {
  it.each([
    [STATUS.DECIDED, STATUS.IN_REPAIR, ACTION.REPAIR, false],
    [STATUS.DECIDED, STATUS.SOLD, ACTION.RESELL, false],
    [STATUS.DECIDED, STATUS.RECYCLED, ACTION.RECYCLE, false],
    [STATUS.DECIDED, STATUS.DISPOSED, ACTION.DISPOSE, false],
    [STATUS.IN_REPAIR, STATUS.REPAIRED, ACTION.REPAIR, true],
    [STATUS.REPAIRED, STATUS.SOLD, ACTION.REPAIR, false],
  ])('allows %s -> %s (decision=%s, setsRepairedAt=%s)', (currentStatus, to, decisionAction, setsRepairedAt) => {
    const result = canTransition({ currentStatus, to, decisionAction });
    expect(result).toEqual({
      allowed: true,
      from: currentStatus,
      to,
      setsRepairedAt,
    });
  });

  it('rejects RECEIVED -> SOLD (section 11)', () => {
    const result = canTransition({
      currentStatus: STATUS.RECEIVED,
      to: STATUS.SOLD,
    });
    expect(result.allowed).toBe(false);
    expect(result.code).toBe('INVALID_TRANSITION');
  });

  it('rejects any move from SOLD (section 11)', () => {
    for (const target of Object.values(STATUS)) {
      const result = canTransition({
        currentStatus: STATUS.SOLD,
        to: target,
        decisionAction: ACTION.RESELL,
      });
      expect(result.allowed).toBe(false);
      expect(result.code).toBe('INVALID_TRANSITION');
    }
  });

  it('rejects DECIDED as RECYCLE moving to IN_REPAIR (section 11)', () => {
    const result = canTransition({
      currentStatus: STATUS.DECIDED,
      to: STATUS.IN_REPAIR,
      decisionAction: ACTION.RECYCLE,
    });
    expect(result.allowed).toBe(false);
    expect(result.code).toBe('INVALID_TRANSITION');
  });

  it('never allows manual transition to INSPECTED or DECIDED', () => {
    expect(
      canTransition({ currentStatus: STATUS.RECEIVED, to: STATUS.INSPECTED }).allowed
    ).toBe(false);
    expect(
      canTransition({ currentStatus: STATUS.INSPECTED, to: STATUS.DECIDED }).allowed
    ).toBe(false);
    expect(
      canTransition({ currentStatus: STATUS.IN_REPAIR, to: STATUS.INSPECTED, decisionAction: ACTION.REPAIR }).allowed
    ).toBe(false);
    expect(
      canTransition({ currentStatus: STATUS.DECIDED, to: STATUS.INSPECTED, decisionAction: ACTION.REPAIR }).allowed
    ).toBe(false);
  });

  it('rejects skipping REPAIRED (IN_REPAIR -> SOLD) and moves from RECYCLED/DISPOSED', () => {
    expect(
      canTransition({ currentStatus: STATUS.IN_REPAIR, to: STATUS.SOLD, decisionAction: ACTION.REPAIR }).allowed
    ).toBe(false);
    expect(
      canTransition({ currentStatus: STATUS.RECYCLED, to: STATUS.SOLD, decisionAction: ACTION.RECYCLE }).allowed
    ).toBe(false);
    expect(
      canTransition({ currentStatus: STATUS.DISPOSED, to: STATUS.SOLD, decisionAction: ACTION.DISPOSE }).allowed
    ).toBe(false);
  });
});
