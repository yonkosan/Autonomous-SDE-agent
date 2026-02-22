# Autonomous AI Agent (Interview Assignment - Minimal)

This project is a **minimal, workable implementation** of your LLD:
- Custom ReAct-style loop (no LangChain)
- Tool calling (`web_search`, `web_scrape`, `vector_search`, `drive_metadata_search`)
- Google Drive OAuth + incremental ingestion
- Embedding + vector retrieval (Qdrant optional, in-memory fallback available)
- Next.js dashboard with:
  - Connect Google Drive
  - Sync Drive Data
  - Chat input
  - Live step polling
  - Markdown answer + clickable citations

## 1) Project Structure

```txt
autonomous-agent-interview/
  backend/   -> Express + TypeScript API and agent loop
  frontend/  -> Next.js + Tailwind UI
```

---

## 2) Prerequisites

Install these once on your machine:
1. Node.js 20+
2. npm 10+
3. A code editor (VS Code)

---

## 3) API Keys / Services You Need

### A) OpenAI API Key (Required)
1. Go to https://platform.openai.com/
2. Create or open your account
3. Create an API key
4. Keep it safe; you will paste it into `backend/.env`

### B) Google OAuth Client (Required for Drive)
1. Open Google Cloud Console: https://console.cloud.google.com/
2. Create a project (or select existing)
3. Enable **Google Drive API**
4. Go to **APIs & Services > OAuth consent screen** and configure app (External/Internal based on your account)
5. Go to **Credentials > Create Credentials > OAuth client ID**
6. Application type: **Web application**
7. Add Authorized redirect URI:
   - `http://localhost:4000/api/auth/google/callback`
8. Save and copy:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`

### C) Serper API Key (Optional but recommended for `web_search`)
1. Go to https://serper.dev/
2. Sign up and copy key
3. Add it as `SERPER_API_KEY`

### D) Qdrant Cloud (Optional but recommended for persistence)
1. Go to https://cloud.qdrant.io/
2. Create a free cluster
3. Copy:
   - `QDRANT_URL`
   - `QDRANT_API_KEY`
4. If you skip this, project still works with in-memory vector storage (data resets on backend restart)

---

## 4) Backend Setup (Step by Step)

1. Open terminal in `autonomous-agent-interview/backend`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` from example:
   ```bash
   cp .env.example .env
   ```
   On PowerShell use:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Edit `.env` and set at least:
   - `OPENAI_API_KEY`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI=http://localhost:4000/api/auth/google/callback`
5. (Optional) Set:
   - `SERPER_API_KEY`
   - `QDRANT_URL`, `QDRANT_API_KEY`
6. Start backend:
   ```bash
   npm run dev
   ```
7. Verify health endpoint:
   - Open: `http://localhost:4000/api/health`

---

## 5) Frontend Setup (Step by Step)

1. Open second terminal in `autonomous-agent-interview/frontend`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   On PowerShell:
   ```powershell
   Copy-Item .env.example .env.local
   ```
4. Confirm `NEXT_PUBLIC_BACKEND_URL=http://localhost:4000`
5. Start frontend:
   ```bash
   npm run dev
   ```
6. Open app:
   - `http://localhost:3000`

---

## 6) First Run Flow

1. Click **Connect to Google Drive**
2. Complete Google OAuth consent in browser tab
3. Click **Choose Drive Folder** and select exactly one folder from the popup
4. Click **Use This Folder** (this resets previous index to enforce folder-only scope)
5. Click **Sync Drive Data**
6. Wait for sync status message (files discovered/processed/chunks)
7. Enter a chat task and click **Run Agent**
8. Watch live step updates
9. Review markdown final answer and citations

---

## 7) Cost-Control Defaults (Important for Interview)

This project is intentionally configured for lower cost:
- Chat model default: `gpt-4o-mini`
- Embedding model: `text-embedding-3-small`
- Max steps default: 10
- Web search returns only top few results
- Scraped text is truncated before passing to model

Recommended interview-safe usage:
- Keep tasks focused and short
- Sync only needed Drive files
- Avoid repeated broad web searches

---

## 8) Backend API Summary

- `GET /api/health`
- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `POST /api/drive/sync`
- `GET /api/drive/folders`
- `GET /api/drive/folder-selection`
- `POST /api/drive/folder-selection` body: `{ "folderId": "..." }`
- `POST /api/agent/run` body: `{ "task": "...", "maxSteps": 10 }`
- `GET /api/agent/jobs/:jobId`

---

## 9) Important Notes

- OAuth and local token files are stored under `backend/.data/`
- Folder selection is persisted in `backend/.data/selected_folder.json`
- If Google token expires, reconnect via **Connect to Google Drive**
- If you use in-memory vectors (no Qdrant), resync after backend restart
- This code is intentionally simple/minimal for assignment reliability

---

## 10) What I Need From You (If Not Ready Yet)

If you want me to fully production-wire this on your machine, share these values (redact safely if needed):
1. `OPENAI_API_KEY`
2. `GOOGLE_CLIENT_ID`
3. `GOOGLE_CLIENT_SECRET`
4. Optional `SERPER_API_KEY`
5. Optional `QDRANT_URL` + `QDRANT_API_KEY`

Then I can help you verify each endpoint and do a final smoke test sequence.
