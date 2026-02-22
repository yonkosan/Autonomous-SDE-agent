import axios from 'axios';
import * as cheerio from 'cheerio';
import { Element } from 'domhandler';

interface WebScrapeArgs {
  url: string;
}

export async function webScrapeTool(args: unknown): Promise<unknown> {
  const { url } = args as WebScrapeArgs;

  if (!url) {
    return { error: 'Missing url' };
  }

  const response = await axios.get<string>(url, {
    timeout: 15000,
    headers: {
      'User-Agent': 'Interview-Agent/1.0'
    }
  });

  const $ = cheerio.load(response.data);
  const title = $('title').first().text().trim();

  const text = $('p, h1, h2, h3, h4, h5, h6, li')
    .toArray()
    .map((el: Element) => $(el).text().trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, 12000);

  return {
    url,
    title,
    extractedText: text,
    excerpt: text.slice(0, 700)
  };
}
