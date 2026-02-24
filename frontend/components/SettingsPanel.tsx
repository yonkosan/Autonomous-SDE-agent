'use client';

import { useEffect, useState } from 'react';
import {
  DriveFolder,
  getBackendUrl,
  getDriveFolderSelection,
  listDriveFolders,
  setDriveFolderSelection,
  triggerDriveSync
} from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
  onSyncComplete: (message: string) => void;
  onFolderSelectionChange?: (folderName: string) => void;
  onSyncProgressChange?: (progress: number) => void;
}

export function SettingsPanel({ onSyncComplete, onFolderSelectionChange, onSyncProgressChange }: Props) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [isSavingFolder, setIsSavingFolder] = useState(false);
  const [isLoadingFolders, setIsLoadingFolders] = useState(false);
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>('root');
  const [selectedFolderName, setSelectedFolderName] = useState<string>('My Drive (Root)');
  const [hasExplicitFolderConfirmation, setHasExplicitFolderConfirmation] = useState(false);

  useEffect(() => {
    const loadCurrentSelection = async () => {
      try {
        const selected = await getDriveFolderSelection();
        if (selected) {
          setSelectedFolderId(selected.folderId);
          setSelectedFolderName(selected.folderName);
          onFolderSelectionChange?.(selected.folderName);
          setHasExplicitFolderConfirmation(true);
        }
      } catch {
        // Keep default root scope; user can reconnect/select again.
      }
    };

    loadCurrentSelection();
  }, []);

  const handleConnectGoogleDrive = () => {
    window.open(`${getBackendUrl()}/api/auth/google`, '_blank');
  };

  const handleSync = async () => {
    if (!hasExplicitFolderConfirmation) {
      onSyncComplete('Choose which folder to give access. Default is My Drive (Root).');
      await openFolderModal();
      return;
    }

    setIsSyncing(true);
    onSyncProgressChange?.(15);
    try {
      onSyncProgressChange?.(45);
      const result = await triggerDriveSync();
      onSyncProgressChange?.(100);
      onSyncComplete(
        `Sync complete. Discovered: ${result.filesDiscovered}, Processed: ${result.filesProcessed}, Chunks: ${result.chunksCreated}`
      );
    } catch (error) {
      onSyncProgressChange?.(0);
      onSyncComplete((error as Error).message);
    } finally {
      setIsSyncing(false);
    }
  };

  const openFolderModal = async () => {
    setIsFolderModalOpen(true);
    setIsLoadingFolders(true);

    try {
      const [folderList, currentSelection] = await Promise.all([listDriveFolders(), getDriveFolderSelection()]);
      setFolders(folderList);

      if (currentSelection?.folderId) {
        setSelectedFolderId(currentSelection.folderId);
        setSelectedFolderName(currentSelection.folderName);
      } else {
        setSelectedFolderId('root');
        setSelectedFolderName('My Drive (Root)');
      }
    } catch (error) {
      onSyncComplete((error as Error).message);
    } finally {
      setIsLoadingFolders(false);
    }
  };

  const saveFolderSelection = async () => {
    if (!selectedFolderId) {
      onSyncComplete('Select one folder to continue.');
      return;
    }

    setIsSavingFolder(true);
    try {
      const selected = await setDriveFolderSelection(selectedFolderId);
      setSelectedFolderName(selected.folderName);
      onFolderSelectionChange?.(selected.folderName);
      setHasExplicitFolderConfirmation(true);
      onSyncComplete(`Folder selected: ${selected.folderName}. Previous index was reset to enforce folder-only access.`);
      setIsFolderModalOpen(false);
    } catch (error) {
      onSyncComplete((error as Error).message);
    } finally {
      setIsSavingFolder(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <p className="mt-1 text-sm text-slate-300">Connect Google Drive, choose one folder scope, then sync only that folder.</p>
        </CardHeader>
        <CardContent>
          <div className="mb-3 text-sm text-slate-300">
            Selected folder: <span className="font-medium text-slate-100">{selectedFolderName}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={handleConnectGoogleDrive}>
              Connect to Google Drive
            </Button>
            <Button type="button" variant="outline" onClick={openFolderModal}>
              Choose Drive Folder
            </Button>
            <Button type="button" onClick={handleSync} disabled={isSyncing}>
              {isSyncing ? 'Syncing...' : 'Sync Drive Data'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isFolderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xl rounded-lg border border-slate-700 bg-slate-900 p-4 shadow-xl">
            <h3 className="text-lg font-semibold">Choose Google Drive Folder</h3>
            <p className="mt-1 text-sm text-slate-300">The agent will only index and answer from files inside this folder scope.</p>

            <div className="mt-4 max-h-72 overflow-y-auto rounded-md border border-slate-700">
              {isLoadingFolders ? (
                <div className="p-3 text-sm text-slate-300">Loading folders...</div>
              ) : folders.length === 0 ? (
                <div className="p-3 text-sm text-slate-300">No folders found. Connect Drive first.</div>
              ) : (
                <ul className="divide-y divide-slate-700">
                  {folders.map((folder) => (
                    <li key={folder.id} className="p-3">
                      <label className="flex cursor-pointer items-center gap-3 text-sm">
                        <input
                          type="radio"
                          name="drive-folder"
                          checked={selectedFolderId === folder.id}
                          onChange={() => setSelectedFolderId(folder.id)}
                        />
                        <span>{folder.name}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setIsFolderModalOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={saveFolderSelection} disabled={isSavingFolder || isLoadingFolders || !selectedFolderId}>
                {isSavingFolder ? 'Saving...' : 'Use This Folder'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
