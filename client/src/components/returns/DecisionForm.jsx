import { useEffect, useState } from 'react';
import { ACTION_LABELS } from '../../utils/constants.js';
import { formatDateTime, formatINR } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import ErrorMessage from '../ui/ErrorMessage.jsx';
import Field from '../ui/Field.jsx';

export default function DecisionForm({ item, onDecide, onReload }) {
  const canDecide = item.status === 'INSPECTED' && Boolean(item.recommendation);
  const recommendedAction = item.recommendation?.action || '';

  const [selectedAction, setSelectedAction] = useState(recommendedAction);
  const [overrideReason, setOverrideReason] = useState('');
  const [localError, setLocalError] = useState(null);
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSelectedAction(item.recommendation?.action || '');
    setOverrideReason('');
    setLocalError(null);
    setServerError(null);
  }, [item._id, item.status, item.recommendation?.generatedAt, item.recommendation?.action]);

  if (!canDecide && !item.decision) {
    return null;
  }

  if (!canDecide && item.decision) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-lg font-semibold text-slate-900">Decision</h2>
          {item.decision.isOverride && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              Override
            </span>
          )}
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Chosen Action
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {ACTION_LABELS[item.decision.action] || item.decision.action}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Expected Net Value
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {formatINR(item.decision.netValue)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Decided By
            </dt>
            <dd className="mt-1 text-sm text-slate-700">
              {item.decision.decidedBy?.name ||
                item.decision.decidedBy?.email ||
                'Desk User'}{' '}
              ({formatDateTime(item.decision.decidedAt)})
            </dd>
          </div>

          {item.decision.isOverride && item.decision.overrideReason && (
            <div className="sm:col-span-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Override Reason
              </dt>
              <dd className="mt-1 text-sm text-slate-800">
                {item.decision.overrideReason}
              </dd>
            </div>
          )}
        </dl>
      </section>
    );
  }

  const isOverride = Boolean(selectedAction && selectedAction !== recommendedAction);
  const isConflict = serverError?.status === 409;
  const bannerError = serverError?.message || null;

  async function handleSubmit(event) {
    event.preventDefault();
    setLocalError(null);
    setServerError(null);

    if (isOverride && overrideReason.trim().length < 10) {
      setLocalError('Override reason must be at least 10 characters');
      return;
    }

    setSubmitting(true);
    try {
      const payload = isOverride
        ? { action: selectedAction, overrideReason: overrideReason.trim() }
        : { action: selectedAction };
      await onDecide(payload);
    } catch (err) {
      setServerError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-semibold text-slate-900">Record Decision</h2>
        <p className="mt-1 text-sm text-slate-600">
          Accept the recommended action or override to another eligible option.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <ErrorMessage
          title={isConflict ? 'Update conflict' : 'Could not save decision'}
          message={bannerError}
          onRetry={isConflict ? onReload : null}
          retryLabel="Reload Item"
        />

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">
            Select Eligible Action
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {item.recommendation.options.map((opt) => {
              const checked = selectedAction === opt.action;
              const disabled = !opt.eligible;

              return (
                <label
                  key={opt.action}
                  className={`flex items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                    disabled
                      ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
                      : checked
                        ? 'cursor-pointer border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                        : 'cursor-pointer border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="decision-action"
                    value={opt.action}
                    checked={checked}
                    disabled={disabled}
                    onChange={() => {
                      setSelectedAction(opt.action);
                      setLocalError(null);
                      setServerError(null);
                    }}
                    className="mt-0.5 h-4 w-4 border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  <div className="flex-1 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {ACTION_LABELS[opt.action] || opt.action}
                      </span>
                      <span className="font-medium text-slate-700">
                        {opt.eligible ? formatINR(opt.netValue) : 'Ineligible'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{opt.reason}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        {isOverride && (
          <Field
            id="decision-overrideReason"
            label="Override Reason"
            as="textarea"
            rows={3}
            value={overrideReason}
            onChange={(e) => {
              setOverrideReason(e.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder="Explain why you are overriding the recommended option..."
            hint="Required when choosing an option different from the recommendation (minimum 10 characters)"
            error={localError || serverError?.fieldErrors?.overrideReason}
            required
          />
        )}

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <Button type="submit" disabled={submitting || !selectedAction}>
            {submitting
              ? 'Confirming...'
              : isOverride
                ? 'Confirm Override Decision'
                : 'Accept Recommended Action'}
          </Button>
        </div>
      </form>
    </section>
  );
}
