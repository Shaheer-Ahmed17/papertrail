import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import DocumentEditor from "@/components/documents/document-editor";

function EditorLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f4f1] text-slate-500">
      Loading your document...
    </main>
  );
}

async function DocumentContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection(); // opt out of prerendering: this runs per request
  const { id } = await params;
  const { user } = await getUser();

  if (!user) redirect("/login");

  return <DocumentEditor id={id} />;
}

export default function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<EditorLoading />}>
      <DocumentContent params={params} />
    </Suspense>
  );
}