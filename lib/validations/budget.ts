import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";

export const budgetSchema = z.object({
  category: z.enum(CATEGORIES, { message: "Choose a category" }),
  monthlyLimit: z
    .number({ message: "Limit must be a number" })
    .positive("Limit must be greater than 0")
    .max(100_000_000, "That limit looks off — double check it"),
});
export type BudgetInput = z.infer<typeof budgetSchema>;