import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ReportsList } from "@/components/report/reports-list";
import type { ReportDTO } from "@/components/report/types";

export default async function ReportsPage() {
  const session = await auth();
  if (!session?.user) {
    return null;
  }

  const reports = await prisma.aIReport.findMany({
    where: { userId: session.user.id },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  const initialReports: ReportDTO[] = reports.map((r) => ({
    id: r.id,
    month: r.month,
    year: r.year,
    summary: r.summary,
    tips: (r.insights as string[]) ?? [],
    pdfUrl: r.pdfUrl ?? undefined,
  }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold">Reports</h1>
      <ReportsList initialReports={initialReports} />
    </div>
  );
}