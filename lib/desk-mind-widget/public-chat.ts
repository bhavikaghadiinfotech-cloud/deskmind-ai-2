
import "server-only";

import { createPublicServerClient } from "./public-server";

import {
  MATCH_THRESHOLD,
} from "../desk-mind-index/common";

import { embedTexts } from "../desk-mind-index/embeddings";

import {
  CHAT_MODEL,
  CHAT_MATCH_THRESHOLD,
  MAX_QUESTION,
  prepareMatches,
  unavailable,
  type ServerAgent,
} from "../desk-mind-chat/common";

import {
  ChatError,
  generateAnswer,
} from "../desk-mind-chat/ollama";

import { isValidAgentId } from "./security";

export async function generatePublicAnswer(
  agentId: string,
  input: string
) {
  if (!isValidAgentId(agentId)) {
    throw new ChatError(400, "Invalid agent ID.");
  }

  const question = input.trim();

  if (!question || question.length > MAX_QUESTION) {
    throw new ChatError(400, "Invalid question.");
  }

  const supabase = createPublicServerClient();

  const { data: agent, error: agentError } =
    await supabase
      .from("ai_agents")
      .select(
        "id,name,welcome_message,tone,brand_color,custom_instructions,enabled,public_enabled"
      )
      .eq("id", agentId)
      .eq("enabled", true)
      .eq("public_enabled", true)
      .maybeSingle();

  if (agentError) {
    throw new ChatError(500, "Unable to load agent.");
  }

  if (!agent) {
    throw new ChatError(404, "Agent unavailable.");
  }

  if (/^(hi|hello|hey|namaste)[!.?\s]*$/i.test(question)) {
    return {
      answer: agent.welcome_message,
      model: CHAT_MODEL,
    };
  }

  const [vector] = await embedTexts(
    [question],
    "query"
  );

  const threshold = Math.max(
    CHAT_MATCH_THRESHOLD,
    MATCH_THRESHOLD
  );

  const { data, error } = await supabase.rpc(
    "deskmind_match_public_chunks",
    {
      p_agent_id: agent.id,
      p_query: JSON.stringify(vector),
      p_limit: 4,
      p_threshold: threshold,
    }
  );

  if (error || !Array.isArray(data)) {
    throw new ChatError(
      500,
      "Knowledge search failed."
    );
  }

  const matches = prepareMatches(data, threshold);

  if (!matches.length) {
    return {
      answer: unavailable().answer,
      model: CHAT_MODEL,
    };
  }

  const result = await generateAnswer(
    agent as ServerAgent,
    question,
    matches
  );

  return {
    answer: result.answer,
    model: CHAT_MODEL,
  };
}
