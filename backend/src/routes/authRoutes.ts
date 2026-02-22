import { Request, Response, Router } from 'express';
import { getGoogleAuthUrl, saveGoogleTokens } from '../services/driveAuthService.js';

export const authRouter = Router();

// Redirect user to Google OAuth consent screen.
authRouter.get('/google', async (_req: Request, res: Response) => {
  try {
    const url = await getGoogleAuthUrl();
    res.redirect(url);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// Handle OAuth callback and store refresh/access tokens securely in local .data folder.
authRouter.get('/google/callback', async (req: Request, res: Response) => {
  const code = String(req.query.code ?? '');
  if (!code) {
    return res.status(400).send('Missing code in callback URL.');
  }

  try {
    await saveGoogleTokens(code);
    return res.send('Google Drive connected successfully. You can return to the app now.');
  } catch (error) {
    return res.status(500).send((error as Error).message);
  }
});
