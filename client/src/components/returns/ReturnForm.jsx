import { useEffect, useState } from 'react';
import { CATEGORIES } from '../../utils/constants.js';
import { todayInputValue, toDateInputValue } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import ErrorMessage from '../ui/ErrorMessage.jsx';
import Field from '../ui/Field.jsx';
import Select from '../ui/Select.jsx';

function buildInitialValues(initialData) {
  return {
    productId: initialData?.productId || '',
    productName: initialData?.productName || '',
    category: initialData?.category || 'ELECTRONICS',
    originalPrice:
      initialData?.originalPrice !== undefined
        ? String(initialData.originalPrice)
        : '',
    returnReason: initialData?.returnReason || '',
    returnDate: initialData?.returnDate
      ? toDateInputValue(initialData.returnDate)
      : todayInputValue(),
  };
}

export default function ReturnForm({
  initialData = null,
  submitLabel = 'Save Return',
  submitting = false,
  serverError = null,
  onReload = null,
  onCancel,
  onSubmit,
}) {
  const [values, setValues] = useState(() => buildInitialValues(initialData));
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    setValues(buildInitialValues(initialData));
    setLocalErrors({});
  }, [initialData]);

  const serverFieldErrors = serverError?.fieldErrors || {};
  const mergedErrors = { ...serverFieldErrors, ...localErrors };
  const isConflict = serverError?.status === 409;
  const bannerMessage =
    serverError && (Object.keys(serverFieldErrors).length === 0 || isConflict)
      ? serverError.message
      : null;

  function handleChange(field) {
    return (event) => {
      const nextValue = event.target.value;
      setValues((prev) => ({ ...prev, [field]: nextValue }));
      if (localErrors[field]) {
        setLocalErrors((prev) => {
          const copy = { ...prev };
          delete copy[field];
          return copy;
        });
      }
    };
  }

  function validateClient() {
    const errors = {};
    if (!values.productId.trim()) {
      errors.productId = 'Product ID is required';
    }
    if (!values.productName.trim()) {
      errors.productName = 'Product name is required';
    }
    if (!values.category) {
      errors.category = 'Category is required';
    }

    const priceNum = Number(values.originalPrice);
    if (!values.originalPrice || !Number.isInteger(priceNum) || priceNum < 1) {
      errors.originalPrice = 'Enter a positive whole rupee amount';
    }

    if (!values.returnReason.trim()) {
      errors.returnReason = 'Return reason is required';
    }
    if (!values.returnDate) {
      errors.returnDate = 'Return date is required';
    }

    return errors;
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      setLocalErrors(errors);
      return;
    }

    setLocalErrors({});
    onSubmit({
      productId: values.productId.trim().toUpperCase(),
      productName: values.productName.trim(),
      category: values.category,
      originalPrice: Number(values.originalPrice),
      returnReason: values.returnReason.trim(),
      returnDate: values.returnDate,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
    >
      <ErrorMessage
        title={isConflict ? 'Update conflict' : 'Unable to save return'}
        message={bannerMessage}
        onRetry={isConflict && onReload ? onReload : null}
        retryLabel="Reload Return"
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field
          id="return-productId"
          label="Product ID"
          value={values.productId}
          onChange={handleChange('productId')}
          placeholder="e.g. RL-0001"
          error={mergedErrors.productId}
          required
        />

        <Field
          id="return-productName"
          label="Product Name"
          value={values.productName}
          onChange={handleChange('productName')}
          placeholder="e.g. Wireless Headphones"
          error={mergedErrors.productName}
          required
        />

        <Select
          id="return-category"
          label="Category"
          value={values.category}
          onChange={handleChange('category')}
          options={CATEGORIES}
          error={mergedErrors.category}
          required
        />

        <Field
          id="return-originalPrice"
          label="Original Price (INR)"
          type="number"
          min="1"
          step="1"
          value={values.originalPrice}
          onChange={handleChange('originalPrice')}
          placeholder="e.g. 10000"
          hint="Whole rupees (₹)"
          error={mergedErrors.originalPrice}
          required
        />

        <Field
          id="return-returnDate"
          label="Return Date"
          type="date"
          max={todayInputValue()}
          value={values.returnDate}
          onChange={handleChange('returnDate')}
          error={mergedErrors.returnDate}
          required
        />
      </div>

      <Field
        id="return-returnReason"
        label="Return Reason"
        as="textarea"
        rows={3}
        value={values.returnReason}
        onChange={handleChange('returnReason')}
        placeholder="Describe why the item was returned..."
        error={mergedErrors.returnReason}
        required
      />

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
