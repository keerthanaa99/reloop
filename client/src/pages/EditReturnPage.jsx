import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getReturn, updateReturn } from '../api/returns.js';
import ReturnForm from '../components/returns/ReturnForm.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useFetch } from '../hooks/useFetch.js';

export default function EditReturnPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const { data: item, loading, error, refetch } = useFetch(
    (signal) => getReturn(id, signal),
    [id]
  );

  async function handleUpdate(payload) {
    setSubmitting(true);
    setServerError(null);
    try {
      await updateReturn(id, payload);
      navigate(`/returns/${id}`, { replace: true });
    } catch (err) {
      setServerError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReload() {
    setServerError(null);
    refetch();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          to={`/returns/${id}`}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
        >
          ← Back to Return Detail
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Edit Return
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Registration details can be edited while the return status is Received.
        </p>
      </div>

      {loading && <Spinner label="Loading return..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load return"
          message={error.message}
          onRetry={error.status === 404 ? null : refetch}
        />
      )}

      {!loading && !error && item && item.status !== 'RECEIVED' && (
        <ErrorMessage
          title="Editing locked"
          message={`This item is currently ${item.status} and can no longer be edited.`}
        />
      )}

      {!loading && !error && item && item.status === 'RECEIVED' && (
        <ReturnForm
          initialData={item}
          submitLabel="Save Changes"
          submitting={submitting}
          serverError={serverError}
          onReload={handleReload}
          onCancel={() => navigate(`/returns/${id}`)}
          onSubmit={handleUpdate}
        />
      )}
    </div>
  );
}
