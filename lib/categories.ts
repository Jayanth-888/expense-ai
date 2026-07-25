export const CATEGORIES = [
  "FOOD", "TRANSPORT", "SHOPPING", "ENTERTAINMENT", "BILLS",
  "HEALTH", "EDUCATION", "TRAVEL", "GROCERIES", "OTHER",
] as const;

export type CategoryValue = (typeof CATEGORIES)[number];

const LABELS: Record<CategoryValue, string> = {
  FOOD: "Food", TRANSPORT: "Transport", SHOPPING: "Shopping",
  ENTERTAINMENT: "Entertainment", BILLS: "Bills", HEALTH: "Health",
  EDUCATION: "Education", TRAVEL: "Travel", GROCERIES: "Groceries", OTHER: "Other",
};

export function categoryLabel(category: string): string {
  return LABELS[category as CategoryValue] ?? category;
}