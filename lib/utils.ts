import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Standard shadcn/ui helper: clsx() builds a conditional className string,
// twMerge() then resolves conflicting Tailwind classes (e.g. "p-2 p-4" -> "p-4")
// so later classes correctly override earlier ones instead of both applying.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
