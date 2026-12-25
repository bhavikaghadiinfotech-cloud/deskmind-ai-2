import { Buffer } from "node:buffer";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { checkBytes, cleanText, decodeTxt, KnowledgeError, MAX_PDF_PAGES, type FileKind } from "./common";

/**
 * Basic DOCX ZIP central-directory preflight. Reject ZIP64, encrypted archives,
 * oversized advertised expansion, too many parts and malformed offsets.
 * This is a demo guardrail, not a complete archive sandbox or malware scanner.
 */
function checkDocxArchive(data: Buffer) {
  const fail = () => { throw new KnowledgeError(422, "Invalid or oversized DOCX archive."); };
  let end = -1;
  for (let i = data.length - 22; i >= Math.max(0, data.length - 65557); i--) {
    if (data.readUInt32LE(i) === 0x06054b50 && i + 22 + data.readUInt16LE(i + 20) === data.length) { end = i; break; }
  }
  if (end === -1) return fail();
  const count = data.readUInt16LE(end + 10);
  const length = data.readUInt32LE(end + 12);
  const start = data.readUInt32LE(end + 16);
  if (data.readUInt16LE(end + 4) || data.readUInt16LE(end + 6) || count !== data.readUInt16LE(end + 8) ||
      count < 1 || count > 1000 || start + length !== end) return fail();
  let pos = start, total = 0, foundDocument = false, foundTypes = false;
  const seen = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || data.readUInt32LE(pos) !== 0x02014b50) return fail();
    const flags = data.readUInt16LE(pos + 8);
    const method = data.readUInt16LE(pos + 10);
    const compressed = data.readUInt32LE(pos + 20);
    const expanded = data.readUInt32LE(pos + 24);
    const n = data.readUInt16LE(pos + 28), extra = data.readUInt16LE(pos + 30), comment = data.readUInt16LE(pos + 32);
    const offset = data.readUInt32LE(pos + 42);
    if (pos + 46 + n + extra + comment > end || (flags & 1) || (method !== 0 && method !== 8) ||
        compressed > data.length || expanded > 8 * 1024 * 1024 || offset + 30 > start ||
        data.readUInt32LE(offset) !== 0x04034b50) return fail();
    const part = data.toString("utf8", pos + 46, pos + 46 + n);
    if (seen.has(part) || part.startsWith("/") || part.includes("\\") || part.split("/").includes("..") ||
        part.toLowerCase().includes("vbaproject")) return fail();
    seen.add(part);
    total += expanded;
    if (total > 20 * 1024 * 1024) return fail();
    foundDocument ||= part === "word/document.xml";
    foundTypes ||= part === "[Content_Types].xml";
    pos += 46 + n + extra + comment;
  }
  if (pos !== end || !foundDocument || !foundTypes) return fail();
}

export async function extractText(bytes: Buffer, kind: FileKind): Promise<string> {
  checkBytes(bytes, kind);
  if (kind === "txt") return cleanText(decodeTxt(bytes));
  try {
    if (kind === "docx") {
      checkDocxArchive(bytes);
      const result = await mammoth.extractRawText({ buffer: bytes });
      return cleanText(result.value);
    }
    const parser = new PDFParse({ data: new Uint8Array(bytes), isEvalSupported: false });
    try {
      // Limit pages before attempting to extract the entire document.
      const result = await parser.getText({ first: MAX_PDF_PAGES });
      if (result.total > MAX_PDF_PAGES) {
        throw new KnowledgeError(413, "PDFs may contain up to 100 pages. Split the document.");
      }
      // Join per-page text rather than counting cosmetic page labels as content.
      return cleanText(result.pages.map((page) => page.text).join("\n\n"));
    } finally {
      await parser.destroy();
    }
  } catch (error) {
    if (error instanceof KnowledgeError) throw error;
    throw new KnowledgeError(422, "Unable to extract text. Check that the document is readable and not encrypted.");
  }
}
