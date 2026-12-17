import Button from '../components/ui/Button.jsx';

export default function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The page you requested does not exist or may have moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button to="/">Go to Dashboard</Button>
        <Button to="/returns" variant="secondary">
          View Returns
        </Button>
      </div>
    </section>
  );
}
