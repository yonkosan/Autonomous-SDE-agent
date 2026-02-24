import { Request, Response, Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { runAgentLoop } from '../../../agent/agentLoopManager.js';
import { createJob, failJob, getJob, completeJob } from '../services/jobStore.js';

export const agentRouter = Router();

// Start an async agent execution job; frontend polls for status updates.
agentRouter.post('/run', async (req: Request, res: Response) => {
  const task = String(req.body?.task ?? '');
  const maxSteps = Number(req.body?.maxSteps ?? 10);

  if (!task.trim()) {
    return res.status(400).json({ error: 'task is required' });
  }

  const jobId = uuidv4();
  createJob({ id: jobId, status: 'running', steps: [], traces: [] });

  runAgentLoop({ task, maxSteps, jobId })
    .then((result) => completeJob(jobId, result))
    .catch((error) => failJob(jobId, (error as Error).message));

  return res.json({ jobId });
});

// Poll this endpoint from the frontend to render step-by-step status.
agentRouter.get('/jobs/:jobId', (req: Request, res: Response) => {
  const job = getJob(req.params.jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  return res.json(job);
});
