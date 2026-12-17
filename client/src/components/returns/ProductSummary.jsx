import { Link } from 'react-router-dom';
import { CATEGORY_LABELS } from '../../utils/constants.js';
import { formatDate, formatDateTime, formatINR } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import StatusBadge from './StatusBadge.jsx';

export default function ProductSummary({ item }) {
  return (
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

      <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

        {item.repairedAt && (
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Repaired At
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {formatDateTime(item.repairedAt)}
            </dd>
          </div>
        )}

        <div className="sm:col-span-2 lg:col-span-4">
          <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Return Reason
          </dt>
          <dd className="mt-1 text-sm text-slate-800">{item.returnReason}</dd>
        </div>
      </dl>
    </section>
  );
}
