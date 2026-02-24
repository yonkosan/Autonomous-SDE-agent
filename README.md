# Autonomous AI Agent

The app lets me connect Drive, choose an access scope folder, sync data, and then ask grounded questions with visible reasoning traces.

What this project includes:
- Custom ReAct-style agent loop (no LangChain)
- Tool calling (`web_search`, `web_scrape`, `vector_search`, `drive_metadata_search`)
- Google Drive OAuth + scoped incremental sync
- Folder access picker (default scope: whole Drive root)
- Embeddings + vector retrieval (Qdrant optional, in-memory fallback available)
- One-page neon dashboard with progress bars, source traces, and citation rendering

## What Is Unique Here

- The backend is intentionally framework-light: direct OpenAI tool loop, explicit tool registry, and clear control over each step.
- Drive retrieval is scope-controlled by folder selection and exposed visibly in UI.
- The UI shows not just final answer, but also the sources/chunks used while generating.

## Transferable Practices

The patterns here can be reused in other applications:
- **Tool-Oriented Agent Design**: easy to add new domain tools without changing the entire agent.
- **Scope-Based Data Access**: apply same folder/project/tenant access boundaries in enterprise apps.
- **Trace-First UI**: real-time process visibility improves trust and debugging for AI features.
- **Cost-Aware Defaults**: model/tool limits can be tuned for product stage and budget.

## High-Level Architecture

1. **Frontend** sends user task and polls job status.
2. **Backend API** creates async job and runs orchestrator.
3. **Agent module** loops: reason -> call tool -> read output -> continue.
4. **Tools** retrieve web and Drive context.
5. **Result** returns final answer + citations + traces for UI rendering.

### Sync Architecture (Drive)

1. OAuth connect to Drive.
2. Choose folder scope (or keep root default).
3. Sync service fetches only allowed files.
4. Text is chunked and embedded.
5. Chunks are upserted to vector store.

## Project Structure

```txt
autonomous-agent-interview/
   agent/      -> core orchestration loop + prompts
   backend/    -> API routes, services, tools, persistence
   frontend/   -> one-page dashboard UI
```

## Project Structure

```txt
autonomous-agent-interview/
  backend/   -> Express + TypeScript API + agent orchestration
  frontend/  -> Next.js UI
```

## Prerequisites

Please install these first:
1. Node.js 20+
2. npm 10+
3. VS Code (or any editor)

## Required Keys / Services

### 1) OpenAI API Key (Required)
1. Open https://platform.openai.com/
2. Create an API key
3. Put it in `backend/.env` as `OPENAI_API_KEY`

### 2) Google OAuth Client (Required for Drive)
1. Open https://console.cloud.google.com/
2. Create/select a project
3. Enable **Google Drive API**
4. Configure OAuth consent screen
5. Create OAuth client credentials (Web application)
6. Add this redirect URI:
   - `http://localhost:4000/api/auth/google/callback`
7. Copy values into backend `.env`:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`

### 3) Serper API Key (Optional)
If you want live web search via `web_search` tool:
1. Open https://serper.dev/
2. Create account and copy key
3. Add `SERPER_API_KEY` in backend `.env`

### 4) Qdrant Cloud (Optional)
If you want persistent vectors:
1. Open https://cloud.qdrant.io/
2. Create a free cluster
3. Add:
   - `QDRANT_URL`
   - `QDRANT_API_KEY`

If you skip Qdrant, it still works, but vectors are in-memory and reset when backend restarts.

## Backend Setup

From `autonomous-agent-interview/backend`:

1. Install packages
   ```bash
   npm install
   ```

2. Create env file
   ```bash
   cp .env.example .env
   ```
   PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```

3. Fill `.env` with at least:
   - `OPENAI_API_KEY`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI=http://localhost:4000/api/auth/google/callback`

4. Start backend
   ```bash
   npm run dev
   ```

5. Health check
   - `http://localhost:4000/api/health`

## Frontend Setup

From `autonomous-agent-interview/frontend`:

1. Install packages
   ```bash
   npm install
   ```

2. Create frontend env
   ```bash
   cp .env.example .env.local
   ```
   PowerShell:
   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Ensure:
   - `NEXT_PUBLIC_BACKEND_URL=http://localhost:4000`

4. Start frontend
   ```bash
   npm run dev
   ```

5. Open
   - `http://localhost:3000`

## How to Use (End-to-End)

1. Click **Connect to Google Drive**
2. Complete OAuth in the opened tab
3. Click **Choose Drive Folder**
4. Pick exactly one folder and click **Use This Folder**
5. Click **Sync Drive Data**
6. Wait for sync result message
7. Ask your question in chat and click **Run Agent**
8. Watch step-by-step progress and final response with citations

By default, if no explicit folder is selected, scope is **My Drive (Root)**.

Important: once a folder is selected, sync is restricted to that folder scope only (including its child folders).

## Cost-Saving Choices

To keep usage cheap while still functional:
- Chat model: `gpt-4o-mini`
- Embeddings: `text-embedding-3-small`
- Agent steps default: 10
- Web results are intentionally limited
- Scraped page text is truncated before model call

## API Endpoints

- `GET /api/health`
- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `GET /api/drive/folders`
- `GET /api/drive/folder-selection`
- `POST /api/drive/folder-selection` body: `{ "folderId": "..." }`
- `POST /api/drive/sync`
- `POST /api/agent/run` body: `{ "task": "...", "maxSteps": 10 }`
- `GET /api/agent/jobs/:jobId`

## Notes

- OAuth tokens are stored in `backend/.data/`
- Selected folder is saved in `backend/.data/selected_folder.json`
- If Drive token expires, reconnect using **Connect to Google Drive**
- If Qdrant is not configured, resync after backend restart

## Reusing This Repository

If you want to use this repo as a base for another AI product, I recommend:
1. Keep the `agent/` loop and tool registry pattern.
2. Swap Drive tools for your own data connectors.
3. Keep traces and progress UI as product transparency layer.
4. Add auth/tenancy and persistent DB for production.

## If Setup Fails

Quick things to check first:
1. backend terminal logs
2. frontend terminal logs
3. `.env` variable names are present (no need to print secret values)
