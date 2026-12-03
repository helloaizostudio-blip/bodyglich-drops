// Provider-agnostic "knitting" core. Runs ONLY on the server (Netlify Functions or the
// Vite dev server) so API keys never reach the browser.
//
// Flow (async, so it works within short serverless time limits):
//   POST /api/knit            -> start an edit job, returns { id }
//   GET  /api/knit-status?id  -> { status: 'processing' | 'succeeded' | 'failed', image?, error? }
//
// Providers:
//   - replicate : FLUX.1 Kontext (black-forest-labs/flux-kontext-pro) — identity-preserving photo edits
//   - openai    : OpenAI Responses API + image_generation tool (gpt-image-1, input_fidelity "high"),
//                 run in background mode and polled.

import { buildPrompt, isValidStyle } from './styles.js';

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // after base64 decoding

export class KnitError extends Error {
  constructor(message, status = 500, code = 'knit_error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

export function readConfig(env = process.env) {
  const replicateKey = (env.REPLICATE_API_TOKEN || '').trim();
  const openaiKey = (env.OPENAI_API_KEY || '').trim();
  const wanted = (env.AI_PROVIDER || 'auto').trim().toLowerCase();

  let provider = null;
  if (wanted === 'replicate') provider = replicateKey ? 'replicate' : null;
  else if (wanted === 'openai') provider = openaiKey ? 'openai' : null;
  else provider = replicateKey ? 'replicate' : openaiKey ? 'openai' : null;

  return {
    provider,
    replicateKey,
    openaiKey,
    replicateModel: (env.REPLICATE_MODEL || 'black-forest-labs/flux-kontext-pro').trim(),
    openaiModel: (env.OPENAI_MODEL || 'gpt-4.1').trim(),
    openaiImageModel: (env.OPENAI_IMAGE_MODEL || '').trim(),
    giftCode: (env.GIFT_CODE || '').trim(),
  };
}

export function getStatus(config) {
  return {
    configured: Boolean(config.provider),
    provider: config.provider,
    locked: Boolean(config.giftCode),
  };
}

export function checkGiftCode(config, provided) {
  if (!config.giftCode) return;
  if ((provided || '').trim() !== config.giftCode) {
    throw new KnitError(
      'This little gift is locked. Please open it using the exact link you were sent ♡',
      401,
      'locked',
    );
  }
}

function requireProvider(config) {
  if (!config.provider) {
    throw new KnitError(
      'The sweater machine is not set up yet: no AI API key is configured on the server.',
      503,
      'not_configured',
    );
  }
}

// ---------------------------------------------------------------------------
// Input validation
// ---------------------------------------------------------------------------

function parseDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') throw new KnitError('No photo was received.', 400, 'bad_image');
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new KnitError('That photo format is not supported. Please try a JPG or PNG.', 400, 'bad_image');
  const bytes = Math.floor((match[2].length * 3) / 4);
  if (bytes > MAX_IMAGE_BYTES) throw new KnitError('That photo is too large. Please pick a smaller one.', 413, 'too_large');
  return { mime: match[1], base64: match[2], bytes };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function startKnit(config, { image, style }) {
  requireProvider(config);
  if (!isValidStyle(style)) throw new KnitError('Unknown sweater style.', 400, 'bad_style');
  const parsed = parseDataUrl(image);
  const prompt = buildPrompt(style);

  if (config.provider === 'replicate') return startReplicate(config, parsed, image, prompt);
  return startOpenAI(config, image, prompt);
}

export async function checkKnit(config, id) {
  requireProvider(config);
  if (typeof id !== 'string' || !/^(rp|oa)_[A-Za-z0-9_-]{4,200}$/.test(id)) {
    throw new KnitError('Unknown knitting job.', 400, 'bad_id');
  }
  const [prefix, ...rest] = id.split('_');
  const rawId = rest.join('_');
  if (prefix === 'rp') return checkReplicate(config, rawId);
  return checkOpenAI(config, rawId);
}

// ---------------------------------------------------------------------------
// Replicate (FLUX.1 Kontext)
// ---------------------------------------------------------------------------

const REPLICATE = 'https://api.replicate.com/v1';

async function replicateFetch(config, path, init = {}) {
  if (!config.replicateKey) throw new KnitError('Replicate is not configured.', 503, 'not_configured');
  const res = await safeFetch('Replicate', `${REPLICATE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${config.replicateKey}`, ...(init.headers || {}) },
  });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { detail: text };
  }
  if (!res.ok) throw providerError('Replicate', res.status, body?.detail || body?.title || text);
  return body;
}

async function uploadToReplicate(config, parsed) {
  const buffer = Buffer.from(parsed.base64, 'base64');
  const form = new FormData();
  const ext = parsed.mime.split('/')[1];
  form.append('content', new Blob([buffer], { type: parsed.mime }), `photo.${ext}`);
  const file = await replicateFetch(config, '/files', { method: 'POST', body: form });
  const url = file?.urls?.get;
  if (!url) throw new KnitError('Could not upload the photo to the AI service.', 502, 'upload_failed');
  return url;
}

async function startReplicate(config, parsed, dataUrl, prompt) {
  // Small images can go inline as a data URI; larger ones go through Replicate's file API.
  const inputImage = parsed.bytes <= 250 * 1024 ? dataUrl : await uploadToReplicate(config, parsed);

  const model = config.replicateModel;
  const isVersion = /^[a-f0-9]{64}$/.test(model);
  const path = isVersion ? '/predictions' : `/models/${model}/predictions`;
  const payload = {
    ...(isVersion ? { version: model } : {}),
    input: {
      prompt,
      input_image: inputImage,
      aspect_ratio: 'match_input_image',
      output_format: 'jpg',
      safety_tolerance: 2,
    },
  };

  const prediction = await replicateFetch(config, path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!prediction?.id) throw new KnitError('The AI service did not start the job.', 502, 'start_failed');
  return { id: `rp_${prediction.id}`, provider: 'replicate' };
}

