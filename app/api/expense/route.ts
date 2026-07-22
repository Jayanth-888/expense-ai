import { NextResponse } from "next/server";

// GET  /api/expense  -> list the signed-in user's expenses (filters, pagination)
// POST /api/expense   -> create a new expense
//
// Week 1: implement auth() check, Zod validation (lib/validations/expense.ts),
// and the Prisma calls against the Expense model.

export async function GET() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}

export async function POST() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
