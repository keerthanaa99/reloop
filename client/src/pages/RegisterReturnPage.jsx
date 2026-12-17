import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createReturn } from '../api/returns.js';
import ReturnForm from '../components/returns/ReturnForm.jsx';

export default function RegisterReturnPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  async function handleCreate(payload) {
    setSubmitting(true);
    setServerError(null);
    try {
      const res = await createReturn(payload);
      navigate(`/returns/${res.data._id}`, { replace: true });
    } catch (err) {
      setServerError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          to="/returns"
          className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
        >
          ← Back to Returns
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Register Return
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Record a newly received item for inspection and disposition.
        </p>
      </div>

      <ReturnForm
        submitLabel="Register Return"
        submitting={submitting}
        serverError={serverError}
        onCancel={() => navigate('/returns')}
        onSubmit={handleCreate}
      />
    </div>
  );
}
