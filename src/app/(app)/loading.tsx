export default function AppLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-1 w-full overflow-hidden rounded-full bg-surface-muted">
        <div className="h-full w-1/2 rounded-full bg-primary animate-[pulse_1s_ease-in-out_infinite]" />
      </div>
      <div className="h-8 w-48 rounded-xl bg-surface-muted" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
        <div className="h-28 rounded-2xl border border-border bg-surface" />
      </div>
    </div>
  );
}