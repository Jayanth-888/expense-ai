"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ReportsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[REPORTS_PAGE_ERROR]", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-4 rounded-md border border-dashed py-16 text-center">
      <p className="text-sm text-muted-foreground">
        Something went wrong loading your reports.
      </p>
      <Button onClick={reset} variant="outline" size="sm">
        Try again
      </Button>
    </div>
  );
}