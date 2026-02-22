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

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Agent Steps</h3>
        <ul className="mt-2 space-y-2">
          {job.steps.map((step) => (
            <li key={step.step} className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm">
              <span className="font-semibold">Step {step.step}:</span> {step.message}
            </li>
          ))}
        </ul>
      </div>

      {job.status === 'completed' && job.result && (
        <div className="rounded-lg border border-slate-700 bg-slate-900 p-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Final Answer</h3>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-100">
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

      {job.status === 'error' && <p className="text-sm text-red-300">Error: {job.error}</p>}
    </div>
  );
}
