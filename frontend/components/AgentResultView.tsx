'use client';

import ReactMarkdown from 'react-markdown';
import { AgentJob } from '@/lib/api';

interface Props {
  job: AgentJob | null;
}

export function AgentResultView({ job }: Props) {
  if (!job) {
    return <p className="text-sm text-slate-300">Submit a task to start the agent.</p>;
  }

  const webTraces = job.traces.filter((trace) => trace.toolName === 'web_search' || trace.toolName === 'web_scrape');
  const driveTraces = job.traces.filter((trace) => trace.toolName === 'vector_search' || trace.toolName === 'drive_metadata_search');

  return (
    <div className="grid h-full grid-cols-12 gap-3">
      <div className="col-span-12 rounded-md border border-cyan-500/40 bg-slate-950/60 p-3 lg:col-span-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-cyan-300">Agent Steps</h3>
        <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
          {job.steps.map((step) => (
            <li key={step.step} className="rounded-md border border-cyan-900/70 bg-slate-900/80 px-3 py-2 text-xs">
              <span className="font-semibold text-cyan-200">Step {step.step}:</span> {step.message}
            </li>
          ))}
        </ul>
      </div>

      <div className="col-span-12 rounded-md border border-fuchsia-500/40 bg-slate-950/60 p-3 lg:col-span-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-fuchsia-300">Web Sources Checked</h3>
        <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
          {webTraces.length === 0 && <p className="text-xs text-slate-400">No web sources used yet.</p>}
          {webTraces.flatMap((trace) => trace.items).map((item, idx) => (
            <a
              key={`${item.url ?? item.title}-${idx}`}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="block rounded-md border border-fuchsia-900/60 bg-slate-900/80 p-2 text-xs hover:bg-slate-800"
            >
              <div className="font-semibold text-fuchsia-200">{item.title}</div>
              {item.snippet && <div className="mt-1 max-h-10 overflow-hidden text-slate-300">{item.snippet}</div>}
            </a>
          ))}
        </div>
      </div>

      <div className="col-span-12 rounded-md border border-emerald-500/40 bg-slate-950/60 p-3 lg:col-span-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-300">Drive Chunks Retrieved</h3>
        <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
          {driveTraces.length === 0 && <p className="text-xs text-slate-400">No Drive chunks/files retrieved yet.</p>}
          {driveTraces.flatMap((trace) => trace.items).map((item, idx) => (
            <a
              key={`${item.url ?? item.title}-${idx}`}
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="block rounded-md border border-emerald-900/60 bg-slate-900/80 p-2 text-xs hover:bg-slate-800"
            >
              <div className="font-semibold text-emerald-200">{item.title}</div>
              {item.snippet && <div className="mt-1 max-h-16 overflow-hidden text-slate-300">{item.snippet}</div>}
            </a>
          ))}
        </div>
      </div>

      {job.status === 'completed' && job.result && (
        <div className="col-span-12 rounded-lg border border-indigo-500/40 bg-slate-950/60 p-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-indigo-300">Final Answer</h3>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-100 [&_a]:text-cyan-300">
            <ReactMarkdown>{job.result.finalAnswer}</ReactMarkdown>
          </div>
          <div className="mt-4">
            <h4 className="text-sm font-semibold text-slate-200">Citations</h4>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.result.citations.length === 0 && <span className="text-sm text-slate-400">No citations captured.</span>}
              {job.result.citations.map((citation, idx) => (
                <a
                  key={`${citation.url}-${idx}`}
                  href={citation.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md border border-slate-600 px-3 py-1 text-xs text-slate-200 hover:bg-slate-800"
                  title={citation.snippet}
                >
                  [{idx + 1}] {citation.title}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {job.status === 'error' && <p className="col-span-12 text-sm text-red-300">Error: {job.error}</p>}
    </div>
  );
}
