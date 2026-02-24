import { drive_v3, google } from 'googleapis';
import pdfParse from 'pdf-parse';
import { getAuthorizedGoogleClient } from './driveAuthService.js';
import {
  clearDriveIndex,
  clearLastSyncTimestamp,
  getLastSyncTimestamp,
  getSelectedDriveFolder,
  setLastSyncTimestamp,
  setSelectedDriveFolder,
  upsertDriveIndex
} from './indexStore.js';
import { openai } from './openaiClient.js';
import { config } from '../config.js';
import { newChunkId, resetVectorStore, upsertChunks } from './vectorStore.js';
import { DriveChunk } from '../types.js';

function isIgnorablePdfWarning(message: string): boolean {
  return (
    message.includes('Required "glyf" table is not found') ||
    message.includes('TT: undefined function')
  );
}

async function parsePdfSilently(buffer: Buffer): Promise<string> {
  const originalWarn = console.warn;
  const originalLog = console.log;

  const suppressor = (...args: unknown[]) => {
    const firstArg = String(args[0] ?? '');
    if (isIgnorablePdfWarning(firstArg) || firstArg.startsWith('Warning:')) {
      return;
    }

    return false;
  };

  console.warn = (...args: unknown[]) => {
    if (suppressor(...args) === false) {
      originalWarn(...args);
    }
  };

  console.log = (...args: unknown[]) => {
    if (suppressor(...args) === false) {
      originalLog(...args);
    }
  };

  try {
    const parsed = await pdfParse(buffer);
    return parsed.text ?? '';
  } finally {
    console.warn = originalWarn;
    console.log = originalLog;
  }
}

interface SyncResult {
  filesDiscovered: number;
  filesProcessed: number;
  chunksCreated: number;
}

export interface DriveFolderItem {
  id: string;
  name: string;
}

function chunkText(text: string, chunkSize = 4000, overlap = 500): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < clean.length) {
    const end = Math.min(start + chunkSize, clean.length);
    chunks.push(clean.slice(start, end));
    if (end === clean.length) break;
    start = end - overlap;
  }

  return chunks;
}

async function getDriveClient(): Promise<drive_v3.Drive> {
  const auth = await getAuthorizedGoogleClient();
  return google.drive({ version: 'v3', auth });
}

async function listChildFolders(drive: drive_v3.Drive, parentFolderId: string): Promise<DriveFolderItem[]> {
  const response = await drive.files.list({
    q: `'${parentFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed = false`,
    pageSize: 200,
    fields: 'files(id, name)'
  });

  return (response.data.files ?? [])
    .filter((file) => Boolean(file.id) && Boolean(file.name))
    .map((file) => ({ id: file.id!, name: file.name! }));
}

async function getFolderAndDescendantIds(drive: drive_v3.Drive, rootFolderId: string): Promise<string[]> {
  const discovered = new Set<string>([rootFolderId]);
  const queue: string[] = [rootFolderId];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const children = await listChildFolders(drive, currentId);

    for (const child of children) {
      if (discovered.has(child.id)) continue;
      discovered.add(child.id);
      queue.push(child.id);
    }
  }

  return [...discovered];
}

