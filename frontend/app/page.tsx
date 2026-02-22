'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { AgentJob, getAgentJob, getDriveFolderSelection, startAgentRun } from '@/lib/api';
import { SettingsPanel } from '@/components/SettingsPanel';
import { AgentResultView } from '@/components/AgentResultView';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

export default function HomePage() {
  const [task, setTask] = useState('');
  const [job, setJob] = useState<AgentJob | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFolderName, setSelectedFolderName] = useState<string>('No folder selected');
  const pollRef = useRef<number | null>(null);

  // Clean polling timer on unmount to avoid memory leaks.
  useEffect(() => {
    return () => {
      if (pollRef.current) {
        window.clearInterval(pollRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const loadSelectedFolder = async () => {
      try {
        const selected = await getDriveFolderSelection();
        if (selected?.folderName) {
          setSelectedFolderName(selected.folderName);
        }
      } catch {
        // keep default label when not configured yet
      }
    };

    loadSelectedFolder();
  }, []);

  const startPolling = (jobId: string) => {
    if (pollRef.current) {
      window.clearInterval(pollRef.current);
    }

    pollRef.current = window.setInterval(async () => {
      try {
        const next = await getAgentJob(jobId);
        setJob(next);

        if (next.status !== 'running' && pollRef.current) {
          window.clearInterval(pollRef.current);
        }
      } catch (error) {
        setStatusMessage((error as Error).message);
        if (pollRef.current) {
          window.clearInterval(pollRef.current);
        }
      }
    }, 1200);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!task.trim()) return;

    setIsSubmitting(true);
    setStatusMessage('Starting agent run...');

    try {
      const { jobId } = await startAgentRun(task.trim(), 10);
      setJob({ id: jobId, status: 'running', steps: [] });
      setStatusMessage('Agent is running. Live steps are updating below.');
      startPolling(jobId);
    } catch (error) {
      setStatusMessage((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold">Autonomous AI Agent Dashboard</h1>
        <p className="text-sm text-slate-300">Minimal interview implementation with custom ReAct loop and tool calling.</p>
      </header>

      <SettingsPanel onSyncComplete={setStatusMessage} onFolderSelectionChange={setSelectedFolderName} />

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Chat</CardTitle>
            <span className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-slate-200">
              Scope: {selectedFolderName}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Textarea
            value={task}
            onChange={(event) => setTask(event.target.value)}
            placeholder="Ask a question that may require web + drive tools..."
            rows={4}
          />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Starting...' : 'Run Agent'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {statusMessage && <Card className="p-3 text-sm text-slate-200">{statusMessage}</Card>}

      <Card className="p-4">
        <AgentResultView job={job} />
      </Card>
    </main>
  );
}
