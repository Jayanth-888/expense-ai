import { NextResponse } from "next/server";

// PATCH  /api/expense/:id -> update one field or the whole expense
// DELETE /api/expense/:id -> delete an expense (must belong to the caller)
//
// Week 1: implement auth() check + ownership check (userId must match
// session) before touching the row.

export async function PATCH() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}

export async function DELETE() {
  return NextResponse.json({ message: "Not implemented yet" }, { status: 501 });
}
