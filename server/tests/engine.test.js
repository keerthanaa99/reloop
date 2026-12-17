import { describe, expect, it } from 'vitest';
import { recommendDisposition } from '../src/domain/engine.js';
import { ACTION, CATEGORY, COSMETIC_GRADE, FUNCTIONAL_STATUS, RULES_VERSION } from '../src/domain/rules.js';

function optionFor(result, action) {
  return result.options.find((opt) => opt.action === action);
}

describe('recommendation engine — section 7 cases', () => {
  it('Case 1: Electronics 10000, faulty, B, repair 1500 -> REPAIR (5700)', () => {
    const result = recommendDisposition({
      originalPrice: 10000,
      category: CATEGORY.ELECTRONICS,
      functionalStatus: FUNCTIONAL_STATUS.FAULTY,
      cosmeticGrade: COSMETIC_GRADE.B,
      safetyHazard: false,
      repairCost: 1500,
    });

    expect(result.action).toBe(ACTION.REPAIR);
    expect(result.rulesVersion).toBe(RULES_VERSION);
    expect(result.summary).toBeTypeOf('string');
    expect(result.options.map((o) => o.action)).toEqual([
      ACTION.RESELL,
      ACTION.REPAIR,
      ACTION.RECYCLE,
      ACTION.DISPOSE,
    ]);

    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.RESELL).reason).toBeTruthy();

    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: true,
      revenue: 7500,
      cost: 1800,
      netValue: 5700,
    });
    expect(optionFor(result, ACTION.RECYCLE)).toMatchObject({
      eligible: true,
      revenue: 800,
      cost: 200,
      netValue: 600,
    });
    expect(optionFor(result, ACTION.DISPOSE)).toMatchObject({
      eligible: true,
      revenue: 0,
      cost: 100,
      netValue: -100,
    });
  });

  it('Case 2: Electronics 10000, working, B -> RESELL (6800)', () => {
    const result = recommendDisposition({
      originalPrice: 10000,
      category: CATEGORY.ELECTRONICS,
      functionalStatus: FUNCTIONAL_STATUS.WORKING,
      cosmeticGrade: COSMETIC_GRADE.B,
      safetyHazard: false,
    });

    expect(result.action).toBe(ACTION.RESELL);
    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: true,
      revenue: 7000,
      cost: 200,
      netValue: 6800,
    });
    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.RECYCLE)).toMatchObject({
      eligible: true,
      netValue: 600,
    });
    expect(optionFor(result, ACTION.DISPOSE)).toMatchObject({
      eligible: true,
      netValue: -100,
    });
  });

  it('Case 3: Appliance 25000, safety hazard -> RECYCLE (2300)', () => {
    const result = recommendDisposition({
      originalPrice: 25000,
      category: CATEGORY.APPLIANCE,
      functionalStatus: FUNCTIONAL_STATUS.FAULTY,
      cosmeticGrade: COSMETIC_GRADE.B,
      safetyHazard: true,
      repairCost: 1000,
    });

    expect(result.action).toBe(ACTION.RECYCLE);
    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.RECYCLE)).toMatchObject({
      eligible: true,
      revenue: 2500,
      cost: 200,
      netValue: 2300,
    });
    expect(optionFor(result, ACTION.DISPOSE)).toMatchObject({
      eligible: true,
      netValue: -100,
    });
  });

  it('Case 4: Electronics 2000, faulty, repair 1800 -> RECYCLE (-40)', () => {
    const result = recommendDisposition({
      originalPrice: 2000,
      category: CATEGORY.ELECTRONICS,
      functionalStatus: FUNCTIONAL_STATUS.FAULTY,
      cosmeticGrade: COSMETIC_GRADE.C,
      safetyHazard: false,
      repairCost: 1800,
    });

    expect(result.action).toBe(ACTION.RECYCLE);
    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: true,
      revenue: 1500,
      cost: 2100,
      netValue: -600,
    });
    expect(optionFor(result, ACTION.RECYCLE)).toMatchObject({
      eligible: true,
      revenue: 160,
      cost: 200,
      netValue: -40,
    });
    expect(optionFor(result, ACTION.DISPOSE)).toMatchObject({
      eligible: true,
      netValue: -100,
    });
  });

  it('Case 5: Apparel 800, not repairable -> DISPOSE (-100)', () => {
    const result = recommendDisposition({
      originalPrice: 800,
      category: CATEGORY.APPAREL,
      functionalStatus: FUNCTIONAL_STATUS.NOT_REPAIRABLE,
      cosmeticGrade: COSMETIC_GRADE.D,
      safetyHazard: false,
    });

    expect(result.action).toBe(ACTION.DISPOSE);
    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.RECYCLE)).toMatchObject({
      eligible: true,
      revenue: 16,
      cost: 200,
      netValue: -184,
    });
    expect(optionFor(result, ACTION.DISPOSE)).toMatchObject({
      eligible: true,
      revenue: 0,
      cost: 100,
      netValue: -100,
    });
  });

  it('Case 6: Furniture 12000, working, D, repair 1000 -> REPAIR (7700)', () => {
    const result = recommendDisposition({
      originalPrice: 12000,
      category: CATEGORY.FURNITURE,
      functionalStatus: FUNCTIONAL_STATUS.WORKING,
      cosmeticGrade: COSMETIC_GRADE.D,
      safetyHazard: false,
      repairCost: 1000,
    });

    expect(result.action).toBe(ACTION.REPAIR);
    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: true,
      revenue: 3600,
      cost: 200,
      netValue: 3400,
    });
    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: true,
      revenue: 9000,
      cost: 1300,
      netValue: 7700,
    });
    expect(optionFor(result, ACTION.RECYCLE)).toMatchObject({
      eligible: true,
      revenue: 600,
      cost: 200,
      netValue: 400,
    });
    expect(optionFor(result, ACTION.DISPOSE)).toMatchObject({
      eligible: true,
      netValue: -100,
    });
  });
});

