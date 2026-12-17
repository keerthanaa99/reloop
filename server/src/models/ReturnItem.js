import mongoose from 'mongoose';
import {
  ACTIONS,
  CATEGORIES,
  COSMETIC_GRADES,
  FUNCTIONAL_STATUSES,
  RETURN_STATUSES,
  STATUS,
} from '../domain/rules.js';

const assessmentSchema = new mongoose.Schema(
  {
    functionalStatus: {
      type: String,
      enum: FUNCTIONAL_STATUSES,
      required: true,
    },
    cosmeticGrade: {
      type: String,
      enum: COSMETIC_GRADES,
      required: true,
    },
    safetyHazard: {
      type: Boolean,
      required: true,
    },
    missingParts: {
      type: [String],
      default: [],
    },
    missingPartsCost: {
      type: Number,
      min: 0,
      default: 0,
    },
    repairCost: {
      type: Number,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    assessedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assessedAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const recommendationOptionSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ACTIONS,
      required: true,
    },
    eligible: {
      type: Boolean,
      required: true,
    },
    revenue: {
      type: Number,
      default: null,
    },
    cost: {
      type: Number,
      default: null,
    },
    netValue: {
      type: Number,
      default: null,
    },
    reason: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ACTIONS,
      required: true,
    },
    options: {
      type: [recommendationOptionSchema],
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    rulesVersion: {
      type: String,
      required: true,
    },
    generatedAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const decisionSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ACTIONS,
      required: true,
    },
    netValue: {
      type: Number,
      required: true,
    },
    isOverride: {
      type: Boolean,
      required: true,
    },
    overrideReason: {
      type: String,
      default: null,
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    decidedAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const historyEntrySchema = new mongoose.Schema(
  {
    from: {
      type: String,
      enum: [...RETURN_STATUSES, null],
      default: null,
    },
    to: {
      type: String,
      enum: RETURN_STATUSES,
      required: true,
    },
    note: {
      type: String,
      default: '',
    },
    by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    at: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const returnItemSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
    },
    originalPrice: {
      type: Number,
      required: true,
      min: 1,
    },
    returnReason: {
      type: String,
      required: true,
      trim: true,
    },
    returnDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: RETURN_STATUSES,
      default: STATUS.RECEIVED,
      required: true,
    },
    assessment: {
      type: assessmentSchema,
      default: undefined,
    },
    recommendation: {
      type: recommendationSchema,
      default: undefined,
    },
    decision: {
      type: decisionSchema,
      default: undefined,
    },
    repairedAt: {
      type: Date,
      default: undefined,
    },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  }
);

returnItemSchema.index({ status: 1 });
returnItemSchema.index({ createdAt: -1 });

export const ReturnItem = mongoose.model('ReturnItem', returnItemSchema);
