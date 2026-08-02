import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExpenseTable } from "@/components/expense/expense-table";
import { SpendingCharts } from "@/components/dashboard/spending-charts";
import { getDashboardData } from "@/lib/dashboard";
import type { ExpenseDTO } from "@/components/expense/types";

const PAGE_SIZE = 10;

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    return null;
  }

  const [expenses, totalExpenses, dashboardData] = await Promise.all([
    prisma.expense.findMany({
      where: { userId: session.user.id },
      orderBy: { date: "desc" },
      take: PAGE_SIZE,
    }),
    prisma.expense.count({ where: { userId: session.user.id } }),
    getDashboardData(session.user.id),
  ]);

  // Server -> Client component props must be plain JSON-serializable data.
  // Prisma's `amount` is a Decimal instance and `date` is a Date instance —
  // neither survives the serialization boundary as-is, so convert both.
  const initialExpenses: ExpenseDTO[] = expenses.map((e: (typeof expenses)[number]) => ({
    id: e.id,
    amount: Number(e.amount),
    category: e.category,
    description: e.description,
    date: e.date.toISOString(),
    source: e.source,
    receiptUrl: e.receiptUrl ?? undefined,
  }));

  return (
    <div className="flex flex-col gap-8">
      <SpendingCharts data={dashboardData} />
      <ExpenseTable
        initialExpenses={initialExpenses}
        totalCount={totalExpenses}
        pageSize={PAGE_SIZE}
      />
    </div>
  );
}