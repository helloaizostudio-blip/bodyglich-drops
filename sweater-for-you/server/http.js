// Web-standard (Request -> Response) handlers shared by Netlify Functions and the Vite dev server.

import { KnitError, checkGiftCode, checkKnit, getStatus, readConfig, startKnit } from './knit.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function fail(err) {
  if (err instanceof KnitError) return json({ error: err.message, code: err.code }, err.status);
  console.error('[knit] unexpected error', err);
  return json({ error: 'Something unexpected happened. Please try again ♡', code: 'internal' }, 500);
}

export async function handleStatus(request, env) {
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  return json(getStatus(readConfig(env)));
}

export async function handleKnit(request, env) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const config = readConfig(env);
    checkGiftCode(config, request.headers.get('x-gift-code'));
    let body;
    try {
      body = await request.json();
    } catch {
      throw new KnitError('The photo did not arrive properly. Please try again.', 400, 'bad_body');
    }
    const job = await startKnit(config, { image: body?.image, style: body?.style });
    return json(job, 202);
  } catch (err) {
    return fail(err);
  }
}

export async function handleKnitStatus(request, env) {
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  try {
    const config = readConfig(env);
    checkGiftCode(config, request.headers.get('x-gift-code'));
    const id = new URL(request.url).searchParams.get('id');
    return json(await checkKnit(config, id));
  } catch (err) {
    return fail(err);
  }
}
