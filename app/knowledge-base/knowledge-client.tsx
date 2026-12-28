"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Bot, CheckCircle2, Download, FileText, Search, Trash2, UploadCloud, X } from "lucide-react";
import { MAX_FILE_SIZE, type AgentChoice, type KnowledgeDocument } from "../../lib/desk-mind-knowledge/common";

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#6750e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5942d5] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6750e8]";
const outline = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6750e8]";
const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#6750e8]";
type Notice = { error: boolean; text: string };

async function responseData(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || "Request failed. Please try again.");
  return data;
}
function displaySize(bytes: number) {
  return bytes < 1024 * 1024 ? (bytes / 1024).toFixed(1) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB";
}

export default function KnowledgeClient({ agents, initialDocuments }: { agents: AgentChoice[]; initialDocuments: KnowledgeDocument[] }) {
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "");
  const [documents, setDocuments] = useState(initialDocuments);
  const [file, setFile] = useState<File | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<"upload" | "preview" | "delete" | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; name: string; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const pending = useRef(false);

  const agentDocs = documents.filter((d) => d.agent_id === agentId);
  const visible = agentDocs.filter((d) => d.file_name.toLowerCase().includes(search.trim().toLowerCase()));
  const currentAgent = agents.find((a) => a.id === agentId);
  const agentBytes = agentDocs.reduce((sum, d) => sum + d.file_size, 0);

  function clearFile() {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !file || !agentId) return;
    if (!/\.(pdf|docx|txt)$/i.test(file.name)) { setNotice({ error: true, text: "Choose a PDF, DOCX or TXT file." }); return; }
    if (file.size < 1 || file.size > MAX_FILE_SIZE) { setNotice({ error: true, text: "Select a non-empty file up to 4 MB." }); return; }
    pending.current = true;
    setBusy("upload");
    setNotice(null);
    setConfirmId(null);
    setPreview(null);
    try {
      const response = await fetch("/api/desk-mind-knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream", "x-agent-id": agentId, "x-file-name": encodeURIComponent(file.name) },
        body: file,
      });
      const data = await responseData(response);
      const received = data.document as KnowledgeDocument;
      setDocuments((previous) => [received, ...previous.filter((item) => item.id !== received.id)]);
      clearFile();
      setNotice({ error: false, text: "Document uploaded and text extracted successfully." });
    } catch (error) {
      setNotice({ error: true, text: error instanceof Error ? error.message : "Upload failed." });
    } finally { pending.current = false; setBusy(null); }
  }

  async function showText(doc: KnowledgeDocument) {
    if (pending.current) return;
    pending.current = true;
    setBusy("preview");
    setNotice(null);
    setConfirmId(null);
    setPreview(null);
    try {
      const data = await responseData(await fetch("/api/desk-mind-knowledge?id=" + encodeURIComponent(doc.id) + "&mode=text", { cache: "no-store" }));
      setPreview({ id: doc.id, name: doc.file_name, text: data.text });
    } catch (error) {
      setNotice({ error: true, text: error instanceof Error ? error.message : "Could not load text." });
    } finally { pending.current = false; setBusy(null); }
  }

  async function remove(id: string) {
    if (pending.current || confirmId !== id) return;
    pending.current = true;
    setBusy("delete");
    setNotice(null);
    try {
      await responseData(await fetch("/api/desk-mind-knowledge?id=" + encodeURIComponent(id), { method: "DELETE" }));
      setDocuments((previous) => previous.filter((item) => item.id !== id));
      setConfirmId(null);
      setPreview((old) => old?.id === id ? null : old);
      setNotice({ error: false, text: "Document deleted successfully." });
    } catch (error) {
      setNotice({ error: true, text: error instanceof Error ? error.message : "Delete failed." });
    } finally { pending.current = false; setBusy(null); }
  }

  return <div className="mx-auto max-w-7xl space-y-6">
    <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#6750e8]">
      <ArrowLeft size={17} aria-hidden="true" /> Back to dashboard
    </Link>
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Knowledge base</h1>
        <p className="mt-1 text-sm text-slate-600">Upload business documents for your AI agents.</p>
      </div>
      <Link href="/agents" className={outline}><Bot size={17} aria-hidden="true" /> Manage agents</Link>
    </header>
    {agents.length === 0 ? (
      <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <Bot size={30} className="mx-auto text-[#6750e8]" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-semibold">Create an agent first</h2>
        <p className="mt-2 text-sm text-slate-600">Documents need to be assigned to an agent.</p>
        <Link href="/agents" className={button + " mt-5"}>Go to AI agents</Link>
      </section>
    ) : <>
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <label htmlFor="kb-agent" className="mb-2 block text-sm font-semibold">Select AI agent</label>
        <select id="kb-agent" className={field + " max-w-lg"} value={agentId} disabled={busy !== null} onChange={(e) => {
          setAgentId(e.target.value); setNotice(null); setPreview(null); setConfirmId(null); setSearch(""); clearFile();
        }}>
          {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
        </select>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Documents", String(agentDocs.length)],
          ["Extracted", String(agentDocs.length)],
          ["Storage used", agentBytes === 0 ? "0 KB" : displaySize(agentBytes)],
        ].map(([label, value]) => <div className="rounded-xl border border-slate-200 bg-white p-5" key={label}>
          <p className="text-sm text-slate-600">{label}</p>
          <p className="mt-2 text-2xl font-bold">{value}</p>
        </div>)}
      </div>
      {notice && <div role={notice.error ? "alert" : "status"} className={"flex items-start gap-2 rounded-lg border p-4 text-sm " + (notice.error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800")}>
        {!notice.error && <CheckCircle2 size={18} aria-hidden="true" />} {notice.text}
      </div>}
      <section aria-labelledby="upload-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 id="upload-heading" className="text-lg font-bold">Upload document</h2>
        <form aria-busy={busy !== null} onSubmit={upload} className="mt-4">
          <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-5 text-center sm:p-8">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={busy !== null}
              aria-label="Select document"
              aria-describedby="document-file-info"
              title="Select document"
              className="mx-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[#6750e8] hover:bg-[#edeaff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6750e8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UploadCloud size={30} aria-hidden="true" />
            </button>
            <p className="mt-3 block text-sm font-semibold">Choose a business document</p>
            <p id="document-file-info" className="mt-1 text-xs text-slate-600">PDF, DOCX or UTF-8 TXT · maximum 4 MB</p>
            <input
              ref={fileInput}
              id="document-file"
              type="file"
              accept=".pdf,.docx,.txt"
              disabled={busy !== null}
              className="hidden"
              onChange={(e) => { setFile(e.target.files?.[0] ?? null); setNotice(null); }}
            />
            <div aria-live="polite">
              {file && <p className="mt-3 break-all text-sm font-medium text-slate-700">{file.name}</p>}
            </div>
            <button className={button + " mt-5"} type="submit" disabled={!file || busy !== null}>
              {busy === "upload" ? "Uploading and extracting…" : "Upload document"}
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500">Original files are saved privately. Text-based documents are extracted; scanned PDFs and AI indexing are not included yet.</p>
        </form>
      </section>
      {preview && <section aria-labelledby="preview-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="preview-heading" className="font-bold">Extracted text</h2>
            <p className="break-all text-sm text-slate-600">{preview.name}</p>
          </div>
          <button type="button" className={outline} onClick={() => setPreview(null)} aria-label="Close text preview"><X size={16} aria-hidden="true" /> Close</button>
        </div>
        <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 font-sans text-sm leading-6 text-slate-700">{preview.text}</pre>
      </section>}
      <section aria-labelledby="documents-heading" className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div><h2 id="documents-heading" className="text-lg font-bold">Documents</h2><p className="mt-1 text-xs text-slate-500">Assigned to {currentAgent?.name}</p></div>
          <div className="relative w-full sm:w-64">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input aria-label="Search documents" type="search" placeholder="Search documents…" className={field + " pl-9"} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        {visible.length === 0 ? <div className="border-t border-slate-100 px-5 py-10 text-center text-sm text-slate-600">
          <FileText size={28} className="mx-auto mb-3 text-slate-400" aria-hidden="true" />{agentDocs.length ? "No matching documents." : "No documents uploaded for this agent."}
        </div> : <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {visible.map((doc) => <li key={doc.id} className="flex flex-wrap items-center gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0edff] text-[#6750e8]"><FileText size={22} aria-hidden="true" /></div>
            <div className="min-w-0 flex-1 basis-44">
              <p className="break-all text-sm font-semibold">{doc.file_name}</p>
              <p className="mt-1 text-xs text-slate-500">{doc.file_type.toUpperCase()} · {displaySize(doc.file_size)} · {doc.char_count.toLocaleString("en-US")} characters</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Text extracted</span>
            {confirmId === doc.id ? <div className="w-full rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-semibold text-red-900">Permanently delete this document?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="min-h-11 rounded-lg bg-red-700 px-3 text-sm font-semibold text-white disabled:opacity-50" type="button" disabled={busy !== null} onClick={() => remove(doc.id)}>{busy === "delete" ? "Deleting…" : "Confirm delete"}</button>
                <button className={outline} type="button" disabled={busy !== null} onClick={() => setConfirmId(null)}>Cancel</button>
              </div>
            </div> : <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy !== null} className={outline} onClick={() => showText(doc)}>{busy === "preview" ? "Loading…" : "Preview text"}</button>
              <a href={"/api/desk-mind-knowledge?id=" + encodeURIComponent(doc.id)} className={outline} aria-label={"Download " + doc.file_name}><Download size={16} aria-hidden="true" /></a>
              <button type="button" disabled={busy !== null} className={outline + " text-red-700"} aria-label={"Delete " + doc.file_name} onClick={() => { setNotice(null); setConfirmId(doc.id); }}><Trash2 size={16} aria-hidden="true" /></button>
            </div>}
          </li>)}
        </ul>}
      </section>
    </>}
  </div>;
}
