export type ExpenseDTO = {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string; // ISO string
  source: string;
  receiptUrl?: string;
};