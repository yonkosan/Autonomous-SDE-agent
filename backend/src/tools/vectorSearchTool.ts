import { openai } from '../services/openaiClient.js';
import { config } from '../config.js';
import { searchSimilar } from '../services/vectorStore.js';

interface VectorSearchArgs {
  query: string;
}

export async function vectorSearchTool(args: unknown): Promise<unknown> {
  const { query } = args as VectorSearchArgs;

  if (!query) {
    return { error: 'Missing query' };
  }

  const embedding = await openai.embeddings.create({
    model: config.embeddingModel,
    input: query
  });

  const vector = embedding.data[0]?.embedding;
  if (!vector) {
    return { error: 'Failed to generate embedding.' };
  }

  const matches = await searchSimilar(vector, 5);

  return {
    query,
    results: matches.map((match) => ({
      score: match.score,
      fileName: match.payload.fileName,
      url: match.payload.url,
      snippet: match.payload.text.slice(0, 500)
    }))
  };
}
