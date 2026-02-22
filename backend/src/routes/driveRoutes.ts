import { Request, Response, Router } from 'express';
import { listDriveFolders, selectDriveFolder, syncGoogleDrive } from '../services/driveIngestionService.js';
import { getSelectedDriveFolder } from '../services/indexStore.js';

export const driveRouter = Router();

driveRouter.get('/folders', async (_req: Request, res: Response) => {
  try {
    const folders = await listDriveFolders();
    return res.json({ folders });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

driveRouter.get('/folder-selection', async (_req: Request, res: Response) => {
  try {
    const selectedFolder = await getSelectedDriveFolder();
    return res.json({ selectedFolder });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

driveRouter.post('/folder-selection', async (req: Request, res: Response) => {
  const folderId = String(req.body?.folderId ?? '');

  if (!folderId) {
    return res.status(400).json({ error: 'folderId is required' });
  }

  try {
    const selectedFolder = await selectDriveFolder(folderId);
    return res.json({ selectedFolder });
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});

// Trigger manual incremental sync of Google Drive content into vector store.
driveRouter.post('/sync', async (_req: Request, res: Response) => {
  try {
    const result = await syncGoogleDrive();
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ error: (error as Error).message });
  }
});
