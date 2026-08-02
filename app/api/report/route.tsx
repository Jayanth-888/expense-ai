import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDashboardData } from "@/lib/dashboard";
import { generateReportInsights } from "@/lib/ai/report";
import { uploadReportPdf } from "@/lib/cloudinary";
import { ReportPdf } from "@/components/report/report-pdf";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reports = await prisma.aIReport.findMany({
    where: { userId: session.user.id },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  return NextResponse.json(
    reports.map((r) => ({
      id: r.id,
      month: r.month,
      year: r.year,
      summary: r.summary,
      tips: r.insights,
      pdfUrl: r.pdfUrl,
    }))
  );
}

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const data = await getDashboardData(userId);
  const { summary, tips } = await generateReportInsights(data, monthLabel);

  let pdfUrl: string | undefined;
  try {
    const pdfBuffer = await renderToBuffer(
      <ReportPdf
        monthLabel={monthLabel}
        summary={summary}
        tips={tips}
        totalThisMonth={data.totalThisMonth}
        spendByCategory={data.spendByCategory}
        budgetVsActual={data.budgetVsActual}
      />
    );
    const uploaded = await uploadReportPdf(pdfBuffer, userId);
    pdfUrl = uploaded.url;
  } catch (err) {
    // The report is still worth saving without a PDF link — better than
    // losing the AI summary entirely over a rendering/upload hiccup.
    console.error("[REPORT_PDF_ERROR]", err);
  }

  // One report per user per month — regenerating replaces the previous one.
  const report = await prisma.aIReport.upsert({
    where: { userId_month_year: { userId, month, year } },
    create: { userId, month, year, summary, insights: tips, pdfUrl },
    update: { summary, insights: tips, pdfUrl },
  });

  return NextResponse.json({
    id: report.id,
    month: report.month,
    year: report.year,
    summary: report.summary,
    tips: report.insights,
    pdfUrl: report.pdfUrl,
  });
}