describe('recommendation engine — section 11 & tie cases', () => {
  it('Hazard on a working item makes both RESELL and REPAIR ineligible', () => {
    const result = recommendDisposition({
      originalPrice: 10000,
      category: CATEGORY.ELECTRONICS,
      functionalStatus: FUNCTIONAL_STATUS.WORKING,
      cosmeticGrade: COSMETIC_GRADE.A,
      safetyHazard: true,
    });

    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(result.action).toBe(ACTION.RECYCLE);
  });

  it('Missing part on a working item makes RESELL ineligible and REPAIR eligible', () => {
    const result = recommendDisposition({
      originalPrice: 15000,
      category: CATEGORY.ELECTRONICS,
      functionalStatus: FUNCTIONAL_STATUS.WORKING,
      cosmeticGrade: COSMETIC_GRADE.A,
      safetyHazard: false,
      missingParts: ['stand'],
      missingPartsCost: 700,
      repairCost: 500,
    });

    expect(optionFor(result, ACTION.RESELL)).toMatchObject({
      eligible: false,
      netValue: null,
    });
    expect(optionFor(result, ACTION.REPAIR)).toMatchObject({
      eligible: true,
      revenue: 11250,
      cost: 1500,
      netValue: 9750,
    });
    expect(result.action).toBe(ACTION.REPAIR);
  });

  it('Equal net values break ties using fixed order RESELL > REPAIR > RECYCLE > DISPOSE', () => {
    const result = recommendDisposition({
      originalPrice: 10000,
      category: CATEGORY.ELECTRONICS,
      functionalStatus: FUNCTIONAL_STATUS.WORKING,
      cosmeticGrade: COSMETIC_GRADE.C,
      safetyHazard: false,
      repairCost: 2400,
    });

    expect(optionFor(result, ACTION.RESELL).netValue).toBe(4800);
    expect(optionFor(result, ACTION.REPAIR).netValue).toBe(4800);
    expect(result.action).toBe(ACTION.RESELL);
  });
});
