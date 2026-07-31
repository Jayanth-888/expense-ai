import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExpenseTable } from "@/components/expense/expense-table";
import type { ExpenseDTO } from "@/components/expense/types";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    return null;
  }

  const expenses = await prisma.expense.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
  });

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

  return <ExpenseTable initialExpenses={initialExpenses} />;
}