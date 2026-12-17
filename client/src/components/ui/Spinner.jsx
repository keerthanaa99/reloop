export default function Spinner({ label = 'Loading...' }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 py-8 text-sm text-slate-600"
    >
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
      <span>{label}</span>
    </div>
  );
}
