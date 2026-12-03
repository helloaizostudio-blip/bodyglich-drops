import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { handleKnit, handleKnitStatus, handleStatus } from './server/http.js';

// Serves the same /api/* handlers the Netlify Functions use, so `npm run dev` and
// `npm run preview` work end-to-end locally with keys from `.env` (never bundled to the client).
function localApi() {
  let env = {};
  const routes = {
    '/api/status': handleStatus,
    '/api/knit': handleKnit,
    '/api/knit-status': handleKnitStatus,
  };

  const middleware = async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    const handler = routes[url.pathname];
    if (!handler) return next();
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
      });
      const response = await handler(request, { ...process.env, ...env });
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (err) {
      next(err);
    }
  };

  return {
    name: 'sweater-local-api',
    configResolved(config) {
      // '' prefix => load ALL vars from .env, but only into the server process.
      env = loadEnv(config.mode, config.root, '');
    },
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) =>
  mode === 'single'
    ? {
        // `npm run build:single` -> one self-contained HTML file you can send as a file.
        plugins: [react(), viteSingleFile()],
        base: './',
        build: { outDir: 'dist-single', emptyOutDir: true },
      }
    : {
        plugins: [react(), localApi()],
        server: { host: true },
        preview: { host: true },
      },
);
