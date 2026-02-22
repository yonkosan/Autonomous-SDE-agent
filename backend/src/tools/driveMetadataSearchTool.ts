import { readDriveIndex } from '../services/indexStore.js';

interface DriveMetadataArgs {
  query: string;
}

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'in',
  'on',
  'of',
  'for',
  'to',
  'my',
  'me',
  'please',
  'show',
  'tell',
  'about',
  'list',
  'document',
  'documents',
  'doc',
  'docs',
  'file',
  'files',
  'drive',
  'folder'
]);

function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));
}

function isListIntent(query: string): boolean {
  return /\b(list|show|all|what|which)\b/i.test(query) && /\b(drive|folder|doc|document|file)\b/i.test(query);
}

export async function driveMetadataSearchTool(args: unknown): Promise<unknown> {
  const { query } = args as DriveMetadataArgs;
  if (!query) {
    return { error: 'Missing query' };
  }

  const files = await readDriveIndex();
  if (files.length === 0) {
    return {
      query,
      mode: 'empty_index',
      matches: [],
      message: 'No indexed Drive files found. Run Sync Drive Data first.'
    };
  }

  const keywords = extractKeywords(query);
  const listIntent = isListIntent(query) || keywords.length === 0;

  if (listIntent) {
    const matches = [...files]
      .sort((a, b) => new Date(b.modifiedTime).getTime() - new Date(a.modifiedTime).getTime())
      .slice(0, 20)
      .map((file) => ({
        fileName: file.fileName,
        url: file.url,
        modifiedTime: file.modifiedTime
      }));

    return {
      query,
      mode: 'list',
      matches
    };
  }

  const matches = files
    .map((file) => {
      const lowerName = file.fileName.toLowerCase();
      const score = keywords.reduce((total, keyword) => (lowerName.includes(keyword) ? total + 1 : total), 0);

      return {
        file,
        score
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((item) => item.file)
    .map((file) => ({
      fileName: file.fileName,
      url: file.url,
      modifiedTime: file.modifiedTime
    }));

  return {
    query,
    mode: 'search',
    matches
  };
}
