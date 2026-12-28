
import { NextResponse } from "next/server";
import { createAgentServerClient } from "../../../lib/desk-mind-agents/server";

import {
  IndexError,
  validId,
  splitText,
  MAX_QUERY_CHARS,
  MATCH_THRESHOLD,
} from "../../../lib/desk-mind-index/common";

import { embedTexts } from "../../../lib/desk-mind-index/embeddings";

function json(value: unknown, status = 200) {
  return NextResponse.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

// Validate live and local request origins
function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");

  const allowedOrigins = [
    "https://deskmind-ai-2.onrender.com",
  ];

  if (process.env.NODE_ENV === "development") {
    allowedOrigins.push("http://localhost:3000");
    allowedOrigins.push("http://127.0.0.1:3000");
  }

  if (!origin || !allowedOrigins.includes(origin)) {
    throw new IndexError(
      403,
      "Invalid request origin."
    );
  }
}

// Read and validate request body
async function readBody(
  request: Request
): Promise<Record<string, unknown>> {
  const limit = 8192;
  const length = request.headers.get("content-length");

  if (
    length &&
    (!/^\d+$/.test(length) || Number(length) > limit)
  ) {
    throw new IndexError(413, "Request is too large.");
  }

  if (!request.body) {
    throw new IndexError(400, "Request body is missing.");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", {
    fatal: true,
  });

  let bytes = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();

      if (done) break;

      bytes += value.byteLength;

      if (bytes > limit) {
        await reader.cancel().catch(() => undefined);

        throw new IndexError(
          413,
          "Request is too large."
        );
      }

      text += decoder.decode(value, {
        stream: true,
      });
    }

    text += decoder.decode();
  } catch (error) {
    if (error instanceof IndexError) throw error;

    throw new IndexError(
      400,
      "Unable to read the request."
    );
  } finally {
    reader.releaseLock();
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new IndexError(
      400,
      "Invalid JSON request."
    );
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new IndexError(400, "Invalid request.");
  }

  return parsed as Record<string, unknown>;
}

// Knowledge indexing API
export async function POST(request: Request) {
  try {
    // Validate request origin
    requireSameOrigin(request);

    // Authenticate user
    const supabase = await createAgentServerClient();

    const { data: auth, error: authError } =
      await supabase.auth.getUser();

    if (authError || !auth.user) {
      throw new IndexError(
        401,
        "Please log in again."
      );
    }

    const userId = auth.user.id;
    const body = await readBody(request);

    // Preview or index document
    if (
      body.action === "preview" ||
      body.action === "index"
    ) {
      if (!validId(body.documentId)) {
        throw new IndexError(
          400,
          "Invalid document ID."
        );
      }

      const { data: doc, error } = await supabase
        .from("ai_knowledge_documents")
        .select("id,agent_id,extracted_text")
        .eq("id", body.documentId)
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        throw new IndexError(
          500,
          "Unable to read the document."
        );
      }

      if (!doc) {
        throw new IndexError(
          404,
          "Document not found."
        );
      }

      // Split extracted text into chunks
      const chunks = splitText(doc.extracted_text);

      // Return preview without embedding generation
      if (body.action === "preview") {
        return json({
          count: chunks.length,
          chunks: chunks.slice(0, 3),
        });
      }

      // Check indexing quota
      const units = chunks.reduce(
        (sum, chunk) => sum + chunk.length,
        0
      );

      const budget = await supabase.rpc(
        "deskmind_reserve_embedding_budget",
        {
          p_action: "index",
          p_units: units,
        }
      );

      if (budget.error) {
        throw new IndexError(
          500,
          "Index quota check failed. Check the SQL migration."
        );
      }

      if (budget.data !== true) {
        throw new IndexError(
          429,
          "Hourly indexing limit reached. Try later or use a smaller document."
        );
      }

      // Generate document embeddings
      const vectors = await embedTexts(
        chunks,
        "document"
      );

      // Store embedding vectors
      const indexed = await supabase.rpc(
        "deskmind_replace_local_chunks",
        {
          p_document_id: doc.id,
          p_chunks: chunks.map((content, i) => ({
            content,
            embedding: vectors[i],
          })),
        }
      );

      if (
        indexed.error ||
        typeof indexed.data !== "number" ||
        indexed.data !== chunks.length
      ) {
        throw new IndexError(
          500,
          "Unable to save the complete embedding index. Check the SQL migration."
        );
      }

      return json({
        documentId: doc.id,
        count: indexed.data,
        indexedAt: new Date().toISOString(),
      });
    }

    // Semantic knowledge search
    if (body.action === "search") {
      if (!validId(body.agentId)) {
        throw new IndexError(
          400,
          "Select an AI agent."
        );
      }

      if (
        typeof body.query !== "string" ||
        !body.query.trim() ||
        body.query.trim().length > MAX_QUERY_CHARS
      ) {
        throw new IndexError(
          400,
          "Enter a question of up to 600 characters."
        );
      }

      const query = body.query.trim();

      // Verify agent ownership
      const { data: agent, error: agentError } =
        await supabase
          .from("ai_agents")
          .select("id")
          .eq("id", body.agentId)
          .eq("user_id", userId)
          .maybeSingle();

      if (agentError) {
        throw new IndexError(
          500,
          "Unable to verify the selected agent."
        );
      }

      if (!agent) {
        throw new IndexError(
          404,
          "Agent not found."
        );
      }

      // Check indexed documents
      const { count, error: countError } =
        await supabase
          .from("ai_document_chunks")
          .select("id", {
            count: "exact",
            head: true,
          })
          .eq("user_id", userId)
          .eq("agent_id", agent.id);

      if (countError) {
        throw new IndexError(
          500,
          "Unable to check indexed documents."
        );
      }

      if (!count) {
        throw new IndexError(
          422,
          "Index at least one document for this agent first."
        );
      }

      // Check search quota
      const budget = await supabase.rpc(
        "deskmind_reserve_embedding_budget",
        {
          p_action: "search",
          p_units: query.length,
        }
      );

      if (budget.error) {
        throw new IndexError(
          500,
          "Search quota check failed."
        );
      }

      if (budget.data !== true) {
        throw new IndexError(
          429,
          "Hourly search limit reached. Try again later."
        );
      }

      // Generate query embedding
      const [vector] = await embedTexts(
        [query],
        "query"
      );

      // Search matching vector chunks
      const matches = await supabase.rpc(
        "deskmind_match_local_chunks",
        {
          p_agent_id: agent.id,
          p_query: JSON.stringify(vector),
          p_limit: 5,
          p_threshold: MATCH_THRESHOLD,
        }
      );

      if (matches.error) {
        throw new IndexError(
          500,
          "Vector search failed. Check the pgvector migration."
        );
      }

      return json({
        matches: matches.data ?? [],
      });
    }

    throw new IndexError(
      400,
      "Unsupported index action."
    );
  } catch (error) {
    if (error instanceof IndexError) {
      return json(
        { error: error.message },
        error.status
      );
    }

    console.error(
      "DeskMind indexing request failed",
      error instanceof Error
        ? error.name
        : "unknown"
    );

    return json(
      {
        error:
          "Indexing request failed. Check the server and database configuration.",
      },
      500
    );
  }
}
