import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createAgentServerClient } from "../../lib/desk-mind-agents/server";
import type {
  Agent,
  IndexedDocument,
} from "../../lib/desk-mind-index/common";
import IndexClient from "./index-client";

async function Content() {
  // Fix Next.js Date.now() prerendering error
  await connection();

  const supabase = await createAgentServerClient();

  const { data: auth, error: authError } =
    await supabase.auth.getUser();

  if (authError || !auth.user) {
    redirect("/login");
  }

  const userId = auth.user.id;

  const [agents, docs, counts] = await Promise.all([
    supabase
      .from("ai_agents")
      .select("id,name")
      .eq("user_id", userId)
      .order("name"),

    supabase
      .from("ai_knowledge_documents")
      .select("id,agent_id,file_name,char_count")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),

    supabase.rpc("deskmind_local_index_summary")
  ]);

  if (agents.error || docs.error || counts.error) {
    return (
      <section className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-white p-6">
        <h1 className="font-bold">
          Unable to load knowledge indexing
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Check the existing knowledge base tables and
          run the pgvector migration once.
        </p>

        <Link
          href="/knowledge-base"
          className="mt-4 inline-block text-sm font-semibold text-[#6750e8]"
        >
          Back to knowledge base
        </Link>
      </section>
    );
  }

  const summaries = new Map<
    string,
    {
      chunk_count: number;
      indexed_at: string | null;
    }
  >();

  for (const row of counts.data ?? []) {
    summaries.set(row.document_id, {
      chunk_count: Number(row.chunk_count),
      indexed_at: row.indexed_at,
    });
  }

  const initialDocuments: IndexedDocument[] = (
    docs.data ?? []
  ).map((doc) => ({
    ...doc,
    ...(summaries.get(doc.id) ?? {
      chunk_count: 0,
      indexed_at: null,
    }),
  }));

  return (
    <IndexClient
      agents={(agents.data ?? []) as Agent[]}
      initialDocuments={initialDocuments}
    />
  );
}

export default function KnowledgeIndexPage() {
  return (
    <main className="min-h-screen bg-[#f5f6fa] px-4 py-8 text-[#192235] sm:px-7 lg:px-10">
      <Suspense
        fallback={
          <p
            role="status"
            className="mx-auto max-w-7xl text-sm text-slate-600"
          >
            Loading knowledge indexing…
          </p>
        }
      >
        <Content />
      </Suspense>
    </main>
  );
}