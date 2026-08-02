export default function BudgetsLoading() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-6 w-32 animate-pulse rounded bg-muted/40" />
      <div className="h-16 animate-pulse rounded-md border bg-muted/40" />
      <div className="h-32 animate-pulse rounded-md border bg-muted/40" />
    </div>
  );
}