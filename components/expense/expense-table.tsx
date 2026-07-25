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

export function ExpenseTable({ initialExpenses }: { initialExpenses: ExpenseDTO[] }) {
  const [expenses, setExpenses] = useState(initialExpenses);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function handleCreated(expense: ExpenseDTO) {
    setExpenses((prev) => [expense, ...prev]);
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
      )}
    </div>
  );
}