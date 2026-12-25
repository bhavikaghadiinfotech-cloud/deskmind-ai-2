import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createAgentServerClient } from "../../lib/desk-mind-agents/server";

import {
  DOCUMENT_COLUMNS,
  type AgentChoice,
  type KnowledgeDocument,
} from "../../lib/desk-mind-knowledge/common";

import KnowledgeClient from "./knowledge-client";

async function Content() {
  // Fix Next.js prerendering error
  await connection();

  // Initialize Supabase
  const supabase = await createAgentServerClient();

  // Check authentication
  const { data: auth, error: authError } =
    await supabase.auth.getUser();

  if (authError || !auth.user) {
    redirect("/login");
  }

  // Fetch AI agents and knowledge documents
  const [agents, documents] = await Promise.all([
    supabase
      .from("ai_agents")
      .select("id,name")
      .eq("user_id", auth.user.id)
      .order("name"),

    supabase
      .from("ai_knowledge_documents")
      .select(DOCUMENT_COLUMNS)
      .eq("user_id", auth.user.id)
      .order("created_at", {
        ascending: false,
      }),
  ]);

  // Handle database errors
  if (agents.error || documents.error) {
    return (
      <section className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-white p-6">
        <h1 className="font-bold">
          Unable to load knowledge base
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Check the Supabase connection and apply the
          knowledge base migration.
        </p>

        <div className="mt-4 flex gap-4 text-sm font-semibold text-[#6750e8]">
          <Link href="/knowledge-base">
            Try again
          </Link>

          <Link href="/dashboard">
            Back to dashboard
          </Link>
        </div>
      </section>
    );
  }

  // Render knowledge base client
  return (
    <KnowledgeClient
      agents={(agents.data ?? []) as AgentChoice[]}
      initialDocuments={
        (documents.data ?? []) as KnowledgeDocument[]
      }
    />
  );
}

export default function KnowledgeBasePage() {
  return (
    <main className="min-h-screen bg-[#f5f6fa] px-4 py-8 text-[#192235] sm:px-7 lg:px-10">
      <Suspense
        fallback={
          <p
            role="status"
            className="mx-auto max-w-7xl text-sm text-slate-600"
          >
            Loading knowledge base…
          </p>
        }
      >
        <Content />
      </Suspense>
    </main>
  );
}