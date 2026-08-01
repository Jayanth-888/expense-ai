"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { categoryLabel } from "@/lib/categories";
import type { BudgetDTO } from "@/components/budget/types";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

interface BudgetListProps {
  budgets: BudgetDTO[];
  onDeleted: (id: string) => void;
}

export function BudgetList({ budgets, onDeleted }: BudgetListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(id: string) {
    if (!confirm("Remove this budget?")) return;

    setDeletingId(id);
    const res = await fetch(`/api/budget/${id}`, { method: "DELETE" });
    setDeletingId(null);

    if (!res.ok) {
      alert("Couldn't remove that budget. Try again.");
      return;
    }
    onDeleted(id);
  }

  if (budgets.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No budgets set yet. Add one above to start tracking spend against a limit.
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y rounded-md border">
      {budgets.map((b) => (
        <li key={b.id} className="flex items-center justify-between px-4 py-3">
          <span className="font-medium">{categoryLabel(b.category)}</span>
          <div className="flex items-center gap-4">
            <span className="text-muted-foreground">{currency.format(b.monthlyLimit)} / mo</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={deletingId === b.id}
              onClick={() => handleDelete(b.id)}
            >
              {deletingId === b.id ? "Removing…" : "Remove"}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}