function escapeDriveLiteral(value: string): string {
  return value.replace(/'/g, "\\'");
}

export async function listDriveFolders(): Promise<DriveFolderItem[]> {
  const drive = await getDriveClient();

  const response = await drive.files.list({
    q: "mimeType='application/vnd.google-apps.folder' and trashed = false",
    pageSize: 200,
    fields: 'files(id, name)',
    orderBy: 'name_natural'
  });

  const folders = (response.data.files ?? [])
    .filter((file) => Boolean(file.id) && Boolean(file.name))
    .map((file) => ({ id: file.id!, name: file.name! }));

  return [{ id: 'root', name: 'My Drive (Root)' }, ...folders];
}

export async function selectDriveFolder(folderId: string): Promise<DriveFolderItem> {
  if (!folderId) {
    throw new Error('folderId is required.');
  }

  const drive = await getDriveClient();

  let selectedFolder: DriveFolderItem;

  if (folderId === 'root') {
    selectedFolder = { id: 'root', name: 'My Drive (Root)' };
  } else {
    const response = await drive.files.get({
      fileId: folderId,
      fields: 'id, name, mimeType, trashed'
    });

    const file = response.data;
    if (file.trashed) {
      throw new Error('Selected folder is in trash. Choose an active folder.');
    }
    if (file.mimeType !== 'application/vnd.google-apps.folder') {
      throw new Error('Selected item is not a folder.');
    }

    selectedFolder = {
      id: file.id!,
      name: file.name ?? 'Unnamed Folder'
    };
  }

  await setSelectedDriveFolder({ folderId: selectedFolder.id, folderName: selectedFolder.name });
  await clearDriveIndex();
  await clearLastSyncTimestamp();
  await resetVectorStore();

  return selectedFolder;
}

async function fetchFileText(drive: drive_v3.Drive, file: drive_v3.Schema$File): Promise<string> {
  const mimeType = file.mimeType ?? '';

  if (mimeType === 'application/vnd.google-apps.document') {
    const exported = await drive.files.export(
      { fileId: file.id!, mimeType: 'text/plain' },
      { responseType: 'text' }
    );

    return String(exported.data ?? '');
  }

  if (mimeType === 'text/plain') {
    const raw = await drive.files.get({ fileId: file.id!, alt: 'media' }, { responseType: 'text' });
    return String(raw.data ?? '');
  }

  if (mimeType === 'application/pdf') {
    const raw = await drive.files.get({ fileId: file.id!, alt: 'media' }, { responseType: 'arraybuffer' });
    return parsePdfSilently(Buffer.from(raw.data as ArrayBuffer));
  }

  return '';
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  const response = await openai.embeddings.create({
    model: config.embeddingModel,
    input: texts
  });

  return response.data.map((item: { embedding: number[] }) => item.embedding);
}

export async function syncGoogleDrive(): Promise<SyncResult> {
  const drive = await getDriveClient();
  const selectedFolder = (await getSelectedDriveFolder()) ?? {
    folderId: 'root',
    folderName: 'My Drive (Root)'
  };

  const scopedFolderIds = await getFolderAndDescendantIds(drive, selectedFolder.folderId);
  const lastSync = await getLastSyncTimestamp();

  const mimeFilter = [
    "mimeType='application/vnd.google-apps.document'",
    "mimeType='application/pdf'",
    "mimeType='text/plain'"
  ].join(' or ');

  const parentFilter = scopedFolderIds.map((id) => `'${escapeDriveLiteral(id)}' in parents`).join(' or ');
  const q = lastSync
    ? `(${mimeFilter}) and (${parentFilter}) and modifiedTime > '${lastSync}' and trashed = false`
    : `(${mimeFilter}) and (${parentFilter}) and trashed = false`;

  const list = await drive.files.list({
    q,
    pageSize: 100,
    fields: 'files(id, name, mimeType, modifiedTime, webViewLink)'
  });

  const files = list.data.files ?? [];
  let filesProcessed = 0;
  let chunksCreated = 0;

  const indexedFiles = [];

  for (const file of files) {
    if (!file.id || !file.name) continue;

    const text = await fetchFileText(drive, file);
    const chunks = chunkText(text);
    if (chunks.length === 0) continue;

    const embeddings = await embedBatch(chunks);
    const driveChunks: DriveChunk[] = chunks.map((chunk, idx) => ({
      id: newChunkId(),
      fileId: file.id!,
      fileName: file.name!,
      chunkIndex: idx,
      text: chunk,
      url: file.webViewLink ?? `https://drive.google.com/file/d/${file.id}/view`,
      embedding: embeddings[idx]
    }));

    await upsertChunks(driveChunks);

    indexedFiles.push({
      fileId: file.id,
      fileName: file.name,
      url: file.webViewLink ?? `https://drive.google.com/file/d/${file.id}/view`,
      modifiedTime: file.modifiedTime ?? new Date().toISOString()
    });

    filesProcessed += 1;
    chunksCreated += driveChunks.length;
  }

  await upsertDriveIndex(indexedFiles);
  await setLastSyncTimestamp(new Date().toISOString());

  return {
    filesDiscovered: files.length,
    filesProcessed,
    chunksCreated
  };
}
