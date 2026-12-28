import { NextResponse } from "next/server";

import { createAgentServerClient } from "../../../lib/desk-mind-agents/server";

import {
  validId,
  IndexError,
  MATCH_THRESHOLD, 
  EMBEDDING_MODEL,
} from "../../../lib/desk-mind-index/common";

import { embedTexts } from "../../../lib/desk-mind-index/embeddings";

import {
  CHAT_MODEL,
  MAX_QUESTION,
  CHAT_MATCH_THRESHOLD,
  prepareMatches,
  unavailable,
  type ServerAgent,
} from "../../../lib/desk-mind-chat/common";

import {
  ChatError,
  generateAnswer,
} from "../../../lib/desk-mind-chat/ollama";

function json(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

let busy = false;

async function readBody(
  request: Request
): Promise<Record<string, unknown>> {
  const limit = 4096;
  const length = request.headers.get("content-length");

  if (length && (!/^\d+$/.test(length) || Number(length) > limit)) {
    throw new ChatError(413, "Request is too large.");
  }

  if (!request.body) {
    throw new ChatError(400, "Request body is missing.");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });

  let bytes = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();

      if (done) break;

      bytes += value.byteLength;

      if (bytes > limit) {
        await reader.cancel().catch(() => undefined);
        throw new ChatError(413, "Request is too large.");
      }

      text += decoder.decode(value, { stream: true });
    }

    text += decoder.decode();
  } catch (error) {
    if (error instanceof ChatError) throw error;

    throw new ChatError(400, "Unable to read the request.");
  } finally {
    reader.releaseLock();
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ChatError(400, "Invalid JSON request.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ChatError(400, "Invalid request.");
  }

  return parsed as Record<string, unknown>;
}

export async function POST(request: Request) {
  let acquired = false;

  try {
    // Validate request origin
   // Validate request origin
// Validate request origin
// Validate request origin
const origin = request.headers.get("origin");

const allowedOrigins = [
  "https://deskmind-ai-2.onrender.com"
];

if (process.env.NODE_ENV === "development") {
  allowedOrigins.push("http://localhost:3000");
  allowedOrigins.push("http://127.0.0.1:3000");
}

if (!origin || !allowedOrigins.includes(origin)) {
  throw new ChatError(403, "Invalid request origin.");
}

    // Authentication
    const supabase = await createAgentServerClient();

    const { data: auth, error: authError } =
      await supabase.auth.getUser();

    if (authError || !auth.user) {
      throw new ChatError(401, "Please log in again.");
    }

    // Read request
    const body = await readBody(request);

    if (!validId(body.agentId)) {
      throw new ChatError(400, "Select an AI agent.");
    }

    if (
      typeof body.question !== "string" ||
      !body.question.trim() ||
      body.question.trim().length > MAX_QUESTION
    ) {
      throw new ChatError(
        400,
        "Enter a question of up to 600 characters."
      );
    }

    const question = body.question.trim();

    // Get selected AI agent
    const { data: agent, error: agentError } = await supabase
      .from("ai_agents")
      .select(
        "id,name,welcome_message,tone,brand_color,custom_instructions,enabled"
      )
      .eq("id", body.agentId)
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (agentError) {
      throw new ChatError(500, "Unable to load the agent.");
    }

    if (!agent || !agent.enabled) {
      throw new ChatError(404, "Active agent not found.");
    }

    // Greeting functionality
    if (/^(hi|hello|hey|namaste)[!.?\s]*$/i.test(question)) {
      return json({
        answer: agent.welcome_message,
        sources: [],
        grounded: false,
        model: CHAT_MODEL,
      });
    }

    // Prevent simultaneous local AI requests
    if (busy) {
      throw new ChatError(
        429,
        "Local AI is busy. Please try again shortly."
      );
    }

    busy = true;
    acquired = true;

    // Check indexed knowledge
    const { count, error: countError } = await supabase
      .from("ai_document_chunks")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("user_id", auth.user.id)
      .eq("agent_id", agent.id)
      .eq("embedding_model", EMBEDDING_MODEL);

    if (countError) {
      throw new ChatError(
        500,
        "Unable to check knowledge indexing."
      );
    }

    // DEBUG: Indexed chunks
    console.log("========== DESKMIND RAG DEBUG ==========");
    console.log("Indexed Chunks:", count);
    console.log("Embedding Model:", EMBEDDING_MODEL);
    console.log("Chat Model:", CHAT_MODEL);

    if (!count) {
      console.log("No indexed knowledge available.");

      return json({
        ...unavailable(),
        model: CHAT_MODEL,
      });
    }

    // Check search budget
    const budget = await supabase.rpc(
      "deskmind_reserve_embedding_budget",
      {
        p_action: "search",
        p_units: question.length,
      }
    );

    if (budget.error) {
      throw new ChatError(
        500,
        "Unable to check the search budget."
      );
    }

    if (budget.data !== true) {
      throw new ChatError(
        429,
        "Hourly search limit reached. Please try again later."
      );
    }

    // Generate local query embedding
    const [vector] = await embedTexts(
      [question],
      "query"
    );

    console.log("Vector Dimensions:", vector.length);

    // Calculate similarity threshold
    const threshold = Math.max(
      CHAT_MATCH_THRESHOLD,
      MATCH_THRESHOLD
    );

    // Search Supabase pgvector
    const found = await supabase.rpc(
      "deskmind_match_local_chunks",
      {
        p_agent_id: agent.id,
        p_query: JSON.stringify(vector),
        p_limit: 4,
        p_threshold: threshold,
      }
    );

    if (found.error) {
      throw new ChatError(
        500,
        "Knowledge search failed. Check the local embeddings migration."
      );
    }

    if (!Array.isArray(found.data)) {
      throw new ChatError(
        500,
        "Invalid knowledge search response."
      );
    }

    // Validate relevant knowledge
    const matches = prepareMatches(
      found.data,
      threshold
    );

    // DEBUG: Search results
    console.log(
  "RAG DEBUG: " +
    JSON.stringify({
      threshold,
      retrievedChunks: found.data.length,
      validMatches: matches.length,
      similarities: matches.map(
        (item) => item.similarity
      ),
    })
);

    // Generate AI answer
    const answer = await generateAnswer(
      agent as ServerAgent,
      question,
      matches
    );

    // DEBUG: Answer validation
    console.log("AI Answer Supported:", answer.grounded);
    console.log("Answer Sources:", answer.sources.length);
    console.log("========================================");

    return json({
      ...answer,
      model: CHAT_MODEL,
    });

  } catch (error) {
    if (
      error instanceof ChatError ||
      error instanceof IndexError
    ) {
      return json(
        { error: error.message },
        error.status
      );
    }

    console.error(
      "DeskMind chat request failed",
      error instanceof Error ? error.name : "unknown"
    );

    return json(
      {
        error: "Unable to answer. Check the server configuration.",
      },
      500
    );

  } finally {
    if (acquired) {
      busy = false;
    }
  }
}
