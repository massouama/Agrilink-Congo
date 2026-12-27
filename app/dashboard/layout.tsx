import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/dashboard/nav";
import { DashboardHeader } from "@/components/dashboard/header";
import { auth } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/login");
  }

  return (
    <div className="min-h-screen">
      <DashboardHeader session={session} />
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col clay w-60 self-start sticky top-20 m-4 mr-0 px-4 py-6">
          <DashboardNav />
        </aside>

        {/* Main content */}
        <main className="flex-1 p-6 lg:p-8 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
