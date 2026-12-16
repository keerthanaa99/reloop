import { useCallback, useEffect, useState } from 'react';
import { getHealth } from '../api/client.js';

export default function HealthPage() {
  const [state, setState] = useState({
    status: 'loading',
    data: null,
    error: null,
  });

  const checkHealth = useCallback(async (signal) => {
    setState({ status: 'loading', data: null, error: null });
    try {
      const result = await getHealth(signal);
      setState({ status: 'success', data: result.data, error: null });
    } catch (error) {
      if (error.name === 'AbortError') {
        return;
      }
      setState({
        status: 'error',
        data: null,
        error: error.message || 'Unable to reach ReLoop API',
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const dbConnected = state.data?.database?.connected;
  const dbState = state.data?.database?.state ?? 'unknown';

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              ReLoop Returns Triage
            </p>
            <h1 className="text-xl font-semibold text-slate-900">
              System Health Check
            </h1>
          </div>
          <button
            type="button"
            onClick={() => checkHealth()}
            disabled={state.status === 'loading'}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        <div className="mt-5">
          {state.status === 'loading' && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700"
            >
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
              <span>Checking API and database status...</span>
            </div>
          )}

          {state.status === 'success' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                <span className="text-sm font-medium text-emerald-900">
                  API Status
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-emerald-800">
                  {state.data?.status ?? 'ok'}
                </span>
              </div>

              <div
                className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
                  dbConnected
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-amber-200 bg-amber-50'
                }`}
              >
                <span
                  className={`text-sm font-medium ${
                    dbConnected ? 'text-emerald-900' : 'text-amber-900'
                  }`}
                >
                  Database Connection
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                    dbConnected
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {dbState}
                </span>
              </div>
            </div>
          )}

          {state.status === 'error' && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
            >
              <p className="font-semibold">Health check failed</p>
              <p className="mt-1 text-rose-700">{state.error}</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
