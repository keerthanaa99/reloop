import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listReturns } from '../api/returns.js';
import Filters from '../components/returns/Filters.jsx';
import Pagination from '../components/returns/Pagination.jsx';
import ReturnsTable from '../components/returns/ReturnsTable.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorMessage from '../components/ui/ErrorMessage.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useFetch } from '../hooks/useFetch.js';

const PAGE_LIMIT = 10;

export default function ReturnsListPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, meta, loading, error, refetch } = useFetch(
    (signal) =>
      listReturns(
        {
          search: debouncedSearch,
          status,
          category,
          page,
          limit: PAGE_LIMIT,
        },
        signal
      ),
    [debouncedSearch, status, category, page]
  );

  function handleStatusChange(nextStatus) {
    setStatus(nextStatus);
    setPage(1);
  }

  function handleCategoryChange(nextCategory) {
    setCategory(nextCategory);
    setPage(1);
  }

  function handleClearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setStatus('');
    setCategory('');
    setPage(1);
  }

  const items = data || [];
  const hasActiveFilters = Boolean(debouncedSearch || status || category);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Returns
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Register, filter, and track returned items across triage stages.
          </p>
        </div>

        <Link to="/returns/new">
          <Button>Register Return</Button>
        </Link>
      </div>

      <Filters
        search={searchInput}
        status={status}
        category={category}
        onSearchChange={setSearchInput}
        onStatusChange={handleStatusChange}
        onCategoryChange={handleCategoryChange}
        onClear={handleClearFilters}
      />

      {loading && <Spinner label="Loading returns..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load returns"
          message={error.message}
          onRetry={refetch}
        />
      )}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title={hasActiveFilters ? 'No matching returns' : 'No returns registered yet'}
          message={
            hasActiveFilters
              ? 'Try clearing or adjusting your search and filter criteria.'
              : 'Register the first returned item to begin triage.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear filters
              </Button>
            ) : (
              <Link to="/returns/new">
                <Button>Register Return</Button>
              </Link>
            )
          }
        />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <ReturnsTable items={items} />
          <Pagination
            page={meta?.page || page}
            limit={meta?.limit || PAGE_LIMIT}
            total={meta?.total ?? items.length}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
