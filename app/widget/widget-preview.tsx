"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Bot, MessageCircle, Monitor, RotateCcw, Send, Smartphone, X } from "lucide-react";
import { MAX_QUESTION } from "../../lib/desk-mind-chat/common";
import { parseWidgetAnswer, widgetColors, type WidgetAgent } from "../../lib/desk-mind-widget/preview";
import WidgetSettings from "./widget-settings";

type Turn = { question: string; answer?: string; error?: string };

export function FloatingChat({
  agent,
  apiEndpoint = "/api/desk-mind-chat",
  embedded = false,
  sessionToken,
}: {
  agent: WidgetAgent;
  apiEndpoint?: string;
  embedded?: boolean;
  sessionToken?: string;
}) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const request = useRef<AbortController | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const theme = widgetColors(agent.brand_color);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
  if (embedded && window.parent !== window) {
    window.parent.postMessage(
      {
        type: "deskmind:resize",
        open: open,
      },
      "*"
    );
  }
}, [open, embedded]);
  useEffect(() => { if (open) { input.current?.focus(); } }, [open]);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [turns, loading, open]);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }

  function reset() {
    if (busy.current) return;
    setTurns([]);
    setQuestion("");
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = question.trim();
    if (!value || value.length > MAX_QUESTION || busy.current) return;
    const controller = new AbortController();
    request.current = controller;
    busy.current = true;
    setLoading(true);
    setQuestion("");
    setTurns(prev => [...prev.slice(-19), { question: value }]);
    try {
      const response = await fetch(apiEndpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
  agentId: agent.id,
  question: value,
  ...(sessionToken ? { sessionToken } : {}),
}),
        signal: controller.signal,
      });
      const data: unknown = await response.json().catch(() => null);
      const answer = parseWidgetAnswer(data);
      if (response.status === 401 && embedded) {
  throw new Error(
    "Your chat session has expired. Please reload the website."
  );
}
      if (!response.ok || !answer) {
        const error = data && typeof data === "object" && "error" in data && typeof data.error === "string" ? data.error.slice(0, 300) : "Unable to answer. Please try again.";
        throw new Error(error);
      }
      if (!controller.signal.aborted)
        setTurns(prev => prev.map((t, i) => i === prev.length - 1 ? { ...t, answer } : t));
    } catch (error) {
      if (!controller.signal.aborted)
        setTurns(prev => prev.map((t, i) => i === prev.length - 1 ? { ...t, error: error instanceof Error ? error.message : "Chat request failed." } : t));
    } finally {
      if (!controller.signal.aborted) {
        busy.current = false;
        setLoading(false);
        request.current = null;
      }
    }
  }

  return <div className="pointer-events-none absolute inset-3 flex flex-col items-end justify-end">
    {open && <section id="widget-preview-chat" role="region" aria-label={agent.name + " chat"} onKeyDown={e => { if (e.key === "Escape") close(); }}
      className="pointer-events-auto mb-3 flex min-h-0 w-full max-w-[360px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:max-h-[490px]">
      <header className="flex shrink-0 items-center gap-2 px-4 py-3" style={theme}>
        <Bot size={22} className="shrink-0" />
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{agent.name}</h2>
        <button type="button" onClick={reset} disabled={loading} aria-label="Reset chat" title="Reset chat" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-black/10 disabled:opacity-50"><RotateCcw size={18}/></button>
        <button type="button" onClick={close} aria-label="Close chat" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-black/10"><X size={21}/></button>
      </header>
      <div ref={transcript} role="log" aria-label="Chat messages" aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-slate-50 p-3 text-sm">
        <p className="mr-5 whitespace-pre-wrap break-words rounded-xl rounded-tl-sm border bg-white p-3">{agent.welcome_message}</p>
        {turns.map((turn, i) => <div key={i} className="space-y-3">
          <p className="ml-7 whitespace-pre-wrap break-words rounded-xl rounded-tr-sm p-3" style={theme}>{turn.question}</p>
          {turn.answer && <p className="mr-5 whitespace-pre-wrap break-words rounded-xl rounded-tl-sm border bg-white p-3">{turn.answer}</p>}
          {turn.error && <p role="alert" className="break-words rounded-lg bg-red-50 p-3 text-red-800">{turn.error}</p>}
        </div>)}
        {loading && <p role="status" className="text-slate-600">Generating an answer…</p>}
      </div>
      <form onSubmit={send} className="shrink-0 border-t bg-white p-3">
        <label htmlFor="widget-message" className="sr-only">Your message</label>
        <div className="flex items-end gap-2">
          <textarea ref={input} id="widget-message" rows={2} value={question} onChange={e => setQuestion(e.target.value)} maxLength={MAX_QUESTION}
            placeholder="Type your message…" className="min-w-0 flex-1 resize-none rounded-lg border border-slate-300 p-2.5 text-sm focus-visible:outline-2 focus-visible:outline-violet-500" />
          <button aria-label="Send message" type="submit" disabled={loading || !question.trim()} style={theme} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg disabled:opacity-50"><Send size={18}/></button>
        </div>
        <p className="mt-1 text-right text-[11px] text-slate-500">{question.length}/{MAX_QUESTION}</p>
      </form>
    </section>}
    <button ref={launcher} type="button" aria-label={open ? "Close chat widget" : "Open chat widget"} aria-expanded={open} aria-controls={open ? "widget-preview-chat" : undefined} onClick={() => open ? close() : setOpen(true)}
      style={theme} className="pointer-events-auto grid h-14 w-14 shrink-0 place-items-center rounded-full shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500">
      {open ? <X size={25}/> : <MessageCircle size={27}/>}
    </button>
  </div>;
}

