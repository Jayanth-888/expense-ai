"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { budgetSchema, type BudgetInput } from "@/lib/validations/budget";
import { CATEGORIES, categoryLabel } from "@/lib/categories";
import type { BudgetDTO } from "@/components/budget/types";

interface BudgetFormProps {
  onSaved: (budget: BudgetDTO) => void;
}

export function BudgetForm({ onSaved }: BudgetFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<BudgetInput>({
    resolver: zodResolver(budgetSchema),
    defaultValues: { category: "OTHER", monthlyLimit: 0 },
  });

  async function onSubmit(values: BudgetInput) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/budget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error ?? "Failed to save budget");
      }

      const saved: BudgetDTO = await res.json();
      onSaved(saved);
      form.reset({ category: "OTHER", monthlyLimit: 0 });
    } catch (err) {
      console.error("[BUDGET_SAVE_ERROR]", err);
      form.setError("root", {
        message: err instanceof Error ? err.message : "Failed to save budget",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-end gap-3">
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem className="flex-1">
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {categoryLabel(cat)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="monthlyLimit"
          render={({ field }) => (
            <FormItem className="flex-1">
              <FormLabel>Monthly limit</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={Number.isNaN(field.value) ? "" : field.value ?? ""}
                  onChange={(e) => {
                    const num = e.target.valueAsNumber;
                    field.onChange(Number.isNaN(num) ? undefined : num);
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : "Set Budget"}
        </Button>
      </form>
      {form.formState.errors.root && (
        <p className="mt-2 text-sm text-destructive">{form.formState.errors.root.message}</p>
      )}
    </Form>
  );
}