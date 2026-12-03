// Talks to our own backend (/api/*). The AI provider key lives only on the server.

const POLL_MS = 2000;
const TIMEOUT_MS = 4 * 60 * 1000;

function giftCode() {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('k');
    if (fromUrl) sessionStorage.setItem('gift-code', fromUrl);
    return fromUrl || sessionStorage.getItem('gift-code') || '';
  } catch {
    return '';
  }
}

async function request(path, init = {}) {
  let res;
  try {
    res = await fetch(path, {
      ...init,
      headers: { 'x-gift-code': giftCode(), ...(init.headers || {}) },
    });
  } catch {
    throw new Error('Looks like the internet slipped away for a second. Check your connection and try again ♡');
  }
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const err = new Error(body?.error || 'The sweater machine hiccuped. Please try again ♡');
    err.code = body?.code;
    throw err;
  }
  return body;
}

export async function fetchStatus() {
  try {
    return await request('/api/status');
  } catch {
    // Backend not reachable (e.g. static hosting without functions) — treat as not configured.
    return { configured: false, provider: null, unreachable: true };
  }
}

export async function knitSweater({ image, style, signal }) {
  const { id } = await request('/api/knit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image, style }),
    signal,
  });

  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    await sleep(POLL_MS, signal);
    const result = await request(`/api/knit-status?id=${encodeURIComponent(id)}`, { signal });
    if (result.status === 'succeeded') return result.image;
    if (result.status === 'failed') throw new Error(result.error || 'A stitch slipped. Please try again ♡');
  }
  throw new Error('Knitting took longer than expected. Please try again ♡');
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
}
