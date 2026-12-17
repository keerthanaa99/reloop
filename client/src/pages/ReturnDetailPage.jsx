import { Link, useParams } from 'react-router-dom';
import { getReturn } from '../api/returns.js';
import StatusBadge from '../components/returns/StatusBadge.jsx';
import Button from '../components/ui/Button.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { CATEGORY_LABELS } from '../utils/constants.js';
import { formatDate, formatINR } from '../utils/format.js';

export default function ReturnDetailPage() {
  const { id } = useParams();
  const { data: item, loading, error, refetch } = useFetch(
    (signal) => getReturn(id, signal),
    [id]
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link
          to="/returns"
          className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
        >
          ← Back to Returns
        </Link>
      </div>

      {loading && <Spinner label="Loading return details..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load return"
          message={error.message}
          onRetry={refetch}
        />
      )}

      {!loading && !error && item && (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-slate-600">
                    {item.productId}
                  </span>
                  <StatusBadge status={item.status} />
                </div>
                <h1 className="mt-1 text-2xl font-semibold text-slate-900">
                  {item.productName}
                </h1>
              </div>

              {item.status === 'RECEIVED' && (
                <Link to={`/returns/${item._id}/edit`}>
                  <Button variant="secondary" size="sm">
                    Edit Registration
                  </Button>
                </Link>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Category
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {CATEGORY_LABELS[item.category] || item.category}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Original Price
                </dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">
                  {formatINR(item.originalPrice)}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Return Date
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {formatDate(item.returnDate)}
                </dd>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Return Reason
                </dt>
                <dd className="mt-1 text-sm text-slate-800">{item.returnReason}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            <h2 className="text-base font-semibold text-slate-900">
              Triage & Lifecycle Workspace
            </h2>
            <p className="mt-1">
              Inspection assessment, recommendation breakdown, decision override, lifecycle transitions, and timeline history will be available here in Phase 6.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
