import { useEffect, useState } from 'react';
import {
  ASSESSABLE_STATUSES,
  COSMETIC_GRADES,
  FUNCTIONAL_STATUS_LABELS,
  FUNCTIONAL_STATUSES,
} from '../../utils/constants.js';
import { formatDateTime, formatINR } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import ErrorMessage from '../ui/ErrorMessage.jsx';
import Field from '../ui/Field.jsx';
import Select from '../ui/Select.jsx';

function buildInitialAssessment(assessment) {
  return {
    functionalStatus: assessment?.functionalStatus || 'WORKING',
    cosmeticGrade: assessment?.cosmeticGrade || 'B',
    safetyHazard: Boolean(assessment?.safetyHazard),
    missingPartsText: Array.isArray(assessment?.missingParts)
      ? assessment.missingParts.join(', ')
      : '',
    missingPartsCost:
      assessment?.missingPartsCost !== undefined
        ? String(assessment.missingPartsCost)
        : '',
    repairCost:
      assessment?.repairCost !== undefined ? String(assessment.repairCost) : '',
    notes: assessment?.notes || '',
  };
}

export default function AssessmentForm({ item, onAssess, onReload }) {
  const canAssess = ASSESSABLE_STATUSES.includes(item.status);
  const isInitialAssessment = item.status === 'RECEIVED';
  const clearsDecision = item.status === 'DECIDED' || item.status === 'IN_REPAIR';

  const [isEditing, setIsEditing] = useState(isInitialAssessment);
  const [values, setValues] = useState(() => buildInitialAssessment(item.assessment));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setIsEditing(item.status === 'RECEIVED');
    setValues(buildInitialAssessment(item.assessment));
    setError(null);
  }, [item._id, item.status, item.assessment]);

  if (!canAssess && !item.assessment) {
    return null;
  }

  function handleFieldChange(field) {
    return (event) => {
      const nextValue =
        event.target.type === 'checkbox' ? event.target.checked : event.target.value;
      setValues((prev) => ({ ...prev, [field]: nextValue }));
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const missingParts = values.missingPartsText
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    const payload = {
      functionalStatus: values.functionalStatus,
      cosmeticGrade: values.cosmeticGrade,
      safetyHazard: Boolean(values.safetyHazard),
      missingParts,
      notes: values.notes.trim(),
    };

    if (values.missingPartsCost !== '') {
      payload.missingPartsCost = Number(values.missingPartsCost);
    }
    if (values.repairCost !== '') {
      payload.repairCost = Number(values.repairCost);
    }

    try {
      await onAssess(payload);
      setIsEditing(false);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldErrors = error?.fieldErrors || {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const isConflict = error?.status === 409;
  const bannerMessage =
    error && (!hasFieldErrors || isConflict) ? error.message : null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Inspection Assessment
          </h2>
          <p className="text-sm text-slate-600">
            {isInitialAssessment
              ? 'Inspect the item to generate disposition recommendations.'
              : 'Recorded physical and functional inspection details.'}
          </p>
        </div>

        {canAssess && !isInitialAssessment && (
          <Button
            variant={isEditing ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => {
              setError(null);
              setValues(buildInitialAssessment(item.assessment));
              setIsEditing((prev) => !prev);
            }}
          >
            {isEditing ? 'Cancel Re-assessment' : 'Re-assess Item'}
          </Button>
        )}
      </div>

      {item.assessment && !isEditing && (
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Functional Status
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {FUNCTIONAL_STATUS_LABELS[item.assessment.functionalStatus] ||
                item.assessment.functionalStatus}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Cosmetic Grade
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              Grade {item.assessment.cosmeticGrade}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Safety Hazard
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {item.assessment.safetyHazard ? (
                <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                  Yes — Hazard Present
                </span>
              ) : (
                'No'
              )}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Missing Parts
            </dt>
            <dd className="mt-1 text-sm text-slate-900">
              {item.assessment.missingParts?.length > 0
                ? item.assessment.missingParts.join(', ')
                : 'None'}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Missing Parts Cost
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {formatINR(item.assessment.missingPartsCost)}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Repair Cost
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">
              {formatINR(item.assessment.repairCost)}
            </dd>
          </div>

          {item.assessment.notes && (
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Notes
              </dt>
              <dd className="mt-1 text-sm text-slate-800">
                {item.assessment.notes}
              </dd>
            </div>
          )}

          <div className="sm:col-span-2 lg:col-span-3 text-xs text-slate-500">
            Assessed by{' '}
            <span className="font-medium text-slate-700">
              {item.assessment.assessedBy?.name ||
                item.assessment.assessedBy?.email ||
                'Desk User'}
            </span>{' '}
            on {formatDateTime(item.assessment.assessedAt)}
          </div>
        </dl>
      )}

      {canAssess && isEditing && (
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {clearsDecision && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Re-assessing from <span className="font-semibold">{item.status}</span>{' '}
              will return the status to <span className="font-semibold">INSPECTED</span>{' '}
              and clear the existing decision.
            </div>
          )}

          <ErrorMessage
            title={isConflict ? 'Update conflict' : 'Could not save assessment'}
            message={bannerMessage}
            onRetry={isConflict ? onReload : null}
            retryLabel="Reload Item"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="assess-functionalStatus"
              label="Functional Status"
              value={values.functionalStatus}
              onChange={handleFieldChange('functionalStatus')}
              options={FUNCTIONAL_STATUSES}
              error={fieldErrors.functionalStatus}
              required
            />

            <Select
              id="assess-cosmeticGrade"
              label="Cosmetic Grade"
              value={values.cosmeticGrade}
              onChange={handleFieldChange('cosmeticGrade')}
              options={COSMETIC_GRADES}
              error={fieldErrors.cosmeticGrade}
              required
            />

            <Field
              id="assess-repairCost"
              label="Repair Cost (INR)"
              type="number"
              min="0"
              step="1"
              value={values.repairCost}
              onChange={handleFieldChange('repairCost')}
              placeholder="e.g. 1500"
              hint="Required above ₹0 when repair is eligible"
              error={fieldErrors.repairCost}
            />

            <Field
              id="assess-missingParts"
              label="Missing Parts"
              value={values.missingPartsText}
              onChange={handleFieldChange('missingPartsText')}
              placeholder="e.g. stand, power cable"
              hint="Comma-separated list (leave blank if complete)"
              error={fieldErrors.missingParts}
            />

            <Field
              id="assess-missingPartsCost"
              label="Missing Parts Cost (INR)"
              type="number"
              min="0"
              step="1"
              value={values.missingPartsCost}
              onChange={handleFieldChange('missingPartsCost')}
              placeholder="e.g. 700"
              hint="Required when missing parts are listed"
              error={fieldErrors.missingPartsCost}
            />

            <div className="flex items-center pt-2 sm:pt-6">
              <label
                htmlFor="assess-safetyHazard"
                className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800"
              >
                <input
                  id="assess-safetyHazard"
                  type="checkbox"
                  checked={values.safetyHazard}
                  onChange={handleFieldChange('safetyHazard')}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                Safety hazard present
              </label>
            </div>
          </div>

          <Field
            id="assess-notes"
            label="Inspection Notes"
            as="textarea"
            rows={2}
            value={values.notes}
            onChange={handleFieldChange('notes')}
            placeholder="Optional technician observations..."
            error={fieldErrors.notes}
          />

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <Button type="submit" disabled={submitting}>
              {submitting
                ? 'Evaluating...'
                : isInitialAssessment
                  ? 'Save Assessment'
                  : 'Update Assessment'}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
