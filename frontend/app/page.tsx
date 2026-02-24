'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { AgentJob, getAgentJob, getDriveFolderSelection, startAgentRun } from '@/lib/api';
import { SettingsPanel } from '@/components/SettingsPanel';
import { AgentResultView } from '@/components/AgentResultView';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

function ProgressBar({ value, colorClass }: { value: number; colorClass: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
      <div className={`h-full transition-all duration-300 ${colorClass}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export default function HomePage() {
  const [task, setTask] = useState('');
  const [job, setJob] = useState<AgentJob | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFolderName, setSelectedFolderName] = useState<string>('No folder selected');
  const [syncProgress, setSyncProgress] = useState(0);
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
      setJob({ id: jobId, status: 'running', steps: [], traces: [] });
      setStatusMessage('Agent is running. Live steps are updating below.');
      startPolling(jobId);
    } catch (error) {
      setStatusMessage((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const decisionProgress = job?.steps.length ? Math.min(100, job.steps.length * 12) : 0;
  const webProgress = job?.traces?.some((trace) => trace.toolName === 'web_search' || trace.toolName === 'web_scrape') ? 100 : 0;
  const driveProgress = job?.traces?.some((trace) => trace.toolName === 'vector_search' || trace.toolName === 'drive_metadata_search') ? 100 : 0;
  const responseProgress = job?.status === 'completed' ? 100 : job?.status === 'running' ? 35 : 0;

  return (
    <main className="h-screen overflow-hidden bg-gradient-to-br from-[#050510] via-[#09091a] to-[#06061a] p-4 text-slate-100">
      <div className="mx-auto flex h-full max-w-[1500px] flex-col gap-3">
        <header className="rounded-xl border border-cyan-500/35 bg-slate-950/60 p-3 shadow-[0_0_40px_rgba(34,211,238,0.12)] backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-wide text-cyan-200">Autonomous AI Agent</h1>
              <p className="text-xs text-slate-300">One-page operator dashboard with live agent traces and retrieval visibility.</p>
            </div>
            <span className="rounded-md border border-emerald-500/45 bg-emerald-950/50 px-2 py-1 text-xs text-emerald-200">
              Scope: {selectedFolderName}
            </span>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-12 gap-3">
          <section className="col-span-12 flex min-h-0 flex-col gap-3 lg:col-span-4">
            <SettingsPanel
              onSyncComplete={setStatusMessage}
              onFolderSelectionChange={setSelectedFolderName}
              onSyncProgressChange={setSyncProgress}
            />

            <Card className="border-cyan-500/35 bg-slate-950/60 shadow-[0_0_40px_rgba(34,211,238,0.12)]">
              <CardHeader>
                <CardTitle className="text-sm text-cyan-200">Process Monitor</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div>
                  <div className="mb-1 flex justify-between text-slate-300">
                    <span>Drive Sync</span>
                    <span>{syncProgress}%</span>
                  </div>
                  <ProgressBar value={syncProgress} colorClass="bg-cyan-400" />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-slate-300">
                    <span>Agent Decision</span>
                    <span>{decisionProgress}%</span>
                  </div>
                  <ProgressBar value={decisionProgress} colorClass="bg-fuchsia-400" />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-slate-300">
                    <span>Web Retrieval</span>
                    <span>{webProgress}%</span>
                  </div>
                  <ProgressBar value={webProgress} colorClass="bg-violet-400" />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-slate-300">
                    <span>Drive Retrieval</span>
                    <span>{driveProgress}%</span>
                  </div>
                  <ProgressBar value={driveProgress} colorClass="bg-emerald-400" />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-slate-300">
                    <span>Response Generation</span>
                    <span>{responseProgress}%</span>
                  </div>
                  <ProgressBar value={responseProgress} colorClass="bg-indigo-400" />
                </div>
              </CardContent>
            </Card>

            {statusMessage && <Card className="border-slate-700 bg-slate-950/70 p-3 text-xs text-slate-200">{statusMessage}</Card>}
          </section>

          <section className="col-span-12 flex min-h-0 flex-col gap-3 lg:col-span-8">
            <Card className="border-fuchsia-500/35 bg-slate-950/60 shadow-[0_0_40px_rgba(217,70,239,0.12)]">
              <CardHeader>
                <CardTitle className="text-sm text-fuchsia-200">Ask the Agent</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-3">
                  <Textarea
                    value={task}
                    onChange={(event) => setTask(event.target.value)}
                    placeholder="Ask something that may use Drive chunks + web results..."
                    rows={4}
                  />
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Starting...' : 'Run Agent'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="min-h-0 flex-1 border-indigo-500/35 bg-slate-950/60 p-3 shadow-[0_0_40px_rgba(99,102,241,0.12)]">
              <div className="h-full overflow-y-auto pr-1">
                <AgentResultView job={job} />
              </div>
            </Card>
          </section>
        </div>
      </div>
    </main>
  );
}
