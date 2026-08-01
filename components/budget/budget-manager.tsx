"use client";

import { useState } from "react";
import { BudgetForm } from "@/components/budget/budget-form";
import { BudgetList } from "@/components/budget/budget-list";
import type { BudgetDTO } from "@/components/budget/types";

export function BudgetManager({ initialBudgets }: { initialBudgets: BudgetDTO[] }) {
  const [budgets, setBudgets] = useState(initialBudgets);

  function handleSaved(budget: BudgetDTO) {
    setBudgets((prev) => {
      // Upsert client-side too: replace if the category already exists,
      // otherwise append — mirrors the server's upsert-by-category behavior.
      const exists = prev.some((b) => b.category === budget.category);
      return exists
        ? prev.map((b) => (b.category === budget.category ? budget : b))
        : [...prev, budget];
    });
  }

  function handleDeleted(id: string) {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
      <BudgetForm onSaved={handleSaved} />
      <BudgetList budgets={budgets} onDeleted={handleDeleted} />
    </div>
  );
}