import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateExpenseRequestSchema } from "@/lib/validations/expense";

// Next.js 15: route params are async (a Promise), not a plain object.
type RouteContext = { params: Promise<{ id: string }> };

// PATCH /api/expense/:id -> update an expense the caller owns.
export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const existing = await prisma.expense.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }
  // Ownership check: a valid session isn't enough — this row has to
  // actually belong to the signed-in user. 404, not 403, so we don't
  // confirm to a stranger that the id exists at all.
  if (existing.userId !== session.user.id) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateExpenseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const updated = await prisma.expense.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json(updated);
}

// DELETE /api/expense/:id -> delete an expense the caller owns.
export async function DELETE(_request: Request, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const existing = await prisma.expense.findUnique({ where: { id } });
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }

  await prisma.expense.delete({ where: { id } });

  return NextResponse.json({ success: true });
}