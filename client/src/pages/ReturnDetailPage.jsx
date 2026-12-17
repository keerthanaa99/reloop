import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  assessReturn,
  decideReturn,
  getReturn,
  transitionReturn,
} from '../api/returns.js';
import AssessmentForm from '../components/returns/AssessmentForm.jsx';
import DecisionForm from '../components/returns/DecisionForm.jsx';
import LifecycleActions from '../components/returns/LifecycleActions.jsx';
import ProductSummary from '../components/returns/ProductSummary.jsx';
import RecommendationPanel from '../components/returns/RecommendationPanel.jsx';
import Timeline from '../components/returns/Timeline.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useFetch } from '../hooks/useFetch.js';

export default function ReturnDetailPage() {
  const { id } = useParams();
  const { data: fetchedItem, loading, error, refetch } = useFetch(
    (signal) => getReturn(id, signal),
    [id]
  );
  const [item, setItem] = useState(null);

  useEffect(() => {
    setItem(fetchedItem);
  }, [fetchedItem]);

  async function handleAssess(payload) {
    const res = await assessReturn(id, payload);
    setItem(res.data);
  }

  async function handleDecide(payload) {
    const res = await decideReturn(id, payload);
    setItem(res.data);
  }

  async function handleTransition(payload) {
    const res = await transitionReturn(id, payload);
    setItem(res.data);
  }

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

      {loading && !item && <Spinner label="Loading return details..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load return"
          message={error.message}
          onRetry={error.status === 404 ? null : refetch}
        />
      )}

      {!error && item && (
        <>
          <ProductSummary item={item} />
          <AssessmentForm item={item} onAssess={handleAssess} onReload={refetch} />
          <RecommendationPanel recommendation={item.recommendation} />
          <DecisionForm item={item} onDecide={handleDecide} onReload={refetch} />
          <LifecycleActions
            item={item}
            onTransition={handleTransition}
            onReload={refetch}
          />
          <Timeline history={item.history} />
        </>
      )}
    </div>
  );
}
