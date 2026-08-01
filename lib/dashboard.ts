import { prisma } from "@/lib/prisma";

export interface DashboardData {
  totalThisMonth: number;
  spendByCategory: { category: string; total: number }[];
  budgetVsActual: { category: string; limit: number; spent: number }[];
  trend: { month: string; total: number }[]; // "yyyy-MM", oldest first
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [thisMonthExpenses, budgets, trendExpenses] = await Promise.all([
    prisma.expense.findMany({
      where: { userId, date: { gte: startOfMonth, lt: startOfNextMonth } },
      select: { amount: true, category: true },
    }),
    prisma.budget.findMany({ where: { userId, month: currentMonth, year: currentYear } }),
    prisma.expense.findMany({
      where: { userId, date: { gte: sixMonthsAgo, lt: startOfNextMonth } },
      select: { amount: true, date: true },
    }),
  ]);

  // Spend by category, this month.
  const spendByCategory = new Map<string, number>();
  for (const e of thisMonthExpenses) {
    spendByCategory.set(e.category, (spendByCategory.get(e.category) ?? 0) + Number(e.amount));
  }
  const totalThisMonth = [...spendByCategory.values()].reduce((sum, v) => sum + v, 0);

  const budgetVsActual = budgets.map((b) => ({
    category: b.category,
    limit: Number(b.monthlyLimit),
    spent: spendByCategory.get(b.category) ?? 0,
  }));

  // 6-month trend, bucketed by "yyyy-MM", zero-filled so months with no
  // spending still show up on the chart instead of skipping.
  const trendMap = new Map<string, number>();
  for (const e of trendExpenses) {
    const key = `${e.date.getFullYear()}-${String(e.date.getMonth() + 1).padStart(2, "0")}`;
    trendMap.set(key, (trendMap.get(key) ?? 0) + Number(e.amount));
  }
  const trend: DashboardData["trend"] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    trend.push({ month: key, total: trendMap.get(key) ?? 0 });
  }

  return {
    totalThisMonth,
    spendByCategory: [...spendByCategory.entries()].map(([category, total]) => ({
      category,
      total,
    })),
    budgetVsActual,
    trend,
  };
}