// Shared motion helpers. Everything is a pure function of time: no state, no Math.random.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, p) => a + (b - a) * p;

// Easing curves. Default for almost everything: outExpo or outCubic (fast out, slow in).
export const ease = {
  linear: p => p,
  inCubic: p => p * p * p,
  outCubic: p => 1 - Math.pow(1 - p, 3),
  inOutCubic: p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  outQuart: p => 1 - Math.pow(1 - p, 4),
  inQuart: p => p * p * p * p,
  inOutQuart: p => (p < 0.5 ? 8 * p ** 4 : 1 - Math.pow(-2 * p + 2, 4) / 2),
  outExpo: p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inExpo: p => (p <= 0 ? 0 : Math.pow(2, 10 * p - 10)),
  inOutExpo: p =>
    p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2,
  // Overshoot then settle. s = how far past the target it goes.
  outBack: (p, s = 1.70158) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2),
  inBack: (p, s = 1.70158) => (s + 1) * p * p * p - s * p * p,
  outElastic: p =>
    p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
};

// Clamped 0..1 progress of t between start and end.
export const range = (t, start, end) => clamp((t - start) / (end - start));

// Value at time t for a move that starts at `start` and lasts `dur`.
export const tween = (t, start, dur, from, to, fn = ease.outExpo) =>
  lerp(from, to, fn(clamp((t - start) / dur)));

// Chain of keyframes: keys([[time, value, easeIntoThisKey?], ...]).
export const keys = (t, frames) => {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1, fn = ease.outExpo] = frames[i];
    const [t0, v0] = frames[i - 1];
    if (t <= t1) return lerp(v0, v1, fn(clamp((t - t0) / (t1 - t0))));
  }
  return frames[frames.length - 1][1];
};

// Damped spring from 0 to 1, closed form (stateless). Use for pops and bouncy arrivals.
export const spring = (t, start, { freq = 3.2, damp = 0.45 } = {}) => {
  const x = t - start;
  if (x <= 0) return 0;
  const w = freq * 2 * Math.PI;
  const wd = w * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * w * x) * (Math.cos(wd * x) + ((damp * w) / wd) * Math.sin(wd * x));
};

// Start time of item i in a staggered group.
export const stagger = (start, i, gap = 0.06) => start + i * gap;

// Is t inside [start, end)? Use to switch shots on and off.
export const during = (t, start, end) => t >= start && t < end;

// Seeded random (mulberry32). rng(7)() gives the same sequence every render.
export const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};

// Smooth, repeatable 1D noise for drift and handheld camera. Returns -1..1.
export const noise = (x, seed = 1) => {
  const h = n => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u);
};

// Split an element's text into inline-block spans so each piece can move.
// mode "words" | "chars" | "lines" (lines = split on \n). Returns the inner spans.
// Each piece sits in an overflow:hidden wrapper so translateY(110%) is a mask reveal.
export const split = (el, mode = 'words') => {
  const text = el.textContent;
  el.textContent = '';
  const parts = mode === 'chars' ? [...text] : mode === 'lines' ? text.split('\n') : text.split(/(\s+)/);
  const out = [];
  for (const part of parts) {
    if (mode !== 'lines' && /^\s+$/.test(part)) {
      el.appendChild(document.createTextNode(mode === 'chars' ? ' ' : ' '));
      continue;
    }
    const mask = document.createElement('span');
    mask.style.cssText = `display:${mode === 'lines' ? 'block' : 'inline-block'};overflow:hidden;vertical-align:top;padding:0.12em 0.04em;margin:-0.12em -0.04em;`;
    const inner = document.createElement('span');
    inner.style.cssText = `display:${mode === 'lines' ? 'block' : 'inline-block'};will-change:transform;`;
    inner.textContent = part;
    mask.appendChild(inner);
    el.appendChild(mask);
    out.push(inner);
  }
  return out;
};

// Set transform + opacity in one call. Units: px for x/y, deg for rotation.
export const place = (el, { x = 0, y = 0, s = 1, sx, sy, r = 0, o, blur, origin } = {}) => {
  el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx ?? s},${sy ?? s})`;
  if (o !== undefined) el.style.opacity = o;
  if (blur !== undefined) el.style.filter = blur > 0.01 ? `blur(${blur}px)` : 'none';
  if (origin) el.style.transformOrigin = origin;
};

// Motion blur stand-in: blur proportional to speed. Pass the same position function twice.
export const speedBlur = (fn, t, k = 0.012, dt = 1 / 60) => Math.abs(fn(t + dt) - fn(t - dt)) * k / (2 * dt) ;

// Count a number up. fmt gets the raw value.
export const count = (t, start, dur, to, fmt = v => Math.round(v).toLocaleString('en-US')) =>
  fmt(tween(t, start, dur, 0, to, ease.outCubic));

// Beat helpers, for syncing to music once the tempo is known.
export const beat = (bpm, n, offset = 0) => offset + (n * 60) / bpm;
export const pulse = (t, bpm, offset = 0, sharp = 6) => {
  const p = (((t - offset) * bpm) / 60) % 1;
  return Math.exp(-sharp * (p < 0 ? p + 1 : p));
};
