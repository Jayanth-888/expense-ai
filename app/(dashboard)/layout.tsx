import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/layout/sign-out-button";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Belt and suspenders: middleware.ts already redirects unauthenticated
  // requests before they get here, but every route that reads/writes user
  // data should check the session itself too.
  const session = await auth();

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <span className="font-semibold">ExpenseAI</span>
        <div className="flex items-center gap-4">
          <span className="text-muted-foreground text-sm">
            {session?.user?.name ?? session?.user?.email}
          </span>
          <SignOutButton />
        </div>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}