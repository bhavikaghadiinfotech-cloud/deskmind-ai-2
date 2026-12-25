
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";

import { createAgentServerClient } from "../../lib/desk-mind-agents/server";
import WidgetPreview from "./widget-preview";
import type { WidgetAgent } from "../../lib/desk-mind-widget/preview";

async function Content() {
  // Wait for an incoming request before rendering.
  await connection();

  const supabase = await createAgentServerClient();

  const {
    data: auth,
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !auth.user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("ai_agents")
    .select("id,name,welcome_message,brand_color,public_enabled,allowed_domains")
    .eq("user_id", auth.user.id)
    .eq("enabled", true)
    .order("name");

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border bg-white p-5"
      >
        Unable to load agents.{" "}
        <Link href="/agents" className="underline">
          Back to agents
        </Link>
      </div>
    );
  }

  return (
    <WidgetPreview
      agents={(data ?? []) as WidgetAgent[]}
    />
  );
}

export default function WidgetPage() {
  return (
    <main className="min-h-screen bg-[#f5f6fa] px-4 py-8 text-[#192235] sm:px-8">
      <Suspense
        fallback={
          <p role="status">
            Loading widget preview…
          </p>
        }
      >
        <Content />
      </Suspense>
    </main>
  );
}
