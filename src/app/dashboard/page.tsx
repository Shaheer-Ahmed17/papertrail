
import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/documents/dashboard-client";
import LogoutButton from "@/components/layout/logout-button";

function DashboardLoading() {
  return (
    <main className="min-h-screen bg-[#f7f7f5]">
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Papertrail
        </h1>
        <p className="text-sm text-slate-500">Your workspace</p>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-20 text-center text-slate-500">
        Loading your workspace...
      </div>
    </main>
  );
}

async function DashboardContent() {
  await io();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-[#f7f7f5]">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Papertrail
          </h1>
          <p className="text-sm text-slate-500">Your workspace</p>
        </div>

        <LogoutButton />
      </header>

      <DashboardClient />
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  );
}
