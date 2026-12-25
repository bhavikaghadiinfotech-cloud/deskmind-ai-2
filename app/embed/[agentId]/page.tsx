
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import EmbedChat from "./embed-chat";

import { createPublicServerClient } from "../../../lib/desk-mind-widget/public-server";

import {
  isValidAgentId,
  normalizeOrigin,
} from "../../../lib/desk-mind-widget/security";

import { createWidgetSession } from "../../../lib/desk-mind-widget/session";

type PageProps = {
  params: Promise<{
    agentId: string;
  }>;
};

async function EmbedContent({ params }: PageProps) {
  await connection();

  const { agentId } = await params;

  if (!isValidAgentId(agentId)) {
    notFound();
  }

  const supabase = createPublicServerClient();

  const { data: agent, error } = await supabase
    .from("ai_agents")
    .select(
      "id, name, welcome_message, brand_color, allowed_domains"
    )
    .eq("id", agentId)
    .eq("enabled", true)
    .eq("public_enabled", true)
    .maybeSingle();

  if (error || !agent) {
    notFound();
  }

  const allowedDomains = Array.isArray(agent.allowed_domains)
    ? agent.allowed_domains.filter(
        (domain: unknown) =>
          typeof domain === "string" &&
          Boolean(normalizeOrigin(domain))
      )
    : [];

  if (allowedDomains.length === 0) {
    notFound();
  }

  const sessionToken = createWidgetSession(agent.id);

  return (
    <EmbedChat
      agent={{
        id: agent.id,
        name: agent.name,
        welcome_message:
          agent.welcome_message || "Hello! How can I help you?",
        brand_color: agent.brand_color || "#7c3aed",
      }}
      sessionToken={sessionToken}
    />
  );
}

export default function EmbedPage({ params }: PageProps) {
  return (
    <Suspense fallback={null}>
      <EmbedContent params={params} />
    </Suspense>
  );
}
