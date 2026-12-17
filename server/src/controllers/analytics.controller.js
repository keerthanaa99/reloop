import * as analyticsService from '../services/analytics.service.js';

export async function getSummary(_req, res) {
  const summary = await analyticsService.getAnalyticsSummary();
  res.status(200).json({ data: summary });
}
