import axios from 'axios';
import { config } from '../config.js';

interface WebSearchArgs {
  query: string;
}

export async function webSearchTool(args: unknown): Promise<unknown> {
  const { query } = args as WebSearchArgs;

  if (!query) {
    return { error: 'Missing query' };
  }

  if (!config.serperApiKey) {
    return {
      error: 'SERPER_API_KEY not configured',
      hint: 'Add SERPER_API_KEY in backend/.env for live web search.'
    };
  }

  const response = await axios.post(
    'https://google.serper.dev/search',
    { q: query, num: 5 },
    {
      headers: {
        'X-API-KEY': config.serperApiKey,
        'Content-Type': 'application/json'
      }
    }
  );

  const organic = (response.data.organic ?? []).slice(0, 5).map((item: any) => ({
    title: item.title,
    link: item.link,
    snippet: item.snippet
  }));

  return { query, results: organic };
}
