const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:4000';

export interface DriveFolder {
  id: string;
  name: string;
}

export interface SelectedDriveFolder {
  folderId: string;
  folderName: string;
}

export interface Citation {
  sourceType: 'web_search' | 'web_scrape' | 'google_drive';
  title: string;
  url: string;
  snippet: string;
}

export interface AgentResult {
  status: 'success' | 'step_limit_reached' | 'error';
  finalAnswer: string;
  citations: Citation[];
  stepsTaken: number;
}

export interface AgentTraceItem {
  title: string;
  url?: string;
  snippet?: string;
}

export interface AgentTrace {
  toolName: string;
  step: number;
  summary: string;
  items: AgentTraceItem[];
}

export interface AgentJob {
  id: string;
  status: 'running' | 'completed' | 'error';
  steps: Array<{ step: number; message: string; toolName?: string }>;
  traces: AgentTrace[];
  result?: AgentResult;
  error?: string;
}

export function getBackendUrl(): string {
  return BACKEND_URL;
}

export async function triggerDriveSync(): Promise<{ filesDiscovered: number; filesProcessed: number; chunksCreated: number }> {
  const res = await fetch(`${BACKEND_URL}/api/drive/sync`, { method: 'POST' });
  if (!res.ok) {
    const json = await res.json();
    throw new Error(json.error ?? 'Sync failed');
  }
  return res.json();
}

export async function listDriveFolders(): Promise<DriveFolder[]> {
  const res = await fetch(`${BACKEND_URL}/api/drive/folders`);
  if (!res.ok) {
    const json = await res.json();
    throw new Error(json.error ?? 'Failed to list Drive folders');
  }

  const json = await res.json();
  return (json.folders ?? []) as DriveFolder[];
}

export async function getDriveFolderSelection(): Promise<SelectedDriveFolder | null> {
  const res = await fetch(`${BACKEND_URL}/api/drive/folder-selection`);
  if (!res.ok) {
    const json = await res.json();
    throw new Error(json.error ?? 'Failed to read selected folder');
  }

  const json = await res.json();
  return (json.selectedFolder ?? null) as SelectedDriveFolder | null;
}

export async function setDriveFolderSelection(folderId: string): Promise<SelectedDriveFolder> {
  const res = await fetch(`${BACKEND_URL}/api/drive/folder-selection`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folderId })
  });

  if (!res.ok) {
    const json = await res.json();
    throw new Error(json.error ?? 'Failed to set selected folder');
  }

  const json = await res.json();
  return json.selectedFolder as SelectedDriveFolder;
}

export async function startAgentRun(task: string, maxSteps = 10): Promise<{ jobId: string }> {
  const res = await fetch(`${BACKEND_URL}/api/agent/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, maxSteps })
  });

  if (!res.ok) {
    const json = await res.json();
    throw new Error(json.error ?? 'Failed to start agent run');
  }

  return res.json();
}

export async function getAgentJob(jobId: string): Promise<AgentJob> {
  const res = await fetch(`${BACKEND_URL}/api/agent/jobs/${jobId}`);
  if (!res.ok) {
    const json = await res.json();
    throw new Error(json.error ?? 'Failed to get job status');
  }
  return res.json();
}
