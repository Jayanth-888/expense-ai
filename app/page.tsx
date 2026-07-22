import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Temporary placeholder landing page — just here to prove the Next.js +
// Tailwind + shadcn/ui wiring compiles end to end. Replaced with the real
// marketing/login page in Week 1.
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>ExpenseAI</CardTitle>
          <CardDescription>
            Scaffold is up. Frontend, backend routes, Prisma schema, and
            shadcn/ui are wired together — features land week by week.
          </CardDescription>
        </CardHeader>
        <div className="px-6">
          <Button>It compiles 🎉</Button>
        </div>
      </Card>
    </main>
  );
}
