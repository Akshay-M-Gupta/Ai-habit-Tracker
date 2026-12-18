export default function LoadingSpinner({ full = false, size = 24 }) {
  const spinner = (
    <div
      className="animate-spin rounded-full border-2 border-ink-200 border-t-brand-600"
      style={{ width: size, height: size }}
    />
  );
  if (!full) return spinner;
  return (
    <div role="status" className="flex flex-col gap-3 items-center justify-center min-h-[50vh]">
      {spinner}
      <span className="text-sm text-muted">Loading your data…</span>
    </div>
  );
}
