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
      <details className="bg-green-900 px-4 text-white lg:hidden">
        <summary className="cursor-pointer py-3 font-semibold">Menu</summary>
        <div className="pb-4">
          <DashboardNav />
        </div>
      </details>
      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 flex-shrink-0 overflow-y-auto bg-green-900 px-3 py-6 lg:block">
          <DashboardNav />
        </aside>
        <main className="min-w-0 max-w-6xl flex-1 p-4 sm:p-6 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
