import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleAi, getAiStatus } from './server/ai-handler';

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 200_000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function aiMiddleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const url = (req.url || '').split('?')[0];
  if (!url.startsWith('/api/ai')) {
    next();
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'GET') {
    res.end(JSON.stringify(getAiStatus()));
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  try {
    const body = JSON.parse((await readBody(req)) || '{}');
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
    if (!message) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Message is required' }));
      return;
    }
    const boardType = ['motherboard', 'controller', 'gadget'].includes(body.boardType)
      ? body.boardType
      : 'motherboard';
    const placed = Array.isArray(body.placed)
      ? body.placed
          .filter((p: unknown) => p && typeof (p as { type?: unknown }).type === 'string')
          .slice(0, 60)
          .map((p: { type: string; x?: number; y?: number }) => ({
            type: p.type,
            x: Number(p.x) || 0,
            y: Number(p.y) || 0,
          }))
      : [];
    const title = typeof body.title === 'string' ? body.title.slice(0, 80) : undefined;
    const result = await handleAi({ message, boardType, title, placed });
    res.end(JSON.stringify(result));
  } catch (err) {
    console.error('[ai] request failed', err);
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'AI request failed' }));
  }
}

function aiPlugin(): Plugin {
  return {
    name: 'circuitforge-ai',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void aiMiddleware(req, res, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void aiMiddleware(req, res, next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), aiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: [
      '.onrender.com',
      'pv-8f9432d461b9-a37l-1a46f53b-396d-403d-97a8-924284d71442.freebuff.site',
      'mm961dq2l1-3000.agent37.app',
      'localhost',
      '127.0.0.1',
    ],
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: [
      '.onrender.com',
      'pv-8f9432d461b9-a37l-1a46f53b-396d-403d-97a8-924284d71442.freebuff.site',
      'mm961dq2l1-3000.agent37.app',
      'localhost',
      '127.0.0.1',
    ],
  },
});
