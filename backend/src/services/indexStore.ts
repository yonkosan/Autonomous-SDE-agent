import { promises as fs } from 'fs';
import path from 'path';

export interface IndexedDriveFile {
  fileId: string;
  fileName: string;
  url: string;
  modifiedTime: string;
}

export interface SelectedDriveFolder {
  folderId: string;
  folderName: string;
}

const dataDir = path.resolve(process.cwd(), '.data');
const indexPath = path.join(dataDir, 'drive_index.json');
const syncMetaPath = path.join(dataDir, 'sync_meta.json');
const selectedFolderPath = path.join(dataDir, 'selected_folder.json');

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
}

export async function readDriveIndex(): Promise<IndexedDriveFile[]> {
  try {
    const content = await fs.readFile(indexPath, 'utf-8');
    return JSON.parse(content) as IndexedDriveFile[];
  } catch {
    return [];
  }
}

export async function upsertDriveIndex(files: IndexedDriveFile[]): Promise<void> {
  await ensureDataDir();
  const current = await readDriveIndex();
  const map = new Map(current.map((item) => [item.fileId, item]));

  for (const file of files) {
    map.set(file.fileId, file);
  }

  await fs.writeFile(indexPath, JSON.stringify([...map.values()], null, 2), 'utf-8');
}

export async function getLastSyncTimestamp(): Promise<string | null> {
  try {
    const content = await fs.readFile(syncMetaPath, 'utf-8');
    const json = JSON.parse(content) as { lastSyncedAt?: string };
    return json.lastSyncedAt ?? null;
  } catch {
    return null;
  }
}

export async function setLastSyncTimestamp(isoDate: string): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(syncMetaPath, JSON.stringify({ lastSyncedAt: isoDate }, null, 2), 'utf-8');
}

export async function clearLastSyncTimestamp(): Promise<void> {
  try {
    await fs.unlink(syncMetaPath);
  } catch {
    // no-op when file does not exist
  }
}

export async function clearDriveIndex(): Promise<void> {
  try {
    await fs.unlink(indexPath);
  } catch {
    // no-op when file does not exist
  }
}

export async function getSelectedDriveFolder(): Promise<SelectedDriveFolder | null> {
  try {
    const content = await fs.readFile(selectedFolderPath, 'utf-8');
    return JSON.parse(content) as SelectedDriveFolder;
  } catch {
    return null;
  }
}

export async function setSelectedDriveFolder(folder: SelectedDriveFolder): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(selectedFolderPath, JSON.stringify(folder, null, 2), 'utf-8');
}
