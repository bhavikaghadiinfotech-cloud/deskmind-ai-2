export type AgentProvider = "openai" | "claude" | "gemini";
export type AgentTone = "friendly" | "formal";

export type AgentInput = {
  name: string;
  welcome_message: string;
  tone: AgentTone;
  model_provider: AgentProvider;
  brand_color: string;
  logo_url: string;
  custom_instructions: string;
  enabled: boolean;
};

export type Agent = AgentInput & {
  id: string;
  created_at: string;
  updated_at: string;
};

export type AgentResult =
  | { ok: true; agent: Agent }
  | { ok: false; message: string };

export type DeleteResult =
  | { ok: true; id: string }
  | { ok: false; message: string };

export const DEFAULT_AGENT: AgentInput = {
  name: "",
  welcome_message: "Hello! How can I help you today?",
  tone: "friendly",
  model_provider: "openai",
  brand_color: "#6750e8",
  logo_url: "",
  custom_instructions: "",
  enabled: true,
};

export const PROVIDER_LABELS: Record<AgentProvider, string> = {
  openai: "OpenAI",
  claude: "Claude",
  gemini: "Gemini",
};

export const AGENT_COLUMNS =
  "id,name,welcome_message,tone,model_provider,brand_color,logo_url,custom_instructions,enabled,created_at,updated_at";

export function validAgentId(id: unknown): id is string {
  return typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export function validateAgent(raw: unknown):
  | { ok: true; value: AgentInput }
  | { ok: false; message: string } {
  const fail = (message: string) => ({ ok: false as const, message });
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return fail("Invalid agent settings.");
  }
  const input = raw as Record<string, unknown>;
  const { name, welcome_message, tone, model_provider, brand_color, logo_url, custom_instructions, enabled } = input;
  if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 80) {
    return fail("Enter an agent name between 1 and 80 characters.");
  }
  if (typeof welcome_message !== "string" || welcome_message.trim().length < 1 || welcome_message.trim().length > 500) {
    return fail("Enter a welcome message between 1 and 500 characters.");
  }
  if (tone !== "friendly" && tone !== "formal") return fail("Choose a valid tone.");
  if (model_provider !== "openai" && model_provider !== "claude" && model_provider !== "gemini") {
    return fail("Choose a valid AI provider.");
  }
  if (typeof brand_color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(brand_color)) {
    return fail("Choose a valid six-digit brand colour.");
  }
  if (typeof logo_url !== "string" || logo_url.length > 2048) return fail("Invalid logo URL.");
  const logo = logo_url.trim();
  if (logo) {
    try {
      const url = new URL(logo);
      if (url.protocol !== "https:" || url.username || url.password || /\s/.test(logo)) {
        return fail("Use a public HTTPS logo URL without credentials.");
      }
    } catch {
      return fail("Enter a valid HTTPS logo URL.");
    }
  }
  if (typeof custom_instructions !== "string" || custom_instructions.length > 5000) {
    return fail("Custom instructions must be 5,000 characters or fewer.");
  }
  if (typeof enabled !== "boolean") return fail("Invalid agent status.");
  // Allow-list fields; never accept an owner, ID or timestamps from a form.
  return {
    ok: true,
    value: {
      name: name.trim(),
      welcome_message: welcome_message.trim(),
      tone,
      model_provider,
      brand_color,
      logo_url: logo,
      custom_instructions: custom_instructions.trim(),
      enabled,
    },
  };
}
