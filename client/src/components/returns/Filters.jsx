import { CATEGORIES, RETURN_STATUSES } from '../../utils/constants.js';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Select from '../ui/Select.jsx';

export default function Filters({
  search,
  status,
  category,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
  onClear,
}) {
  const hasFilters = Boolean(search || status || category);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
        <Field
          id="returns-search"
          label="Search"
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Product ID or name..."
        />

        <Select
          id="returns-status"
          label="Status"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          placeholder="All statuses"
          options={RETURN_STATUSES}
        />

        <Select
          id="returns-category"
          label="Category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
          placeholder="All categories"
          options={CATEGORIES}
        />

        <div className="flex items-center justify-start lg:justify-end">
          <Button
            variant="secondary"
            onClick={onClear}
            disabled={!hasFilters}
            className="w-full lg:w-auto"
          >
            Clear filters
          </Button>
        </div>
      </div>
    </div>
  );
}
