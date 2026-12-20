import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import DashboardClient from "@/components/documents/dashboard-client";
import LogoutButton from "@/components/layout/logout-button";

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm">
        P
      </div>
      <div className="leading-tight">
        <p className="font-semibold tracking-tight text-slate-900">Papertrail</p>
        <p className="text-xs text-slate-500">Your workspace</p>
      </div>
    </div>
  );
}

async function DashboardContent() {
  await connection();
  const { user } = await getUser();
  if (!user) redirect("/login");

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Logo />
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-500 sm:block">{user.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <DashboardClient />
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#f6f5f1]">
      <Suspense
        fallback={
          <div className="grid min-h-screen place-items-center text-sm text-slate-500">
            Loading your workspace...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}