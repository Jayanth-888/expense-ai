"use client";

import { useState } from "react";
import { format } from "date-fns";

import type { ExpenseDTO } from "@/components/expense/types";
import { categoryLabel } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExpenseFormDialog } from "@/components/expense/expense-form-dialog";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

interface ExpenseTableProps {
  initialExpenses: ExpenseDTO[];
  totalCount: number;
  pageSize: number;
}

export function ExpenseTable({ initialExpenses, totalCount, pageSize }: ExpenseTableProps) {
  const [expenses, setExpenses] = useState(initialExpenses);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(totalCount);
  const [pageLoading, setPageLoading] = useState(false);

  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  async function goToPage(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages || pageLoading) return;

    setPageLoading(true);
    try {
      const res = await fetch(`/api/expense?page=${nextPage}&pageSize=${pageSize}`);
      if (!res.ok) throw new Error("Failed to load page");

      const data: { expenses: unknown[]; total: number } = await res.json();
      const mapped: ExpenseDTO[] = (data.expenses as Record<string, unknown>[]).map((e) => ({
        id: e.id as string,
        amount: Number(e.amount),
        category: e.category as string,
        description: e.description as string,
        date: new Date(e.date as string).toISOString(),
        source: e.source as string,
        receiptUrl: (e.receiptUrl as string) ?? undefined,
      }));

      setExpenses(mapped);
      setCount(data.total);
      setPage(nextPage);
    } catch (err) {
      console.error("[EXPENSE_PAGE_LOAD_ERROR]", err);
      alert("Couldn't load that page. Try again.");
    } finally {
      setPageLoading(false);
    }
  }

  function handleCreated(expense: ExpenseDTO) {
    // New expenses always land on page 1 — if we're viewing another page,
    // just bump the total; the new row appears next time page 1 loads.
    setCount((prev) => prev + 1);
    if (page === 1) {
      setExpenses((prev) => [expense, ...prev].slice(0, pageSize));
    }
  }

  function handleUpdated(expense: ExpenseDTO) {
    setExpenses((prev) => prev.map((e) => (e.id === expense.id ? expense : e)));
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this expense? This can't be undone.")) return;

    setDeletingId(id);
    const res = await fetch(`/api/expense/${id}`, { method: "DELETE" });
    setDeletingId(null);

    if (!res.ok) {
      alert("Couldn't delete that expense. Try again.");
      return;
    }
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    setCount((prev) => Math.max(0, prev - 1));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Your expenses</h1>
        <ExpenseFormDialog
          trigger={<Button>Add expense</Button>}
          onSaved={handleCreated}
        />
      </div>

      {expenses.length === 0 ? (
        <div className="text-muted-foreground rounded-md border border-dashed py-16 text-center text-sm">
          No expenses yet. Add your first one above.
        </div>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{format(new Date(expense.date), "MMM d, yyyy")}</TableCell>
                    <TableCell>{expense.description}</TableCell>
                    <TableCell>{categoryLabel(expense.category)}</TableCell>
                    <TableCell className="text-right">
                      {currency.format(expense.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <ExpenseFormDialog
                          expense={expense}
                          onSaved={handleUpdated}
                          trigger={
                            <Button variant="ghost" size="sm">
                              Edit
                            </Button>
                          }
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === expense.id}
                          onClick={() => handleDelete(expense.id)}
                        >
                          {deletingId === expense.id ? "Deleting..." : "Delete"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Page {page} of {totalPages} · {count} total
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || pageLoading}
                  onClick={() => goToPage(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || pageLoading}
                  onClick={() => goToPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}