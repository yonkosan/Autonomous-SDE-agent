import express from 'express';
import cors from 'cors';
import { Request, Response } from 'express';
import { config } from './config.js';
import { authRouter } from './routes/authRoutes.js';
import { driveRouter } from './routes/driveRoutes.js';
import { agentRouter } from './routes/agentRoutes.js';

const app = express();

app.use(
  cors({
    origin: config.frontendUrl
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRouter);
app.use('/api/drive', driveRouter);
app.use('/api/agent', agentRouter);

app.listen(config.port, () => {
  console.log(`Backend listening on http://localhost:${config.port}`);
});
