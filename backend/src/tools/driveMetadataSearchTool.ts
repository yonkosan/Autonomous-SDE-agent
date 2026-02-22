import { readDriveIndex } from '../services/indexStore.js';

interface DriveMetadataArgs {
  query: string;
}

export async function driveMetadataSearchTool(args: unknown): Promise<unknown> {
  const { query } = args as DriveMetadataArgs;
  if (!query) {
    return { error: 'Missing query' };
  }

  const files = await readDriveIndex();
  const normalized = query.toLowerCase();

  const matches = files
    .filter((file) => file.fileName.toLowerCase().includes(normalized))
    .slice(0, 5)
    .map((file) => ({
      fileName: file.fileName,
      url: file.url,
      modifiedTime: file.modifiedTime
    }));

  return {
    query,
    matches
  };
}
