"use client";

import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ReceiptUpload } from "@/components/expense/receipt-upload";
import { expenseSchema, type ExpenseInput } from "@/lib/validations/expense";
import { CATEGORIES, categoryLabel } from "@/lib/categories";
import type { ExpenseDTO } from "@/components/expense/types";
import type { ParsedReceipt } from "@/lib/ocr/parse-receipt";

interface ExpenseFormDialogProps {
  /** External trigger element — dialog wraps it, doesn't render its own button. */
  trigger: ReactNode;
  /** Present = edit mode (PATCH); absent = create mode (POST). */
  expense?: ExpenseDTO;
  /** Called with the saved expense, already mapped into ExpenseDTO shape. */
  onSaved: (expense: ExpenseDTO) => void;
}

interface CategorySuggestionState {
  category: string;
  confidence: number;
}

function defaultValuesFor(expense?: ExpenseDTO): ExpenseInput {
  if (!expense) {
    return { amount: 0, date: new Date(), description: "", category: "OTHER" };
  }
  return {
    amount: expense.amount,
    date: new Date(expense.date),
    description: expense.description,
    category: expense.category as ExpenseInput["category"],
  };
}

// The API's create/update handlers run the row through Prisma and hand back
// the raw row — Decimal serializes over JSON as a string, not a number, and
// the DTO the rest of the app expects is a specific narrower shape. Map here
// once, at the boundary, instead of trusting the raw response shape.
function toExpenseDTO(raw: {
  id: string;
  amount: unknown;
  category: string;
  description: string;
  date: string;
  source: string;
  receiptUrl?: string | null;
}): ExpenseDTO {
  return {
    id: raw.id,
    amount: Number(raw.amount),
    category: raw.category,
    description: raw.description,
    date: raw.date,
    source: raw.source,
    receiptUrl: raw.receiptUrl ?? undefined,
  };
}

export function ExpenseFormDialog({ trigger, expense, onSaved }: ExpenseFormDialogProps) {
  const isEditing = Boolean(expense);
  const [open, setOpen] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [ocrNote, setOcrNote] = useState<string | null>(null);
  const [categorySuggestion, setCategorySuggestion] =
    useState<CategorySuggestionState | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: defaultValuesFor(expense),
  });

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      // Re-seed the form each time the dialog opens, in case `expense`
      // changed since the last open (e.g. editing a different row).
      form.reset(defaultValuesFor(expense));
      setReceiptUrl(null);
      setOcrNote(null);
      setCategorySuggestion(null);
    }
  }

  // --- AI category auto-suggest --------------------------------------------
  // Fires after OCR extraction and again on manual description blur. Always
  // editable afterward via the category <Select> — this only pre-selects,
  // it never locks the field or blocks submission on failure.

  async function suggestCategory(description: string, amount?: number) {
    if (!description.trim() || isEditing) return;

    setSuggesting(true);
    try {
      const res = await fetch("/api/ai/category", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, amount }),
      });

      // Any failure here (429 rate limit, 500, network) should just skip
      // the suggestion silently — manual category selection still works.
      if (!res.ok) return;

      const data = (await res.json()) as CategorySuggestionState;
      if ((CATEGORIES as readonly string[]).includes(data.category)) {
        form.setValue("category", data.category as ExpenseInput["category"], {
          shouldValidate: true,
        });
        setCategorySuggestion(data);
      }
    } catch (err) {
      console.error("[AI_CATEGORY_SUGGEST_ERROR]", err);
    } finally {
      setSuggesting(false);
    }
  }

  // --- Receipt -> OCR -> prefill wiring -----------------------------------

  function handleExtracted(data: ParsedReceipt, url: string) {
    setReceiptUrl(url);

    const missing: string[] = [];
    if (data.amount !== null) {
      form.setValue("amount", data.amount, { shouldValidate: true });
    } else {
      missing.push("amount");
    }
    if (data.date) {
      form.setValue("date", new Date(data.date), { shouldValidate: true });
    } else {
      missing.push("date");
    }
    if (data.merchant) {
      form.setValue("description", data.merchant, { shouldValidate: true });
      suggestCategory(data.merchant, data.amount ?? undefined);
    } else {
      missing.push("merchant");
    }

    setOcrNote(
      missing.length > 0
        ? `Couldn't confidently read ${missing.join(", ")} — please double-check.`
        : "Fields pre-filled from your receipt. Please confirm before saving."
    );
  }

  function handleOcrFailed(url: string) {
    setReceiptUrl(url);
    setOcrNote("We couldn't read this receipt automatically. Please enter the details manually.");
  }

  function handleReceiptClear() {
    setReceiptUrl(null);
    setOcrNote(null);
  }

  // --- Submit ---------------------------------------------------------------

  async function onSubmit(values: ExpenseInput) {
    setSubmitting(true);
    try {
      const url = isEditing ? `/api/expense/${expense!.id}` : "/api/expense";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          receiptUrl: receiptUrl ?? values.receiptUrl,
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error ?? "Failed to save expense");
      }

      const raw = await res.json();
      const saved = toExpenseDTO(raw);

      onSaved(saved);
      setOpen(false);
    } catch (err) {
      console.error("[EXPENSE_SAVE_ERROR]", err);
      form.setError("root", {
        message: err instanceof Error ? err.message : "Failed to save expense",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Expense" : "Add Expense"}</DialogTitle>
        </DialogHeader>

        {!isEditing && (
          <>
            <ReceiptUpload
              onExtracted={handleExtracted}
              onOcrFailed={handleOcrFailed}
              onClear={handleReceiptClear}
              disabled={submitting}
            />
            {ocrNote && <p className="text-xs text-muted-foreground">{ocrNote}</p>}
          </>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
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

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      value={
                        field.value instanceof Date && !isNaN(field.value.getTime())
                          ? field.value.toISOString().slice(0, 10)
                          : ""
                      }
                      onChange={(e) =>
                        field.onChange(e.target.valueAsDate ?? new Date(e.target.value))
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. Coffee at Starbucks"
                      {...field}
                      onBlur={(e) => {
                        field.onBlur();
                        suggestCategory(e.target.value, form.getValues("amount"));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Category
                    {suggesting && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        Suggesting…
                      </span>
                    )}
                  </FormLabel>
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
                  {categorySuggestion && categorySuggestion.category === field.value && (
                    <p className="text-xs text-muted-foreground">
                      AI suggested — {Math.round(categorySuggestion.confidence * 100)}% confidence.
                      Change it if it is wrong.
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.formState.errors.root && (
              <p className="text-sm text-destructive">{form.formState.errors.root.message}</p>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Saving…" : isEditing ? "Save Changes" : "Save Expense"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}