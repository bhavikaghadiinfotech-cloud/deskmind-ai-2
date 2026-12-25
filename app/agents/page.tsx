import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createAgentServerClient } from "../../lib/desk-mind-agents/server";
import { AGENT_COLUMNS, type Agent } from "../../lib/desk-mind-agents/validation";
import AgentsClient from "./agents-client";
import { connection } from "next/server";

async function AgentContent() {
  await connection();
  const supabase = await createAgentServerClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const { data, error } = await supabase
    .from("ai_agents")
    .select(AGENT_COLUMNS)
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-white p-6 text-slate-900">
        <h1 className="text-xl font-bold">Unable to load AI agents</h1>
        <p className="mt-2 text-sm text-slate-600">
          Check the Supabase connection and make sure the AI agents SQL migration was applied.
        </p>
        <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-[#6750e8]">
          <a href="/agents">Try again</a>
          <Link href="/dashboard">Back to dashboard</Link>
        </div>
      </div>
    );
  }

  return <AgentsClient initialAgents={(data ?? []) as Agent[]} />;
}

export default function AgentsPage() {
  return (
    <main className="min-h-screen bg-[#f5f6fa] px-4 py-8 text-[#192235] sm:px-7 lg:px-10">
      <Suspense fallback={<p role="status" className="mx-auto max-w-7xl text-sm text-slate-600">Loading AI agents…</p>}>
        <AgentContent />
      </Suspense>
    </main>
  );
}
