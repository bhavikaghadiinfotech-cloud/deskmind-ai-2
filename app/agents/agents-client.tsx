"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Bot, CheckCircle2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
  DEFAULT_AGENT,
  PROVIDER_LABELS,
  type Agent,
  type AgentInput,
  type AgentProvider,
  type AgentTone,
  validateAgent,
} from "../../lib/desk-mind-agents/validation";
import { createAgent, updateAgent, deleteAgent } from "./actions";

type Editor = { id: string | null; fields: AgentInput };
type Notice = { kind: "success" | "error"; text: string };

const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-[#6750e8] disabled:opacity-60";
const primaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#6750e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5942d5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6750e8] disabled:cursor-not-allowed disabled:opacity-60";
const secondaryClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6750e8] disabled:opacity-50";

function sortAgents(agents: Agent[]) {
  return [...agents].sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id));
}

function editableFields(agent: Agent): AgentInput {
  return {
    name: agent.name,
    welcome_message: agent.welcome_message,
    tone: agent.tone,
    model_provider: agent.model_provider,
    brand_color: agent.brand_color,
    logo_url: agent.logo_url,
    custom_instructions: agent.custom_instructions,
    enabled: agent.enabled,
  };
}

export default function AgentsClient({ initialAgents }: { initialAgents: Agent[] }) {
  const [agents, setAgents] = useState(() => sortAgents(initialAgents));
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const pending = useRef(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const editorOpen = editor !== null;
  const editorId = editor?.id;

  useEffect(() => {
    if (editorOpen) nameInput.current?.focus();
  }, [editorOpen, editorId]);

  const activeCount = agents.filter((agent) => agent.enabled).length;
  const term = search.trim().toLowerCase();
  const matching = agents.filter((agent) =>
    [agent.name, PROVIDER_LABELS[agent.model_provider], agent.tone]
      .some((value) => value.toLowerCase().includes(term))
  );

  function changeField<K extends keyof AgentInput>(key: K, value: AgentInput[K]) {
    setEditor((prev) => prev ? { ...prev, fields: { ...prev.fields, [key]: value } } : prev);
  }

  function openEditor(agent?: Agent) {
    if (pending.current) return;
    setConfirmId(null);
    setNotice(null);
    setEditor({ id: agent?.id ?? null, fields: agent ? editableFields(agent) : { ...DEFAULT_AGENT } });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || pending.current) return;

    const checked = validateAgent(editor.fields);
    if (!checked.ok) {
      setNotice({ kind: "error", text: checked.message });
      return;
    }

    const id = editor.id;
    pending.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const result = id ? await updateAgent(id, checked.value) : await createAgent(checked.value);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.message });
        return;
      }
      setAgents((prev) => sortAgents([result.agent, ...prev.filter((a) => a.id !== result.agent.id)]));
      setEditor(null);
      setNotice({ kind: "success", text: id ? "Agent updated successfully." : "Agent created successfully." });
    } catch {
      setNotice({ kind: "error", text: "Request failed. Please try again." });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    if (pending.current || confirmId !== id) return;
    pending.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const result = await deleteAgent(id);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.message });
        return;
      }
      setAgents((prev) => prev.filter((agent) => agent.id !== result.id));
      setEditor((prev) => prev?.id === result.id ? null : prev);
      setConfirmId(null);
      setNotice({ kind: "success", text: "Agent deleted successfully." });
    } catch {
      setNotice({ kind: "error", text: "Request failed. Please try again." });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6750e8]">
        <ArrowLeft size={17} aria-hidden="true" /> Back to dashboard
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI agents</h1>
          <p className="mt-1 text-sm text-slate-600">Create and manage your customer support agents.</p>
        </div>
        <button type="button" disabled={busy} onClick={() => openEditor()} className={primaryClass}>
          <Plus size={18} aria-hidden="true" /> Create agent
        </button>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Total agents", count: agents.length },
          { label: "Enabled", count: activeCount },
          { label: "Disabled", count: agents.length - activeCount },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-medium text-slate-600">{item.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{item.count}</p>
          </div>
        ))}
      </div>

      {notice && (
        <div role={notice.kind === "error" ? "alert" : "status"} className={
          "flex items-start gap-2 rounded-xl border p-4 text-sm " +
          (notice.kind === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800")
        }>
          {notice.kind === "success" && <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />}
          <span>{notice.text}</span>
        </div>
      )}

      {editor && (
        <section aria-labelledby="editor-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 id="editor-title" className="text-xl font-bold">{editor.id ? "Edit agent" : "Create agent"}</h2>
            <button type="button" aria-label="Close agent editor" disabled={busy} onClick={() => setEditor(null)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={handleSave} aria-busy={busy}>
            <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="agent-name" className="mb-2 block text-sm font-semibold">Agent name</label>
                <input ref={nameInput} id="agent-name" className={inputClass} required maxLength={80}
                  placeholder="Smile Dental Assistant" value={editor.fields.name} onChange={(e) => changeField("name", e.target.value)} />
              </div>
              <div>
                <label htmlFor="agent-provider" className="mb-2 block text-sm font-semibold">AI provider</label>
                <select id="agent-provider" className={inputClass} value={editor.fields.model_provider}
                  onChange={(e) => changeField("model_provider", e.target.value as AgentProvider)}>
                  {Object.entries(PROVIDER_LABELS).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                </select>
              </div>
              <div className="md:col-span-2">
                <label htmlFor="welcome" className="mb-2 block text-sm font-semibold">Welcome message</label>
                <textarea id="welcome" className={inputClass} required maxLength={500} rows={3}
                  value={editor.fields.welcome_message} onChange={(e) => changeField("welcome_message", e.target.value)} />
              </div>
              <div>
                <label htmlFor="tone" className="mb-2 block text-sm font-semibold">Tone</label>
                <select id="tone" className={inputClass} value={editor.fields.tone}
                  onChange={(e) => changeField("tone", e.target.value as AgentTone)}>
                  <option value="friendly">Friendly</option>
                  <option value="formal">Formal</option>
                </select>
              </div>
              <div>
                <label htmlFor="brand-color" className="mb-2 block text-sm font-semibold">Brand colour</label>
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
                  <input id="brand-color" type="color" value={editor.fields.brand_color}
                    onChange={(e) => changeField("brand_color", e.target.value)} className="h-9 w-12 cursor-pointer rounded border-0 bg-white" />
                  <span className="font-mono text-sm text-slate-600">{editor.fields.brand_color}</span>
                </div>
              </div>
              <div className="md:col-span-2">
                <label htmlFor="logo-url" className="mb-2 block text-sm font-semibold">Logo URL (optional)</label>
                <input id="logo-url" className={inputClass} type="url" maxLength={2048}
                  placeholder="https://your-website.com/logo.png" value={editor.fields.logo_url}
                  onChange={(e) => changeField("logo_url", e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">Use a public HTTPS image URL.</p>
              </div>
              <div className="md:col-span-2">
                <label htmlFor="instructions" className="mb-2 block text-sm font-semibold">Custom instructions</label>
                <textarea id="instructions" className={inputClass} maxLength={5000} rows={5}
                  placeholder="Answer using only our knowledge base. Offer to connect visitors with our team if information is missing."
                  value={editor.fields.custom_instructions} onChange={(e) => changeField("custom_instructions", e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">{editor.fields.custom_instructions.length}/5000 characters</p>
              </div>
              <label className="flex items-center gap-3 text-sm font-semibold md:col-span-2">
                <input type="checkbox" className="h-5 w-5 accent-[#6750e8]" checked={editor.fields.enabled}
                  onChange={(e) => changeField("enabled", e.target.checked)} />
                Enable agent
              </label>
            </fieldset>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button type="button" disabled={busy} onClick={() => setEditor(null)} className={secondaryClass}>Cancel</button>
              <button type="submit" disabled={busy} className={primaryClass}>{busy ? "Saving…" : editor.id ? "Save changes" : "Create agent"}</button>
            </div>
          </form>
        </section>
      )}

      <section aria-labelledby="agents-list-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="agents-list-heading" className="text-xl font-bold">Your agents</h2>
          <div className="relative w-full sm:w-72">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input type="search" aria-label="Search agents" placeholder="Search agents…" value={search}
              onChange={(e) => setSearch(e.target.value)} className={inputClass + " pl-10"} />
          </div>
        </div>

        {matching.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#f0edff] text-[#6750e8]"><Bot size={26} aria-hidden="true" /></div>
            <h3 className="mt-4 font-bold">{agents.length ? "No matching agents" : "Create your first AI agent"}</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-600">
              {agents.length ? "Try a different name, provider or tone." : "Choose your provider, welcome message and brand settings to get started."}
            </p>
            <button type="button" disabled={busy} className={primaryClass + " mt-5"}
              onClick={() => agents.length ? setSearch("") : openEditor()}>{agents.length ? "Clear search" : "Create agent"}</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {matching.map((agent) => (
              <article key={agent.id} className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0edff] text-[#6750e8]">
                    <Bot size={23} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-bold">{agent.name}</h3>
                    <p className="mt-1 text-xs text-slate-600">{PROVIDER_LABELS[agent.model_provider]} · <span className="capitalize">{agent.tone}</span></p>
                  </div>
                  <span className={"shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold " +
                    (agent.enabled ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600")}>
                    {agent.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <p className="mt-4 line-clamp-3 break-words text-sm leading-6 text-slate-600">{agent.welcome_message}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="h-4 w-4 rounded-full border border-slate-200" style={{ backgroundColor: agent.brand_color }} aria-hidden="true" />
                  <span>{agent.brand_color}</span><span aria-hidden="true">·</span><span>Updated {agent.updated_at.slice(0, 10)}</span>
                </div>
                <div className="mt-auto pt-5">
                  {confirmId === agent.id ? (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                      <p className="break-words text-sm font-semibold text-red-900">Delete {agent.name}?</p>
                      <p className="mt-1 text-xs text-red-800">This permanently removes its saved settings.</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" disabled={busy} className="min-h-11 rounded-lg bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                          onClick={() => handleDelete(agent.id)}>{busy ? "Deleting…" : "Confirm delete"}</button>
                        <button type="button" disabled={busy} onClick={() => setConfirmId(null)} className={secondaryClass}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2 border-t border-slate-100 pt-4">
                      <button type="button" disabled={busy} onClick={() => openEditor(agent)} className={secondaryClass + " flex-1"} aria-label={"Edit " + agent.name}>
                        <Pencil size={15} aria-hidden="true" /> Edit
                      </button>
                      <button type="button" disabled={busy} onClick={() => { setNotice(null); setEditor(null); setConfirmId(agent.id); }}
                        className={secondaryClass + " text-red-700 hover:bg-red-50"} aria-label={"Delete " + agent.name}>
                        <Trash2 size={15} aria-hidden="true" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
