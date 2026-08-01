import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { budgetSchema } from "@/lib/validations/budget";

// Budgets are stored per calendar month (schema: @@unique([userId, category,
// month, year])). The UI only ever deals with "this month" — month/year are
// computed server-side from the current date rather than trusted from the
// client, so there's no timezone/clock-skew surface and the form stays simple.
function currentMonthYear() {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { month, year } = currentMonthYear();
  const budgets = await prisma.budget.findMany({
    where: { userId: session.user.id, month, year },
    orderBy: { category: "asc" },
  });

  return NextResponse.json(
    budgets.map((b) => ({
      id: b.id,
      category: b.category,
      monthlyLimit: Number(b.monthlyLimit),
    }))
  );
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = budgetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { month, year } = currentMonthYear();

  // Upsert on the compound unique key so re-setting a limit this month
  // updates the existing row instead of erroring on the unique constraint.
  // `userId_category_month_year` is Prisma's auto-generated name for
  // @@unique([userId, category, month, year]) — if the field order in your
  // schema differs, this key name would too; check the generated client
  // types if this 500s.
  const budget = await prisma.budget.upsert({
    where: {
      userId_category_month_year: {
        userId: session.user.id,
        category: parsed.data.category,
        month,
        year,
      },
    },
    create: { ...parsed.data, userId: session.user.id, month, year },
    update: { monthlyLimit: parsed.data.monthlyLimit },
  });

  return NextResponse.json(
    { id: budget.id, category: budget.category, monthlyLimit: Number(budget.monthlyLimit) },
    { status: 201 }
  );
}