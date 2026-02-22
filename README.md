# Autonomous AI Agent

I built this project as a practical autonomous agent with a simple architecture and clean setup.

What this project includes:
- Custom ReAct-style agent loop (no LangChain)
- Tool calling (`web_search`, `web_scrape`, `vector_search`, `drive_metadata_search`)
- Google Drive OAuth + incremental sync
- Folder-scoped Drive access (you pick one folder in UI)
- Embeddings + vector retrieval (Qdrant optional, in-memory fallback available)
- Next.js frontend with live step updates, markdown answer rendering, and citations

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

## If Setup Fails

Quick things to check first:
1. backend terminal logs
2. frontend terminal logs
3. `.env` variable names are present (no need to print secret values)
