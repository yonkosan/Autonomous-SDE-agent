import { promises as fs } from 'fs';
import path from 'path';
import { google } from 'googleapis';
import { Credentials } from 'google-auth-library';
import { config } from '../config.js';

const dataDir = path.resolve(process.cwd(), '.data');
const tokenPath = path.join(dataDir, 'google_tokens.json');

function createOAuthClient() {
  if (!config.googleClientId || !config.googleClientSecret || !config.googleRedirectUri) {
    throw new Error('Google OAuth env vars are missing. Check GOOGLE_CLIENT_ID/SECRET/REDIRECT_URI.');
  }

  return new google.auth.OAuth2(config.googleClientId, config.googleClientSecret, config.googleRedirectUri);
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
}

export async function getGoogleAuthUrl(): Promise<string> {
  const oauth2Client = createOAuthClient();

  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/drive.readonly']
  });
}

export async function saveGoogleTokens(code: string): Promise<void> {
  const oauth2Client = createOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);

  await ensureDataDir();
  await fs.writeFile(tokenPath, JSON.stringify(tokens, null, 2), 'utf-8');
}

export async function getAuthorizedGoogleClient() {
  const oauth2Client = createOAuthClient();

  try {
    const content = await fs.readFile(tokenPath, 'utf-8');
    oauth2Client.setCredentials(JSON.parse(content));
  } catch {
    throw new Error('Google Drive is not connected. Open /api/auth/google first.');
  }

  oauth2Client.on('tokens', async (tokens: Credentials) => {
    if (Object.keys(tokens).length === 0) return;

    const current = await readStoredTokens();
    const merged = { ...current, ...tokens };
    await ensureDataDir();
    await fs.writeFile(tokenPath, JSON.stringify(merged, null, 2), 'utf-8');
  });

  return oauth2Client;
}

async function readStoredTokens(): Promise<Record<string, unknown>> {
  try {
    const content = await fs.readFile(tokenPath, 'utf-8');
    return JSON.parse(content);
  } catch {
    return {};
  }
}
