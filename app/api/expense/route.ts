import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { expenseRequestSchema } from "@/lib/validations/expense";

const DEFAULT_PAGE_SIZE = 10;

// GET /api/expense?page=1&pageSize=10 -> paginated, newest first.
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.max(1, Number(searchParams.get("pageSize")) || DEFAULT_PAGE_SIZE);

  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({
      where: { userId: session.user.id },
      orderBy: { date: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.expense.count({ where: { userId: session.user.id } }),
  ]);

  return NextResponse.json({ expenses, total, page, pageSize });
}

// POST /api/expense -> create an expense owned by the signed-in user.
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = expenseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const expense = await prisma.expense.create({
    data: {
      ...parsed.data,
      userId: session.user.id,
      source: "MANUAL",
    },
  });

  return NextResponse.json(expense, { status: 201 });
}