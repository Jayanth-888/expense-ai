export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-md border bg-muted/40" />
        <div className="h-72 animate-pulse rounded-md border bg-muted/40" />
        <div className="h-40 animate-pulse rounded-md border bg-muted/40 lg:col-span-2" />
      </div>
      <div className="h-64 animate-pulse rounded-md border bg-muted/40" />
    </div>
  );
}