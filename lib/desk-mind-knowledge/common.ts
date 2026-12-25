export const BUCKET = "deskmind-knowledge-private";
export const MAX_FILE_SIZE = 4 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 200_000;
export const MAX_PDF_PAGES = 100;
export const MIME = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
} as const;
export type FileKind = keyof typeof MIME;
export type AgentChoice = { id: string; name: string };
export type KnowledgeDocument = {
  id: string;
  agent_id: string;
  file_name: string;
  file_type: FileKind;
  file_size: number;
  char_count: number;
  created_at: string;
};
export const DOCUMENT_COLUMNS = "id,agent_id,file_name,file_type,file_size,char_count,created_at";
export class KnowledgeError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "KnowledgeError";
  }
}
export function validId(id: unknown): id is string {
  return typeof id === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
}
export function fileKind(name: string): FileKind {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  if (ext === "pdf" || ext === "docx" || ext === "txt") return ext;
  throw new KnowledgeError(415, "Choose a PDF, DOCX or TXT file.");
}
export function validateFilename(raw: string): string {
  const name = raw.trim().normalize("NFC");
  if (!name || name.length > 180 || /[\\/\x00-\x1f\x7f]/.test(name)) {
    throw new KnowledgeError(400, "Invalid file name.");
  }
  fileKind(name);
  return name;
}
export function checkBytes(bytes: Uint8Array, kind: FileKind) {
  if (!bytes.byteLength) throw new KnowledgeError(400, "The file is empty.");
  if (bytes.byteLength > MAX_FILE_SIZE) throw new KnowledgeError(413, "The maximum file size is 4 MB.");
  if (kind === "pdf" && new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
    throw new KnowledgeError(415, "The file is not a valid PDF.");
  }
  if (kind === "docx" && !(bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4)) {
    throw new KnowledgeError(415, "The file is not a valid DOCX.");
  }
}
export function decodeTxt(bytes: Uint8Array): string {
  let text: string;
  try { text = new TextDecoder("utf-8", {fatal: true}).decode(bytes); }
  catch { throw new KnowledgeError(415, "Save TXT files as UTF-8 plain text."); }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) {
    throw new KnowledgeError(415, "The TXT file contains binary data.");
  }
  return text;
}
export function cleanText(value: string): string {
  const text = value.replace(/\0/g, "").replace(/\r\n?/g, "\n").trim();
  if (!text) throw new KnowledgeError(422, "No readable text found. Scanned PDFs require OCR, which is not included yet.");
  if (text.length > MAX_TEXT_LENGTH) throw new KnowledgeError(413, "Extracted text exceeds 200,000 characters. Split the document.");
  return text;
}
export function filePath(userId: string, agentId: string, id: string, kind: FileKind) {
  if (![userId, agentId, id].every(validId)) throw new KnowledgeError(400, "Invalid file identifiers.");
  return `${userId}/${agentId}/${id}.${kind}`;
}