export default function WidgetPreview({ agents }: { agents: WidgetAgent[] }) {
  const [id, setId] = useState(agents[0]?.id ?? "");
  const [mobile, setMobile] = useState(false);
  const agent = agents.find(a => a.id === id);
  return <div className="mx-auto max-w-6xl space-y-5">
    <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-violet-700"><ArrowLeft size={17}/> Back to dashboard</Link>
    <header><h1 className="text-3xl font-bold tracking-tight">Chat widget</h1><p className="mt-2 text-sm text-slate-600">Preview your agent on a sample website before publishing.</p></header>
    {!agent ? <div className="rounded-xl border bg-white p-6">No active agents. <Link href="/agents" className="font-semibold text-violet-700 underline">Create or enable an agent.</Link></div> :
      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="h-fit space-y-5 rounded-xl border border-slate-200 bg-white p-5">
          <div><label htmlFor="widget-agent" className="text-sm font-semibold">AI agent</label>
            <select id="widget-agent" value={id} onChange={e => setId(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-2.5 text-sm">{agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          </div>
          <div className="flex items-center gap-3"><span className="h-8 w-8 rounded-lg border" style={{backgroundColor:widgetColors(agent.brand_color).background}}/><span className="text-sm font-medium">Agent brand colour</span></div>
          <Link href="/agents" className="inline-block text-sm font-semibold text-violet-700 hover:underline">Edit agent settings</Link>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><p className="font-semibold">Private preview</p><p className="mt-1">Only signed-in owners can chat. Public embed code is not available yet.</p></div>
        </aside>
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Website preview</h2><div className="flex rounded-lg border p-1 text-sm">
            <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)} className={(!mobile?"bg-violet-100 text-violet-800":"text-slate-600")+" flex items-center gap-1.5 rounded px-2.5 py-2"}><Monitor size={16}/> Desktop</button>
            <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)} className={(mobile?"bg-violet-100 text-violet-800":"text-slate-600")+" flex items-center gap-1.5 rounded px-2.5 py-2"}><Smartphone size={16}/> Mobile</button>
          </div></div>
          <div className={"relative mx-auto h-[600px] max-h-[75dvh] min-h-[440px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50 " + (mobile?"max-w-[390px]":"w-full")}>
            <div aria-hidden="true" className="border-b bg-white px-5 py-4"><div className="h-3 w-28 rounded bg-slate-300"/></div>
            <div aria-hidden="true" className="px-5 pt-9 sm:px-8"><div className="h-5 w-20 rounded bg-violet-200"/><div className="mt-4 h-7 w-3/4 max-w-xs rounded bg-slate-300"/><div className="mt-3 h-3 w-4/5 rounded bg-slate-200"/><div className="mt-2 h-3 w-2/3 rounded bg-slate-200"/><div className="mt-6 h-28 rounded-xl bg-slate-200/75"/></div>
            <FloatingChat key={agent.id} agent={agent}/>
          </div>
          <p className="mt-3 text-xs text-slate-500">Uses your existing private knowledge search. Preview messages are not saved.</p>
        </section>
        <div className="lg:col-span-2">
  <WidgetSettings key={agent.id} agent={agent} />
</div>
      </div>}
  </div>;
}
