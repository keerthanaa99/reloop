import { z } from 'zod';
import { isRepairEligible } from '../domain/engine.js';
import {
  ACTIONS,
  CATEGORIES,
  COSMETIC_GRADES,
  FUNCTIONAL_STATUSES,
  RETURN_STATUSES,
} from '../domain/rules.js';

function parseReturnDate(value) {
  const now = new Date();

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return null;
    }

    const endOfToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    if (parsed.getTime() > endOfToday) {
      return 'future';
    }
    return parsed;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  if (parsed.getTime() > now.getTime()) {
    return 'future';
  }
  return parsed;
}

const returnDateSchema = z
  .string()
  .trim()
  .min(1, 'Return date is required')
  .transform((val, ctx) => {
    const result = parseReturnDate(val);
    if (result === null) {
      ctx.addIssue({ code: 'custom', message: 'Return date must be a valid date' });
      return z.NEVER;
    }
    if (result === 'future') {
      ctx.addIssue({ code: 'custom', message: 'Return date cannot be in the future' });
      return z.NEVER;
    }
    return result;
  });

const baseReturnFields = {
  productId: z
    .string()
    .trim()
    .min(1, 'Product ID is required')
    .transform((val) => val.toUpperCase()),
  productName: z.string().trim().min(1, 'Product name is required'),
  category: z.enum(CATEGORIES),
  originalPrice: z
    .number()
    .int('Original price must be a whole number')
    .min(1, 'Original price must be at least 1'),
  returnReason: z.string().trim().min(1, 'Return reason is required'),
  returnDate: returnDateSchema,
};

export const returnIdParamSchema = z
  .object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid return id'),
  })
  .strict();

export const createReturnSchema = z.object(baseReturnFields).strict();

export const updateReturnSchema = z
  .object({
    productId: baseReturnFields.productId.optional(),
    productName: baseReturnFields.productName.optional(),
    category: baseReturnFields.category.optional(),
    originalPrice: baseReturnFields.originalPrice.optional(),
    returnReason: baseReturnFields.returnReason.optional(),
    returnDate: baseReturnFields.returnDate.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listReturnsQuerySchema = z
  .object({
    status: z.enum(RETURN_STATUSES).optional(),
    category: z.enum(CATEGORIES).optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

export const assessmentSchema = z
  .object({
    functionalStatus: z.enum(FUNCTIONAL_STATUSES),
    cosmeticGrade: z.enum(COSMETIC_GRADES),
    safetyHazard: z.boolean(),
    missingParts: z.array(z.string().trim().min(1)).default([]),
    missingPartsCost: z.number().min(0, 'Missing parts cost cannot be negative').optional(),
    repairCost: z.number().min(0, 'Repair cost cannot be negative').optional(),
    notes: z.string().trim().max(1000).optional().default(''),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.missingParts.length > 0 && data.missingPartsCost === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['missingPartsCost'],
        message: 'Missing parts cost is required when missing parts are listed',
      });
    }

    if (isRepairEligible(data) && (data.repairCost === undefined || data.repairCost <= 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['repairCost'],
        message: 'Repair cost must be greater than 0 when repair is an eligible option',
      });
    }
  });

export const decisionSchema = z
  .object({
    action: z.enum(ACTIONS),
    overrideReason: z.string().trim().optional(),
  })
  .strict();

export const transitionSchema = z
  .object({
    to: z.enum(RETURN_STATUSES),
    note: z.string().trim().max(500).optional().default(''),
  })
  .strict();
