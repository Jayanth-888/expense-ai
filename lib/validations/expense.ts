import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";

export const expenseSchema = z.object({
  amount: z.number({ message: "Amount must be a number" })
    .positive("Amount must be greater than 0")
    .max(100_000_000, "That amount looks off — double check it"),
  category: z.enum(CATEGORIES, { message: "Choose a category" }),
  description: z.string().min(1, "Description is required").max(200, "Keep it under 200 characters"),
  date: z.date({ message: "Enter a valid date" }),
  // Optional: set by the receipt-upload flow once a Cloudinary upload
  // succeeds. Manual entries (no receipt) simply omit it.
  receiptUrl: z.string().url("That doesn't look like a valid URL").optional(),
});
export type ExpenseInput = z.infer<typeof expenseSchema>;

export const updateExpenseSchema = expenseSchema.partial();
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;

// Server-only: request bodies are JSON, so Dates arrive as strings.
export const expenseRequestSchema = expenseSchema.extend({
  date: z.coerce.date({ message: "Enter a valid date" }),
});
export const updateExpenseRequestSchema = updateExpenseSchema.extend({
  date: z.coerce.date({ message: "Enter a valid date" }).optional(),
});