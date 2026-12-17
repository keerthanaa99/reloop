import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

const SLICE_COLORS = ['#059669', '#65a30d', '#e11d48'];

export default function DispositionPie({
  resold = 0,
  recycled = 0,
  disposed = 0,
  title = 'Disposition Split',
  subtitle = 'Completed final outcomes',
}) {
  const data = [
    { name: 'Sold', value: resold },
    { name: 'Recycled', value: recycled },
    { name: 'Disposed', value: disposed },
  ].filter((d) => d.value > 0);

  const totalFinal = resold + recycled + disposed;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      {totalFinal === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
          No finalized dispositions yet.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={84}
                paddingAngle={2}
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(val) => [`${val} items`, 'Count']}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
