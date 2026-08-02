"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { ReportDTO } from "@/components/report/types";

function monthLabel(month: number, year: number) {
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function ReportsList({ initialReports }: { initialReports: ReportDTO[] }) {
  const [reports, setReports] = useState(initialReports);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/report", { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to generate report");
      }
      const report: ReportDTO = await res.json();
      setReports((prev) => {
        const exists = prev.some((r) => r.month === report.month && r.year === report.year);
        return exists
          ? prev.map((r) => (r.month === report.month && r.year === report.year ? report : r))
          : [report, ...prev];
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate report");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={handleGenerate} disabled={generating}>
          {generating ? "Generating…" : "Generate this month's report"}
        </Button>
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      </div>

      {reports.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reports yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {reports.map((r) => (
            <li key={r.id} className="rounded-md border p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-medium">{monthLabel(r.month, r.year)}</h3>
                {r.pdfUrl && (
                  <a
                    href={r.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm underline"
                  >
                    Download PDF
                  </a>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{r.summary}</p>
              {r.tips.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {r.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}