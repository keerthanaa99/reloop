import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STATUS_META } from '../../utils/constants.js';

const PENDING_STATUS_ORDER = [
  'RECEIVED',
  'INSPECTED',
  'DECIDED',
  'IN_REPAIR',
  'REPAIRED',
];

export default function PendingStatusBar({
  byStatus = [],
  title = 'Pending Returns by Status',
  subtitle = 'Open items currently in triage or repair',
}) {
  const countsMap = Object.fromEntries(
    byStatus.map((row) => [row.status, row.count])
  );

  const chartData = PENDING_STATUS_ORDER.map((status) => ({
    label: STATUS_META[status]?.label || status,
    count: countsMap[status] || 0,
  }));

  const hasPending = chartData.some((item) => item.count > 0);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {!hasPending ? (
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
          No pending returns in any stage.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip formatter={(val) => [`${val} items`, 'Count']} />
              <Bar dataKey="count" fill="#0284c7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
