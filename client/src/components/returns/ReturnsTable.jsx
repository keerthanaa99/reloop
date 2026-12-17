import { Link } from 'react-router-dom';
import { CATEGORY_LABELS } from '../../utils/constants.js';
import { formatDate, formatINR } from '../../utils/format.js';
import StatusBadge from './StatusBadge.jsx';

export default function ReturnsTable({ items }) {
  return (
    <div className="space-y-3">
      {/* Mobile card list for 375px screens */}
      <div className="space-y-3 md:hidden">
        {items.map((item) => (
          <article
            key={item._id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  to={`/returns/${item._id}`}
                  className="font-mono text-xs font-semibold text-slate-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  {item.productId}
                </Link>
                <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                  {item.productName}
                </h3>
              </div>
              <StatusBadge status={item.status} />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-800">
                  {CATEGORY_LABELS[item.category] || item.category}
                </dd>
              </div>
              <div className="text-right">
                <dt className="text-slate-500">Original Price</dt>
                <dd className="font-semibold text-slate-900">
                  {formatINR(item.originalPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Return Date</dt>
                <dd className="text-slate-700">{formatDate(item.returnDate)}</dd>
              </div>
              <div className="flex items-end justify-end gap-3">
                <Link
                  to={`/returns/${item._id}`}
                  className="font-semibold text-slate-700 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  View
                </Link>
                {item.status === 'RECEIVED' && (
                  <Link
                    to={`/returns/${item._id}/edit`}
                    className="font-semibold text-indigo-700 hover:text-indigo-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                  >
                    Edit
                  </Link>
                )}
              </div>
            </dl>
          </article>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">Product ID</th>
                <th scope="col" className="px-4 py-3">Product</th>
                <th scope="col" className="px-4 py-3">Category</th>
                <th scope="col" className="px-4 py-3 text-right">Original Price</th>
                <th scope="col" className="px-4 py-3">Return Date</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {items.map((item) => (
                <tr key={item._id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                    <Link
                      to={`/returns/${item._id}`}
                      className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                      {item.productId}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {item.productName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {CATEGORY_LABELS[item.category] || item.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-900">
                    {formatINR(item.originalPrice)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDate(item.returnDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-3">
                      <Link
                        to={`/returns/${item._id}`}
                        className="text-xs font-semibold text-slate-700 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                      >
                        View
                      </Link>
                      {item.status === 'RECEIVED' && (
                        <Link
                          to={`/returns/${item._id}/edit`}
                          className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                        >
                          Edit
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
