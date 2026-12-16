export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-4xl animate-pulse space-y-6">
      <span className="sr-only">Carregando...</span>
      <div className="h-8 w-56 rounded bg-slate-200" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-lg bg-slate-200" />
        ))}
      </div>
      <div className="h-64 rounded-lg bg-slate-200" />
    </div>
  );
}
