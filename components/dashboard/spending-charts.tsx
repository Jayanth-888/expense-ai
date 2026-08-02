"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { categoryLabel } from "@/lib/categories";
import type { DashboardData } from "@/lib/dashboard";

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

const PIE_COLORS = [
  "#6366f1", "#f97316", "#22c55e", "#ec4899", "#06b6d4",
  "#eab308", "#8b5cf6", "#ef4444", "#14b8a6", "#64748b",
];

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "short" });
}

export function SpendingCharts({ data }: { data: DashboardData }) {
  // Notify once per mount, not on every render — a real production
  // version would dedupe this across page loads too (e.g. localStorage
  // flag per category+month), but that's outside this pass's scope.
  useEffect(() => {
    const overBudget = data.budgetVsActual.filter((b) => b.spent > b.limit);
    for (const b of overBudget) {
      toast.warning(`You're over budget on ${categoryLabel(b.category)}`, {
        description: `Spent ${currency.format(b.spent)} of a ${currency.format(b.limit)} limit this month.`,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pieData = data.spendByCategory.map((s) => ({
    name: categoryLabel(s.category),
    value: s.total,
  }));

  const trendData = data.trend.map((t) => ({
    month: monthLabel(t.month),
    total: t.total,
  }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Spend by category */}
      <div className="rounded-md border p-4">
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Spend by category — this month
        </h2>
        {pieData.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No expenses this month yet.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} label>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => currency.format(Number(value))} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* 6-month trend */}
      <div className="rounded-md border p-4">
        <h2 className="mb-2 text-sm font-medium text-muted-foreground">
          Spending trend — last 6 months
        </h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={trendData}>
            <XAxis dataKey="month" fontSize={12} />
            <YAxis fontSize={12} />
            <Tooltip formatter={(value) => currency.format(Number(value))} />
            <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Budget vs actual */}
      <div className="rounded-md border p-4 lg:col-span-2">
        <h2 className="mb-4 text-sm font-medium text-muted-foreground">
          Budget usage — this month
        </h2>
        {data.budgetVsActual.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No budgets set yet.{" "}
            <a href="/budgets" className="underline">
              Set one
            </a>{" "}
            to track spend against a limit.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {data.budgetVsActual.map((b) => {
              const pct = b.limit > 0 ? Math.min(100, (b.spent / b.limit) * 100) : 0;
              const overBudget = b.spent > b.limit;
              const nearBudget = !overBudget && pct >= 80;

              const barColor = overBudget
                ? "bg-destructive"
                : nearBudget
                  ? "bg-amber-500"
                  : "bg-primary";

              return (
                <div key={b.category}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium">{categoryLabel(b.category)}</span>
                    <span
                      className={
                        overBudget
                          ? "font-medium text-destructive"
                          : nearBudget
                            ? "font-medium text-amber-600"
                            : "text-muted-foreground"
                      }
                    >
                      {currency.format(b.spent)} / {currency.format(b.limit)}
                      {overBudget && " — over budget"}
                      {nearBudget && " — near limit"}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}