import { Link } from 'react-router-dom';
import { CATEGORY_LABELS } from '../../utils/constants.js';
import { formatDate, formatINR } from '../../utils/format.js';
import StatusBadge from './StatusBadge.jsx';

export default function ReturnsTable({ items }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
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
                    className="hover:underline"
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
                      className="text-xs font-semibold text-slate-700 hover:text-slate-900 hover:underline"
                    >
                      View
                    </Link>
                    {item.status === 'RECEIVED' && (
                      <Link
                        to={`/returns/${item._id}/edit`}
                        className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 hover:underline"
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
  );
}
