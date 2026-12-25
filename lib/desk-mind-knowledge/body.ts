import { Buffer } from "node:buffer";
import { KnowledgeError, MAX_FILE_SIZE } from "./common";

export async function readBoundedBody(request: Request): Promise<Buffer> {
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_FILE_SIZE)) {
    throw new KnowledgeError(413, "The maximum file size is 4 MB.");
  }
  if (!request.body) throw new KnowledgeError(400, "No file received.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_FILE_SIZE) {
        await reader.cancel().catch(() => undefined);
        throw new KnowledgeError(413, "The maximum file size is 4 MB.");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks, size);
}
