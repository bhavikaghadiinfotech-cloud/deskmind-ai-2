
import { NextResponse } from "next/server";
import { isValidAgentId } from "../../../../lib/desk-mind-widget/security";
import { MAX_QUESTION } from "../../../../lib/desk-mind-chat/common";
import { verifyWidgetSession } from "../../../../lib/desk-mind-widget/session";
import { createPublicServerClient } from "../../../../lib/desk-mind-widget/public-server";
import { generatePublicAnswer } from "../../../../lib/desk-mind-widget/public-chat";
import { ChatError } from "../../../../lib/desk-mind-chat/ollama";
import { IndexError } from "../../../../lib/desk-mind-index/common";

export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");

    if (origin !== new URL(request.url).origin) {
      return json({ error: "Invalid origin." }, 403);
    }

    const reader = request.body?.getReader();

    if (!reader) {
      return json({ error: "Missing request body." }, 400);
    }

    const decoder = new TextDecoder();
    let size = 0;
    let text = "";

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        size += value.byteLength;

        if (size > 4096) {
          await reader.cancel();
          return json({ error: "Request too large." }, 413);
        }

        text += decoder.decode(value, { stream: true });
      }

      text += decoder.decode();
    } finally {
      reader.releaseLock();
    }

    const body = JSON.parse(text);

    if (!body || !isValidAgentId(body.agentId)) {
      return json({ error: "Invalid agent ID." }, 400);
    }

    if (
      typeof body.question !== "string" ||
      !body.question.trim() ||
      body.question.trim().length > MAX_QUESTION
    ) {
      return json({ error: "Invalid question." }, 400);
    }

   
const token = body.sessionToken;

if (
  typeof token !== "string" ||
  !verifyWidgetSession(token, body.agentId)
) {
  return json(
    { error: "Invalid or expired widget session." },
    401
  );
}

const supabase = createPublicServerClient();

const { data: allowed, error: limitError } =
  await supabase.rpc(
    "deskmind_public_chat_rate_limit",
    {
      p_agent_id: body.agentId,
    }
  );

if (limitError) {
  return json(
    { error: "Unable to verify request limit." },
    503
  );
}

if (allowed !== true) {
  return json(
    { error: "Agent unavailable or request limit reached." },
    429
  );
}

const result = await generatePublicAnswer(
  body.agentId,
  body.question
);

return json(result);


  } catch (error) {
  if (error instanceof SyntaxError) {
    return json({ error: "Invalid JSON request." }, 400);
  }

  if (
    error instanceof ChatError ||
    error instanceof IndexError
  ) {
    return json(
      { error: error.message },
      error.status
    );
  }

  return json(
    { error: "Unable to process chat request." },
    500
  );
}
}
