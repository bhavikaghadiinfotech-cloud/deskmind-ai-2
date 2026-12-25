import {
  EMBEDDING_MODEL,
  IndexError,
  vectorIsValid,
} from "./common";

type EmbeddingPurpose = "document" | "query";

const OLLAMA_EMBED_URL =
  "http://127.0.0.1:11434/api/embed";

const BATCH_SIZE = 8;

export async function embedTexts(
  texts: string[],
  purpose: EmbeddingPurpose
): Promise<number[][]> {

  const prefix =
    purpose === "document"
      ? "search_document: "
      : "search_query: ";

  const vectors: number[][] = [];

  for (
    let offset = 0;
    offset < texts.length;
    offset += BATCH_SIZE
  ) {
    const batch = texts.slice(
      offset,
      offset + BATCH_SIZE
    );

    let response: Response;

    try {
      response = await fetch(OLLAMA_EMBED_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          model: EMBEDDING_MODEL,
          input: batch.map((text) => prefix + text),
          truncate: false,
        }),

        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(90000),
      });

    } catch {
      throw new IndexError(
        503,
        "Local Ollama is unavailable or timed out. Start Ollama and try again."
      );
    }

    if (!response.ok) {
      if (response.status === 404) {
        throw new IndexError(
          503,
          "Embedding model missing. Run: ollama pull " +
            EMBEDDING_MODEL
        );
      }

      throw new IndexError(
        502,
        "Local embedding request failed."
      );
    }

    const payload: unknown = await response
      .json()
      .catch(() => null);

    if (
      !payload ||
      typeof payload !== "object" ||
      !("embeddings" in payload) ||
      !Array.isArray(payload.embeddings) ||
      payload.embeddings.length !== batch.length
    ) {
      throw new IndexError(
        502,
        "Invalid local embedding response."
      );
    }

    for (const vector of payload.embeddings) {
      if (!vectorIsValid(vector)) {
        throw new IndexError(
          502,
          "Invalid embedding vector. Expected 768 dimensions."
        );
      }

      vectors.push(vector);
    }
  }

  return vectors;
}