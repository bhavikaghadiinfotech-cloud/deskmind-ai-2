"use server";

import { createAgentServerClient } from "../../lib/desk-mind-agents/server";
import {
  AGENT_COLUMNS,
  validateAgent,
  validAgentId,
  type Agent,
  type AgentResult,
  type DeleteResult,
} from "../../lib/desk-mind-agents/validation";

const LOGIN_REQUIRED = "Your session has expired. Please log in again.";
const SAVE_FAILED = "Could not save the agent. Please try again.";
const DELETE_FAILED = "Could not delete the agent. Please try again.";

async function authenticatedClient() {
  const supabase = await createAgentServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { supabase, user: data.user };
}

export async function createAgent(input: unknown): Promise<AgentResult> {
  const checked = validateAgent(input);
  if (!checked.ok) return checked;
  try {
    const session = await authenticatedClient();
    if (!session) return { ok: false, message: LOGIN_REQUIRED };
    const { data, error } = await session.supabase
      .from("ai_agents")
      .insert(checked.value)
      .select(AGENT_COLUMNS)
      .single();
    if (error || !data) return { ok: false, message: SAVE_FAILED };
    return { ok: true, agent: data as Agent };
  } catch {
    return { ok: false, message: SAVE_FAILED };
  }
}

export async function updateAgent(id: string, input: unknown): Promise<AgentResult> {
  if (!validAgentId(id)) return { ok: false, message: "Invalid agent ID." };
  const checked = validateAgent(input);
  if (!checked.ok) return checked;
  try {
    const session = await authenticatedClient();
    if (!session) return { ok: false, message: LOGIN_REQUIRED };
    const { data, error } = await session.supabase
      .from("ai_agents")
      .update(checked.value)
      .eq("id", id)
      .eq("user_id", session.user.id)
      .select(AGENT_COLUMNS)
      .maybeSingle();
    if (error) return { ok: false, message: SAVE_FAILED };
    if (!data) return { ok: false, message: "Agent not found or access denied." };
    return { ok: true, agent: data as Agent };
  } catch {
    return { ok: false, message: SAVE_FAILED };
  }
}

export async function deleteAgent(id: string): Promise<DeleteResult> {
  if (!validAgentId(id)) return { ok: false, message: "Invalid agent ID." };
  try {
    const session = await authenticatedClient();
    if (!session) return { ok: false, message: LOGIN_REQUIRED };
    const { data, error } = await session.supabase
      .from("ai_agents")
      .delete()
      .eq("id", id)
      .eq("user_id", session.user.id)
      .select("id")
      .maybeSingle();
    if (error) return { ok: false, message: DELETE_FAILED };
    if (!data) return { ok: false, message: "Agent not found or access denied." };
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, message: DELETE_FAILED };
  }
}
