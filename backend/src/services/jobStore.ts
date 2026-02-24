import { AgentJob, AgentResult, AgentTrace } from '../types.js';

const jobs = new Map<string, AgentJob>();

export function createJob(job: AgentJob): void {
  jobs.set(job.id, job);
}

export function getJob(jobId: string): AgentJob | undefined {
  return jobs.get(jobId);
}

export function addJobStep(jobId: string, message: string, toolName?: string): void {
  const job = jobs.get(jobId);
  if (!job) return;

  job.steps.push({
    step: job.steps.length + 1,
    message,
    toolName
  });
}

export function addJobTrace(jobId: string, trace: AgentTrace): void {
  const job = jobs.get(jobId);
  if (!job) return;

  job.traces.push(trace);
}

export function completeJob(jobId: string, result: AgentResult): void {
  const job = jobs.get(jobId);
  if (!job) return;

  job.status = 'completed';
  job.result = result;
}

export function failJob(jobId: string, error: string): void {
  const job = jobs.get(jobId);
  if (!job) return;

  job.status = 'error';
  job.error = error;
}
