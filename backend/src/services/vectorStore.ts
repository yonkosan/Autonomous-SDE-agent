import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { DriveChunk } from '../types.js';

interface ScoredPoint {
  id: string;
  score: number;
  payload: {
    fileId: string;
    fileName: string;
    chunkIndex: number;
    text: string;
    url: string;
  };
}

const memoryStore: DriveChunk[] = [];

function qdrantHeaders(): Record<string, string> {
  return config.qdrantApiKey ? { 'api-key': config.qdrantApiKey } : {};
}

async function ensureQdrantCollection(): Promise<void> {
  if (!config.qdrantUrl) return;

  try {
    await axios.get(`${config.qdrantUrl}/collections/${config.qdrantCollection}`, {
      headers: qdrantHeaders()
    });
  } catch {
    await axios.put(
      `${config.qdrantUrl}/collections/${config.qdrantCollection}`,
      {
        vectors: {
          size: 1536,
          distance: 'Cosine'
        }
      },
      { headers: qdrantHeaders() }
    );
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function upsertChunks(chunks: DriveChunk[]): Promise<void> {
  if (chunks.length === 0) return;

  if (!config.qdrantUrl) {
    memoryStore.push(...chunks);
    return;
  }

  await ensureQdrantCollection();

  await axios.put(
    `${config.qdrantUrl}/collections/${config.qdrantCollection}/points`,
    {
      points: chunks.map((chunk) => ({
        id: chunk.id,
        vector: chunk.embedding,
        payload: {
          fileId: chunk.fileId,
          fileName: chunk.fileName,
          chunkIndex: chunk.chunkIndex,
          text: chunk.text,
          url: chunk.url
        }
      }))
    },
    { headers: qdrantHeaders() }
  );
}

export async function searchSimilar(embedding: number[], limit = 5): Promise<ScoredPoint[]> {
  if (!config.qdrantUrl) {
    return memoryStore
      .map((chunk) => ({
        id: chunk.id,
        score: cosineSimilarity(embedding, chunk.embedding),
        payload: {
          fileId: chunk.fileId,
          fileName: chunk.fileName,
          chunkIndex: chunk.chunkIndex,
          text: chunk.text,
          url: chunk.url
        }
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  const response = await axios.post<{ result: ScoredPoint[] }>(
    `${config.qdrantUrl}/collections/${config.qdrantCollection}/points/search`,
    {
      vector: embedding,
      limit,
      with_payload: true
    },
    { headers: qdrantHeaders() }
  );

  return response.data.result ?? [];
}

export function newChunkId(): string {
  return uuidv4();
}

export async function resetVectorStore(): Promise<void> {
  memoryStore.length = 0;

  if (!config.qdrantUrl) {
    return;
  }

  try {
    await axios.delete(`${config.qdrantUrl}/collections/${config.qdrantCollection}`, {
      headers: qdrantHeaders()
    });
  } catch {
    // Collection might not exist yet; continue.
  }

  await ensureQdrantCollection();
}
