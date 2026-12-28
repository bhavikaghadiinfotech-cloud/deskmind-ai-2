import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createAgentServerClient } from "../../../lib/desk-mind-agents/server";
import {
  BUCKET, DOCUMENT_COLUMNS, MIME, fileKind, validateFilename, validId, filePath,
  KnowledgeError, type KnowledgeDocument, type FileKind,
} from "../../../lib/desk-mind-knowledge/common";
import { extractText } from "../../../lib/desk-mind-knowledge/extract";
import { readBoundedBody } from "../../../lib/desk-mind-knowledge/body";

function json(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}
function failure(error: unknown) {
  if (error instanceof KnowledgeError) return json({ error: error.message }, error.status);
  // Avoid logging document content, keys or session tokens.
  console.error("DeskMind knowledge request failed", error instanceof Error ? error.name : "unknown");
  return json({ error: "Request failed. Check the database and storage setup, then try again." }, 500);
}
function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");

  const allowedOrigins = [
    "https://deskmind-ai-2.onrender.com"
  ];

  if (process.env.NODE_ENV === "development") {
    allowedOrigins.push("http://localhost:3000");
    allowedOrigins.push("http://127.0.0.1:3000");
  }

  if (!origin || !allowedOrigins.includes(origin)) {
    throw new KnowledgeError(403, "Invalid request origin.");
  }
}
async function auth() {
  const supabase = await createAgentServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new KnowledgeError(401, "Please log in again.");
  return { supabase, user: data.user };
}
async function ownedDocument(request: Request) {
  const session = await auth();
  const id = new URL(request.url).searchParams.get("id");
  if (!validId(id)) throw new KnowledgeError(400, "Invalid document ID.");
  const { data, error } = await session.supabase.from("ai_knowledge_documents")
    .select("id,file_name,file_type,storage_path,extracted_text")
    .eq("id", id).eq("user_id", session.user.id).maybeSingle();
  if (error) throw new KnowledgeError(500, "Unable to load document.");
  if (!data) throw new KnowledgeError(404, "Document not found.");
  return { ...session, document: data };
}

// Upload one raw file body. Its name and target agent are validated server-side.
export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const { supabase, user } = await auth();
    const agentId = request.headers.get("x-agent-id");
    if (!validId(agentId)) throw new KnowledgeError(400, "Select an AI agent.");
    let fileName: string;
    try { fileName = validateFilename(decodeURIComponent(request.headers.get("x-file-name") ?? "")); }
    catch (e) {
      if (e instanceof KnowledgeError) throw e;
      throw new KnowledgeError(400, "Invalid file name.");
    }
    const kind = fileKind(fileName);
    const { data: agent, error: agentError } = await supabase.from("ai_agents")
      .select("id").eq("id", agentId).eq("user_id", user.id).maybeSingle();
    if (agentError) throw new KnowledgeError(500, "Unable to check agent ownership.");
    if (!agent) throw new KnowledgeError(404, "Agent not found.");

    const bytes = await readBoundedBody(request);
    const text = await extractText(bytes, kind);
    const id = randomUUID();
    const path = filePath(user.id, agentId, id, kind);

    const { error: uploadError } = await supabase.storage.from(BUCKET)
      .upload(path, bytes, { contentType: MIME[kind], upsert: false });
    if (uploadError) throw new KnowledgeError(500, "Storage upload failed. Check the private bucket and policies.");

    const { data: saved, error: rowError } = await supabase.from("ai_knowledge_documents")
      .insert({ id, agent_id: agentId, file_name: fileName, file_type: kind, file_size: bytes.byteLength, extracted_text: text })
      .select(DOCUMENT_COLUMNS).single();
    if (rowError || !saved) {
      const { error: cleanupError } = await supabase.storage.from(BUCKET).remove([path]);
      if (cleanupError) console.error("DeskMind document rollback cleanup failed.");
      throw new KnowledgeError(500, "Unable to save the document record. Please try again.");
    }

    return json({ document: saved as KnowledgeDocument }, 201);
  } catch (error) { return failure(error); }
}

export async function GET(request: Request) {
  try {
    const { supabase, document } = await ownedDocument(request);
    if (new URL(request.url).searchParams.get("mode") === "text") {
      return json({ text: document.extracted_text });
    }
    const { data, error } = await supabase.storage.from(BUCKET).download(document.storage_path);
    if (error || !data) throw new KnowledgeError(404, "Original file is unavailable.");
    const kind = document.file_type as FileKind;
    const fallback = "document." + kind;
    const encoded = encodeURIComponent(document.file_name).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16));
    return new Response(data, { headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": "attachment; filename=\"" + fallback + "\"; filename*=UTF-8''" + encoded,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) { return failure(error); }
}

export async function DELETE(request: Request) {
  try {
    requireSameOrigin(request);
    const { supabase, user, document } = await ownedDocument(request);
    // Delete the private original first. If the row removal fails, retrying the
    // operation will remove the record; Storage and Postgres are not atomic.
    const { error: removeError } = await supabase.storage.from(BUCKET).remove([document.storage_path]);
    if (removeError) throw new KnowledgeError(500, "Unable to remove the stored file. Try again.");
    const { data, error } = await supabase.from("ai_knowledge_documents").delete()
      .eq("id", document.id).eq("user_id", user.id).select("id").maybeSingle();
    if (error || !data) throw new KnowledgeError(500, "Unable to remove the document record. Retry deletion.");
    return json({ id: data.id });
  } catch (error) { return failure(error); }
}
