export const EMBEDDING_MODEL = "nomic-embed-text:v1.5";
export const EMBEDDING_DIMENSIONS = 768;
export const CHUNK_LENGTH = 1000;
export const CHUNK_OVERLAP = 120;
export const MAX_CHUNKS = 400;
export const MAX_DOCUMENT_CHARS = 200_000;
export const MAX_QUERY_CHARS = 600;
export const MATCH_THRESHOLD = 0.45;

export type Agent = { id: string; name: string };
export type IndexedDocument = {
  id: string; agent_id: string; file_name: string; char_count: number;
  chunk_count: number; indexed_at: string | null;
};
export type SearchMatch = {
  document_id: string; file_name: string; chunk_index: number; content: string; similarity: number;
};
export class IndexError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "IndexError";
  }
}
export function validId(id: unknown): id is string {
  return typeof id === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
}
export function splitText(input: string): string[] {
  const text = input.replace(/\r\n?/g, "\n").trim();
  if (!text) throw new IndexError(422,"Document has no extracted text.");
  if (text.length > MAX_DOCUMENT_CHARS) throw new IndexError(413,"Document text exceeds the indexing limit.");
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + CHUNK_LENGTH, text.length);
    if (end < text.length) {
      // Prefer a natural boundary in the last 25% of the chunk.
      const minimum = start + 750;
      const boundary = Math.max(text.lastIndexOf("\n",end-1),text.lastIndexOf(" ",end-1));
      if (boundary >= minimum) end = boundary + 1;
      // Avoid splitting UTF-16 surrogate pairs.
      if (/^[\uDC00-\uDFFF]$/.test(text[end] ?? "")) end--;
    }
    const piece = text.slice(start,end).trim();
    if (piece) chunks.push(piece);
    if (chunks.length > MAX_CHUNKS) throw new IndexError(413,"Document has too many chunks. Split it into smaller files.");
    if (end === text.length) break;
    start = Math.max(start+1,end-CHUNK_OVERLAP);
    if (/^[\uDC00-\uDFFF]$/.test(text[start] ?? "")) start--;
  }
  if (!chunks.length) throw new IndexError(422,"No readable text found.");
  return chunks;
}
export function vectorIsValid(input: unknown): input is number[] {
  return Array.isArray(input) && input.length === EMBEDDING_DIMENSIONS
    && input.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 1e6)
    && input.some((n) => n !== 0);
}
