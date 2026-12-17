import { Link } from 'react-router-dom';
import { getAnalyticsSummary } from '../api/analytics.js';
import { listReturns } from '../api/returns.js';
import DispositionPie from '../components/charts/DispositionPie.jsx';
import RecoveryBar from '../components/charts/RecoveryBar.jsx';
import StatCard from '../components/charts/StatCard.jsx';
import ReturnsTable from '../components/returns/ReturnsTable.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { ACTION_LABELS } from '../utils/constants.js';
import { formatINR } from '../utils/format.js';

export default function DashboardPage() {
  const {
    data: summary,
    loading: summaryLoading,
    error: summaryError,
    refetch: refetchSummary,
  } = useFetch((signal) => getAnalyticsSummary(signal), []);

  const {
    data: recentItems,
    loading: listLoading,
    error: listError,
    refetch: refetchList,
  } = useFetch((signal) => listReturns({ page: 1, limit: 5 }, signal), []);

  const loading = summaryLoading || listLoading;
  const error = summaryError || listError;

  function handleRetry() {
    refetchSummary();
    refetchList();
  }

  const recoveryByAction = (summary?.byAction || []).map((row) => ({
    label: ACTION_LABELS[row.action] || row.action,
    value: row.value,
    count: row.count,
  }));

  const recoveryTone =
    (summary?.totalEstimatedRecovery ?? 0) > 0
      ? 'positive'
      : (summary?.totalEstimatedRecovery ?? 0) < 0
        ? 'negative'
        : 'default';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live returns triage overview, recovery value, and recent activity.
          </p>
        </div>

        <Link to="/returns/new">
          <Button>Register Return</Button>
        </Link>
      </div>

      {loading && <Spinner label="Loading dashboard..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load dashboard"
          message={error.message}
          onRetry={handleRetry}
        />
      )}

      {!loading && !error && summary && summary.total === 0 && (
        <EmptyState
          title="No returns recorded yet"
          message="Register the first return to see counts, recovery charts, and triage activity."
          action={
            <Link to="/returns/new">
              <Button>Register Return</Button>
            </Link>
          }
        />
      )}

      {!loading && !error && summary && summary.total > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label="Total Returns" value={summary.total} />
            <StatCard
              label="Pending Inspections"
              value={summary.pendingInspections}
              hint="Awaiting initial assessment"
            />
            <StatCard
              label="Open Returns"
              value={summary.pendingProducts}
              hint="Not yet Sold, Recycled, or Disposed"
            />
            <StatCard
              label="Repaired"
              value={summary.repaired}
              hint="Completed repair step"
            />
            <StatCard
              label="Estimated Recovery"
              value={formatINR(summary.totalEstimatedRecovery)}
              tone={recoveryTone}
              hint="Sum of decided net values"
            />
            <StatCard
              label="Recovery Rate"
              value={`${summary.recoveryRate}%`}
              hint="Net recovery vs decided original price"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <DispositionPie
              resold={summary.resold}
              recycled={summary.recycled}
              disposed={summary.disposed}
            />
            <RecoveryBar
              data={recoveryByAction}
              title="Recovery by Decision Action"
              subtitle="Estimated net recovery value per chosen action"
            />
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Recent Returns
              </h2>
              <Link
                to="/returns"
                className="text-sm font-medium text-slate-700 hover:text-slate-900 hover:underline"
              >
                View all returns →
              </Link>
            </div>
            <ReturnsTable items={recentItems || []} />
          </section>
        </>
      )}
    </div>
  );
}
