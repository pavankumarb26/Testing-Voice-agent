import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const DEFAULT_BASE_URL = 'https://omnidim.io/api/v1';
const PHONE_E164_REGEX = /^\+[1-9]\d{6,14}$/;

/**
 * Validates the incoming dispatch payload before forwarding to OmniDimension.
 * Returns an array of field-level error messages (empty if valid).
 */
export function validateDispatchBody(body) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return ['Request body must be a JSON object.'];
  }

  if (!Number.isInteger(body.agent_id) || body.agent_id <= 0) {
    errors.push('agent_id must be a positive integer.');
  }

  if (typeof body.to_number !== 'string' || !PHONE_E164_REGEX.test(body.to_number.trim())) {
    errors.push('to_number must start with "+" and a valid country code (e.g. +15551234567).');
  }

  if (body.user_id !== undefined && (!Number.isInteger(body.user_id) || body.user_id <= 0)) {
    errors.push('user_id must be a positive integer when provided.');
  }

  if (
    body.from_number_id !== undefined &&
    (!Number.isInteger(body.from_number_id) || body.from_number_id <= 0)
  ) {
    errors.push('from_number_id must be a positive integer when provided.');
  }

  if (
    body.call_context !== undefined &&
    (typeof body.call_context !== 'object' || body.call_context === null || Array.isArray(body.call_context))
  ) {
    errors.push('call_context must be a JSON object.');
  }

  if (
    body.metadata !== undefined &&
    (typeof body.metadata !== 'object' || body.metadata === null || Array.isArray(body.metadata))
  ) {
    errors.push('metadata must be a JSON object.');
  }

  if (body.__languages !== undefined) {
    const validArray =
      Array.isArray(body.__languages) &&
      body.__languages.every((item) => typeof item === 'string' && item.trim().length > 0);
    const validPipeString =
      typeof body.__languages === 'string' && body.__languages.trim().length > 0;
    if (!validArray && !validPipeString) {
      errors.push('__languages must be an array of language strings or a pipe-separated string.');
    }
  }

  if (body.__post_call_actions !== undefined) {
    if (
      typeof body.__post_call_actions !== 'object' ||
      body.__post_call_actions === null ||
      Array.isArray(body.__post_call_actions)
    ) {
      errors.push('__post_call_actions must be an object.');
    } else {
      const { email, webhook } = body.__post_call_actions;
      if (email && email.enabled) {
        if (!Array.isArray(email.recipients) || email.recipients.length === 0) {
          errors.push('__post_call_actions.email.recipients must include at least one email when enabled.');
        }
      }
      if (webhook && webhook.enabled) {
        if (typeof webhook.url !== 'string' || !/^https?:\/\/.+/i.test(webhook.url.trim())) {
          errors.push('__post_call_actions.webhook.url must be a valid http(s) URL when enabled.');
        }
      }
    }
  }

  return errors;
}

/**
 * Creates the Express app for the OmniDimension Dispatch proxy.
 * Accepts optional overrides for testing without mutating process.env.
 */
export function createApp(options = {}) {
  const app = express();
  const getApiKey = () => options.apiKey ?? process.env.OMNIDIM_API_KEY ?? '';
  const getBaseUrl = () =>
    (options.baseUrl ?? process.env.OMNIDIM_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const keyConfigured = Boolean(getApiKey().trim());
    res.json({
      ok: true,
      keyConfigured,
      baseUrl: getBaseUrl(),
    });
  });

  app.post('/api/calls/dispatch', async (req, res) => {
    const apiKey = getApiKey().trim();
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        error:
          'OMNIDIM_API_KEY is not configured on the server. Add your key to .env and restart the proxy server.',
      });
    }

    const validationErrors = validateDispatchBody(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: validationErrors.join(' '),
        validationErrors,
      });
    }

    const targetUrl = `${getBaseUrl()}/calls/dispatch`;

    try {
      const upstreamResponse = await fetchImpl(targetUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(req.body),
      });

      const rawText = await upstreamResponse.text();
      let parsedBody;
      try {
        parsedBody = rawText ? JSON.parse(rawText) : {};
      } catch {
        parsedBody = {
          success: false,
          error: rawText || `Upstream returned HTTP ${upstreamResponse.status}`,
        };
      }

      return res.status(upstreamResponse.status).json(parsedBody);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown network error';
      return res.status(502).json({
        success: false,
        error: `Failed to reach OmniDimension API: ${message}`,
      });
    }
  });

  // Serve exported Expo web build when available so web users can run on a single origin
  if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    app.use(express.static(DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  return app;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    const configured = Boolean((process.env.OMNIDIM_API_KEY || '').trim());
    console.log(
      `[OmniDimension Proxy] Listening on http://0.0.0.0:${port} (API key configured: ${configured})`
    );
  });
}
