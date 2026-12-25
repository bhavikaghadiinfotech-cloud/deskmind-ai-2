import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";

import { createAgentServerClient } from "../../lib/desk-mind-agents/server";
import type { ChatAgent } from "../../lib/desk-mind-chat/common";
import ChatClient from "./chat-client";

async function Content() {
  await connection();

  const supabase = await createAgentServerClient();

  const { data: auth, error: authError } =
    await supabase.auth.getUser();

  if (authError || !auth.user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("ai_agents")
    .select("id,name,welcome_message,tone,brand_color")
    .eq("user_id", auth.user.id)
    .eq("enabled", true)
    .order("name", { ascending: true });

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <p>Unable to load AI agents.</p>

        <Link
          href="/agents"
          className="mt-4 inline-block text-blue-600 hover:underline"
        >
          Back to AI agents
        </Link>
      </div>
    );
  }

  return <ChatClient agents={(data ?? []) as ChatAgent[]} />;
}

export default function AgentChatPage() {
  return (
    <main className="min-h-screen bg-[#f5f6fa] px-4 py-8 text-[#192235] sm:px-8">
      <Suspense
        fallback={<p role="status">Loading chat playground…</p>}
      >
        <Content />
      </Suspense>
    </main>
  );
}