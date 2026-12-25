
import { NextRequest, NextResponse } from "next/server";

import { createPublicServerClient } from "./lib/desk-mind-widget/public-server";

import {
  isValidAgentId,
  buildFrameAncestors,
} from "./lib/desk-mind-widget/security";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const agentId = pathname.split("/")[2];

  const response = NextResponse.next();

  response.headers.set(
    "Content-Security-Policy",
    "frame-ancestors 'none';"
  );

  response.headers.set(
    "Cache-Control",
    "private, no-store"
  );

  if (!agentId || !isValidAgentId(agentId)) {
    return response;
  }

  try {
    const supabase = createPublicServerClient();

    const { data: agent, error } = await supabase
      .from("ai_agents")
      .select("id, enabled, public_enabled, allowed_domains")
      .eq("id", agentId)
      .eq("enabled", true)
      .eq("public_enabled", true)
      .maybeSingle();

    if (error || !agent) {
      return response;
    }

    const allowedDomains = Array.isArray(agent.allowed_domains)
      ? agent.allowed_domains
      : [];

    response.headers.set(
      "Content-Security-Policy",
      buildFrameAncestors(allowedDomains)
    );

    return response;
  } catch {
    return response;
  }
}

export const config = {
  matcher: ["/embed/:path*"],
};