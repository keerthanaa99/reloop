import { useEffect, useState } from 'react';
import { DECISION_TO_TRANSITION, FINAL_STATUSES } from '../../utils/constants.js';
import Button from '../ui/Button.jsx';
import ErrorMessage from '../ui/ErrorMessage.jsx';
import Field from '../ui/Field.jsx';

function getValidTransition(item) {
  if (item.status === 'DECIDED') {
    return DECISION_TO_TRANSITION[item.decision?.action] || null;
  }
  if (item.status === 'IN_REPAIR') {
    return { to: 'REPAIRED', label: 'Mark as Repaired' };
  }
  if (item.status === 'REPAIRED') {
    return { to: 'SOLD', label: 'Mark as Sold' };
  }
  return null;
}

export default function LifecycleActions({ item, onTransition, onReload }) {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setNote('');
    setError(null);
  }, [item._id, item.status]);

  if (FINAL_STATUSES.includes(item.status)) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">
          Lifecycle Complete
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          This return has reached its final status ({item.status}). No further transitions are allowed.
        </p>
      </section>
    );
  }

  const nextTransition = getValidTransition(item);
  if (!nextTransition) {
    return null;
  }

  const isConflict = error?.status === 409;

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await onTransition({
        to: nextTransition.to,
        note: note.trim(),
      });
      setNote('');
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Next Lifecycle Step
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {item.status === 'IN_REPAIR'
            ? 'Complete the repair when finished, or re-assess the item above if repair failed.'
            : 'Advance this return to the next valid stage.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <ErrorMessage
          title={isConflict ? 'Update conflict' : 'Could not update status'}
          message={error?.message}
          onRetry={isConflict ? onReload : null}
          retryLabel="Reload Item"
        />

        <Field
          id="transition-note"
          label="Transition Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional handoff or completion note..."
          error={error?.fieldErrors?.note}
        />

        <div className="flex justify-end">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Updating...' : nextTransition.label}
          </Button>
        </div>
      </form>
    </section>
  );
}
