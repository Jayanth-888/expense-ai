import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BudgetManager } from "@/components/budget/budget-manager";
import type { BudgetDTO } from "@/components/budget/types";

export default async function BudgetsPage() {
  const session = await auth();
  if (!session?.user) {
    return null;
  }

  const now = new Date();
  const budgets = await prisma.budget.findMany({
    where: {
      userId: session.user.id,
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    },
    orderBy: { category: "asc" },
  });

  const initialBudgets: BudgetDTO[] = budgets.map((b) => ({
    id: b.id,
    category: b.category,
    monthlyLimit: Number(b.monthlyLimit),
  }));

  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold">Budgets</h1>
        <p className="text-sm text-muted-foreground">{monthLabel}</p>
      </div>
      <BudgetManager initialBudgets={initialBudgets} />
    </div>
  );
}