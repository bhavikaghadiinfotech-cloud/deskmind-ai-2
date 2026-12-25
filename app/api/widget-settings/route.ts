
import { NextRequest, NextResponse } from "next/server";

import { createAgentServerClient } from "../../../lib/desk-mind-agents/server";

import {
  isValidAgentId,
  normalizeOrigin,
} from "../../../lib/desk-mind-widget/security";

export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");

    if (origin !== new URL(request.url).origin) {
      return json({ error: "Invalid request origin." }, 403);
    }

    const supabase = await createAgentServerClient();

    const {
      data: auth,
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !auth.user) {
      return json({ error: "Unauthorized." }, 401);
    }

    const body = await request.json();

    if (!body || typeof body !== "object") {
      return json({ error: "Invalid request." }, 400);
    }

    const {
      agentId,
      publicEnabled,
      allowedDomains,
    } = body;

    if (!isValidAgentId(agentId)) {
      return json({ error: "Invalid agent ID." }, 400);
    }

    if (typeof publicEnabled !== "boolean") {
      return json({ error: "Invalid publishing status." }, 400);
    }

    if (
      !Array.isArray(allowedDomains) ||
      allowedDomains.length > 20
    ) {
      return json({ error: "Maximum 20 domains allowed." }, 400);
    }

    const domains: string[] = [];

    for (const domain of allowedDomains) {
      if (
        typeof domain !== "string" ||
        domain.length > 2048
      ) {
        return json({ error: "Invalid domain." }, 400);
      }

      const normalized = normalizeOrigin(domain);

      if (!normalized) {
        return json(
          { error: "Invalid website URL: " + domain },
          400
        );
      }

      if (!domains.includes(normalized)) {
        domains.push(normalized);
      }
    }

    if (publicEnabled && domains.length === 0) {
      return json(
        { error: "Add at least one allowed website." },
        400
      );
    }

    // Publishing remains disabled until security testing
    // and document privacy verification are complete.
    if (publicEnabled) {
      return json(
        { error: "Public publishing is not available yet." },
        403
      );
    }

    const { data, error } = await supabase
      .from("ai_agents")
      .update({
        public_enabled: publicEnabled,
        allowed_domains: domains,
      })
      .eq("id", agentId)
      .eq("user_id", auth.user.id)
      .select("id,public_enabled,allowed_domains")
      .maybeSingle();

    if (error) {
      return json(
        { error: "Unable to save widget settings." },
        500
      );
    }

    if (!data) {
      return json({ error: "Agent not found." }, 404);
    }

    return json({
      success: true,
      agent: data,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return json({ error: "Invalid JSON request." }, 400);
    }

    return json(
      { error: "Unable to process request." },
      500
    );
  }
}
