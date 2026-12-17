import { ACTION_LABELS } from '../../utils/constants.js';
import { formatDateTime, formatINR } from '../../utils/format.js';

export default function RecommendationPanel({ recommendation }) {
  if (!recommendation) {
    return null;
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold text-slate-900">
              Recommendation
            </h2>
            <span className="inline-flex rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
              {ACTION_LABELS[recommendation.action] || recommendation.action}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">{recommendation.summary}</p>
        </div>

        <div className="text-xs text-slate-500 sm:text-right">
          <p>Rules v{recommendation.rulesVersion}</p>
          <p>{formatDateTime(recommendation.generatedAt)}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {recommendation.options.map((opt) => {
          const isRecommended = opt.action === recommendation.action;

          return (
            <div
              key={opt.action}
              className={`rounded-lg border p-4 ${
                isRecommended
                  ? 'border-emerald-400 bg-emerald-50/50 ring-1 ring-emerald-400'
                  : opt.eligible
                    ? 'border-slate-200 bg-white'
                    : 'border-slate-200 bg-slate-50 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {ACTION_LABELS[opt.action] || opt.action}
                  </span>
                  {isRecommended && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                      Recommended
                    </span>
                  )}
                </div>

                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    opt.eligible
                      ? 'bg-sky-100 text-sky-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {opt.eligible ? 'Eligible' : 'Ineligible'}
                </span>
              </div>

              <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dt className="text-slate-500">Revenue</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {opt.eligible ? formatINR(opt.revenue) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Cost</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {opt.eligible ? formatINR(opt.cost) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Net Value</dt>
                  <dd
                    className={`mt-0.5 font-semibold ${
                      !opt.eligible
                        ? 'text-slate-500'
                        : opt.netValue >= 0
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                    }`}
                  >
                    {opt.eligible ? formatINR(opt.netValue) : 'N/A'}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-xs text-slate-600">{opt.reason}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