async function checkReplicate(config, rawId) {
  const p = await replicateFetch(config, `/predictions/${encodeURIComponent(rawId)}`);
  if (p.status === 'starting' || p.status === 'processing') return { status: 'processing' };
  if (p.status === 'succeeded') {
    const url = Array.isArray(p.output) ? p.output[0] : p.output;
    if (!url) throw new KnitError('The AI finished but returned no photo.', 502, 'empty_output');
    return { status: 'succeeded', image: await urlToDataUrl(url) };
  }
  return { status: 'failed', error: friendlyFailure(p.error) };
}

async function urlToDataUrl(url) {
  // Inline the result so the browser can show, download and share it without CORS trouble
  // (and so it never depends on a temporary provider URL).
  const res = await safeFetch('the image host', url);
  if (!res.ok) throw new KnitError('Could not fetch the finished photo.', 502, 'fetch_output');
  const type = res.headers.get('content-type') || 'image/jpeg';
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${type};base64,${buf.toString('base64')}`;
}

// ---------------------------------------------------------------------------
// OpenAI (Responses API, background mode, image_generation tool)
// ---------------------------------------------------------------------------

const OPENAI = 'https://api.openai.com/v1';

async function openaiFetch(config, path, init = {}) {
  if (!config.openaiKey) throw new KnitError('OpenAI is not configured.', 503, 'not_configured');
  const res = await safeFetch('OpenAI', `${OPENAI}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${config.openaiKey}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { error: { message: text } };
  }
  if (!res.ok) throw providerError('OpenAI', res.status, body?.error?.message || text, body?.error?.code);
  return body;
}

async function startOpenAI(config, dataUrl, prompt) {
  const tool = {
    type: 'image_generation',
    input_fidelity: 'high', // keeps faces & identity much closer to the original
    quality: 'high',
    size: 'auto',
    output_format: 'jpeg',
    output_compression: 90,
  };
  if (config.openaiImageModel) tool.model = config.openaiImageModel;

  const response = await openaiFetch(config, '/responses', {
    method: 'POST',
    body: JSON.stringify({
      model: config.openaiModel,
      background: true,
      store: true,
      instructions:
        'You are a meticulous photo retoucher. Always call the image generation tool to edit the provided photo exactly as requested. Never change who the person is.',
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: prompt },
            { type: 'input_image', image_url: dataUrl },
          ],
        },
      ],
      tools: [tool],
      tool_choice: { type: 'image_generation' },
    }),
  });
  if (!response?.id) throw new KnitError('The AI service did not start the job.', 502, 'start_failed');
  return { id: `oa_${response.id}`, provider: 'openai' };
}

async function checkOpenAI(config, rawId) {
  const r = await openaiFetch(config, `/responses/${encodeURIComponent(rawId)}`);
  if (r.status === 'queued' || r.status === 'in_progress') return { status: 'processing' };
  if (r.status === 'completed') {
    const call = (r.output || []).find((o) => o.type === 'image_generation_call' && o.result);
    if (!call) {
      return {
        status: 'failed',
        error: "The AI didn't want to edit this particular photo. Try another one where you're clearly visible ♡",
      };
    }
    const fmt = call.output_format || 'jpeg';
    return { status: 'succeeded', image: `data:image/${fmt};base64,${call.result}` };
  }
  return { status: 'failed', error: friendlyFailure(r.error?.message || r.incomplete_details?.reason) };
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

async function safeFetch(name, url, init) {
  try {
    return await fetch(url, init);
  } catch (err) {
    console.error(`[knit] could not reach ${name}:`, err?.cause?.code || err?.message);
    throw new KnitError('Could not reach the sweater machine right now. Please try again in a moment ♡', 502, 'unreachable');
  }
}

function providerError(name, status, detail, code) {
  const d = String(detail || '').slice(0, 300);
  console.error(`[knit] ${name} error ${status}: ${d}`);
  if (status === 401 || status === 403) {
    return new KnitError(`The ${name} API key was rejected. Please check the key on the server.`, 502, 'bad_key');
  }
  if (status === 402 || code === 'insufficient_quota' || /billing|credit|quota/i.test(d)) {
    return new KnitError(`The ${name} account is out of credits. Top it up and try again.`, 502, 'no_credit');
  }
  if (status === 429) {
    return new KnitError('The sweater machine is a little busy. Wait a moment and try again ♡', 429, 'rate_limited');
  }
  if (code === 'moderation_blocked' || /safety|moderation|nsfw|flagged/i.test(d)) {
    return new KnitError(
      "The AI was a bit shy about this photo. Try another one, ideally a clear photo from the waist up ♡",
      422,
      'moderation',
    );
  }
  return new KnitError('The sweater machine hiccuped. Please try again in a moment.', 502, 'provider_error');
}

function friendlyFailure(detail) {
  const d = String(detail || '');
  if (d) console.error(`[knit] job failed: ${d.slice(0, 300)}`);
  if (/safety|moderation|nsfw|flagged|sensitive/i.test(d)) {
    return "The AI was a bit shy about this photo. Try another one, ideally a clear photo from the waist up ♡";
  }
  return 'A stitch slipped while knitting. Please try again ♡';
}
