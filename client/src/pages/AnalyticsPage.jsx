import { Link } from 'react-router-dom';
import { getAnalyticsSummary } from '../api/analytics.js';
import DispositionPie from '../components/charts/DispositionPie.jsx';
import PendingStatusBar from '../components/charts/PendingStatusBar.jsx';
import RecoveryBar from '../components/charts/RecoveryBar.jsx';
import StatCard from '../components/charts/StatCard.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { ACTION_LABELS, CATEGORY_LABELS } from '../utils/constants.js';
import { formatINR } from '../utils/format.js';

export default function AnalyticsPage() {
  const { data: summary, loading, error, refetch } = useFetch(
    (signal) => getAnalyticsSummary(signal),
    []
  );

  const byActionData = (summary?.byAction || []).map((row) => ({
    label: ACTION_LABELS[row.action] || row.action,
    value: row.value,
    count: row.count,
  }));

  const byCategoryData = (summary?.byCategory || []).map((row) => ({
    label: CATEGORY_LABELS[row.category] || row.category,
    value: row.value,
    count: row.count,
  }));

  const finalizedCount =
    (summary?.resold ?? 0) + (summary?.recycled ?? 0) + (summary?.disposed ?? 0);

  const recoveryTone =
    (summary?.totalEstimatedRecovery ?? 0) > 0
      ? 'positive'
      : (summary?.totalEstimatedRecovery ?? 0) < 0
        ? 'negative'
        : 'default';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Recovery performance by action and category, disposition split, and pending queue.
        </p>
      </div>

      {loading && <Spinner label="Loading analytics..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load analytics"
          message={error.message}
          onRetry={refetch}
        />
      )}

      {!loading && !error && summary && summary.total === 0 && (
        <EmptyState
          title="No analytics data available"
          message="Register and assess returns to populate recovery charts and disposition metrics."
          action={
            <Link to="/returns/new">
              <Button>Register Return</Button>
            </Link>
          }
        />
      )}

      {!loading && !error && summary && summary.total > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Returns" value={summary.total} />
            <StatCard
              label="Estimated Recovery"
              value={formatINR(summary.totalEstimatedRecovery)}
              tone={recoveryTone}
            />
            <StatCard
              label="Recovery Rate"
              value={`${summary.recoveryRate}%`}
            />
            <StatCard
              label="Finalized Dispositions"
              value={finalizedCount}
              hint={`${summary.resold} sold · ${summary.recycled} recycled · ${summary.disposed} disposed`}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RecoveryBar
              data={byActionData}
              title="Recovery Value by Action"
              subtitle="Net recovery (including negative net costs)"
            />
            <RecoveryBar
              data={byCategoryData}
              title="Recovery Value by Category"
              subtitle="Estimated net value grouped by product category"
              emptyText="No category recovery data yet."
            />
            <DispositionPie
              resold={summary.resold}
              recycled={summary.recycled}
              disposed={summary.disposed}
            />
            <PendingStatusBar byStatus={summary.byStatus} />
          </div>
        </>
      )}
    </div>
  );
}
