import { FINAL_STATUSES, STATUS } from '../domain/rules.js';
import { ReturnItem } from '../models/ReturnItem.js';

export async function getAnalyticsSummary() {
  const [facetResult] = await ReturnItem.aggregate([
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              pendingInspections: {
                $sum: {
                  $cond: [{ $eq: ['$status', STATUS.RECEIVED] }, 1, 0],
                },
              },
              pendingProducts: {
                $sum: {
                  $cond: [{ $in: ['$status', FINAL_STATUSES] }, 0, 1],
                },
              },
              repaired: {
                $sum: {
                  $cond: [{ $ifNull: ['$repairedAt', false] }, 1, 0],
                },
              },
              resold: {
                $sum: {
                  $cond: [{ $eq: ['$status', STATUS.SOLD] }, 1, 0],
                },
              },
              recycled: {
                $sum: {
                  $cond: [{ $eq: ['$status', STATUS.RECYCLED] }, 1, 0],
                },
              },
              disposed: {
                $sum: {
                  $cond: [{ $eq: ['$status', STATUS.DISPOSED] }, 1, 0],
                },
              },
              totalEstimatedRecovery: {
                $sum: {
                  $ifNull: ['$decision.netValue', 0],
                },
              },
              decidedOriginalPrice: {
                $sum: {
                  $cond: [
                    { $ifNull: ['$decision.action', false] },
                    '$originalPrice',
                    0,
                  ],
                },
              },
            },
          },
        ],
        byAction: [
          {
            $match: {
              'decision.action': { $exists: true, $ne: null },
            },
          },
          {
            $group: {
              _id: '$decision.action',
              count: { $sum: 1 },
              value: { $sum: '$decision.netValue' },
            },
          },
          {
            $project: {
              _id: 0,
              action: '$_id',
              count: 1,
              value: 1,
            },
          },
          { $sort: { value: -1, action: 1 } },
        ],
        byCategory: [
          {
            $group: {
              _id: '$category',
              count: { $sum: 1 },
              value: {
                $sum: { $ifNull: ['$decision.netValue', 0] },
              },
            },
          },
          {
            $project: {
              _id: 0,
              category: '$_id',
              count: 1,
              value: 1,
            },
          },
          { $sort: { value: -1, category: 1 } },
        ],
        byStatus: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              status: '$_id',
              count: 1,
            },
          },
          { $sort: { status: 1 } },
        ],
      },
    },
  ]);

  const raw = facetResult?.summary?.[0];
  const totalEstimatedRecovery = raw?.totalEstimatedRecovery ?? 0;
  const decidedOriginalPrice = raw?.decidedOriginalPrice ?? 0;
  const recoveryRate =
    decidedOriginalPrice > 0
      ? Math.round((totalEstimatedRecovery / decidedOriginalPrice) * 1000) / 10
      : 0;

  return {
    total: raw?.total ?? 0,
    pendingInspections: raw?.pendingInspections ?? 0,
    pendingProducts: raw?.pendingProducts ?? 0,
    repaired: raw?.repaired ?? 0,
    resold: raw?.resold ?? 0,
    recycled: raw?.recycled ?? 0,
    disposed: raw?.disposed ?? 0,
    totalEstimatedRecovery,
    recoveryRate,
    byAction: facetResult?.byAction ?? [],
    byCategory: facetResult?.byCategory ?? [],
    byStatus: facetResult?.byStatus ?? [],
  };
}
