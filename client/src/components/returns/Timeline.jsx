import { formatDateTime } from '../../utils/format.js';
import StatusBadge from './StatusBadge.jsx';

export default function Timeline({ history = [] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <h2 className="border-b border-slate-100 pb-4 text-lg font-semibold text-slate-900">
        Activity Timeline
      </h2>

      {history.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">No history recorded yet.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {history.map((entry, idx) => (
            <li
              key={`${entry.at}-${entry.to}-${idx}`}
              className="flex flex-col gap-2 border-l-2 border-slate-200 pl-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {entry.from ? (
                    <>
                      <StatusBadge status={entry.from} />
                      <span className="text-xs text-slate-400">→</span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-medium text-slate-500">
                        Registered
                      </span>
                      <span className="text-xs text-slate-400">→</span>
                    </>
                  )}
                  <StatusBadge status={entry.to} />
                </div>

                {entry.note && (
                  <p className="mt-1.5 text-sm text-slate-700">{entry.note}</p>
                )}

                <p className="mt-1 text-xs text-slate-500">
                  By{' '}
                  <span className="font-medium text-slate-700">
                    {entry.by?.name || entry.by?.email || 'Desk User'}
                  </span>
                </p>
              </div>

              <time className="shrink-0 text-xs text-slate-500">
                {formatDateTime(entry.at)}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
