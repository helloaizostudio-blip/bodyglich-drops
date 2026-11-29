// Scene kit: the bigger reusable moves. All stateless; call from seek(t).
import { ease, range, clamp, lerp, spring, rng } from './motion.js';

// ---- typed text: a prompt bar, a comment field, a terminal line ----
// cps = characters per second. Caret blinks until the line is done, then for `hold` seconds.
export const typeOn = (text, t, start, cps = 16, { caret = '|', hold = 0.6 } = {}) => {
  const n = Math.floor(clamp((t - start) * cps, 0, text.length));
  const done = start + text.length / cps;
  const show = t < done + hold && (t < done ? true : Math.floor((t - done) * 4) % 2 === 0);
  return text.slice(0, n) + (caret && t >= start - 0.3 && show ? caret : '');
};

// ---- whip-pan camera across scenes laid side by side ----
// stops = the time the camera ARRIVES at scene i. Scene i sits at x = i * pitch.
// const cam = whip([0, 2.4, 4.8]); world.style.transform = `translateX(${-cam.x(t)}px)`; setBlur(cam.blur(t));
export const whip = (stops, { lead = 0.3, tail = 0.2, pitch = 1920, fn = ease.inOutExpo, strength = 0.0075, max = 150 } = {}) => {
  const x = t => { let p = 0; for (let i = 1; i < stops.length; i++) p += fn(range(t, stops[i] - lead, stops[i] + tail)); return p * pitch; };
  const blur = t => Math.min(max, (Math.abs(x(t + 1 / 120) - x(t - 1 / 120)) * 60) * strength);
  const near = (t, i) => Math.abs(i * pitch - x(t)) < pitch;          // is scene i on screen?
  return { x, blur, near };
};

// ---- directional motion blur on a clipped stage. Returns set(px, axis). ----
// The stage must be overflow:hidden and W x H, so the filter only ever blurs one frame's worth of pixels.
export const mountBlur = (stage, W = 1920, H = 1080) => {
  const id = 'mb' + Math.floor(W + H);
  stage.insertAdjacentHTML('beforebegin', `<svg width="0" height="0" style="position:absolute"><filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="0 0" edgeMode="duplicate"/></filter></svg>`);
  const node = document.querySelector(`#${id} feGaussianBlur`);
  return (px, axis = 'x') => {
    node.setAttribute('stdDeviation', axis === 'x' ? `${px.toFixed(1)} 0` : `0 ${px.toFixed(1)}`);
    stage.style.filter = px > 0.6 ? `url(#${id})` : 'none';
  };
};

// ---- film grain overlay. Returns set(t). Costs render time (about 2x); drop it for drafts. ----
export const mountGrain = (parent, W = 1920, H = 1080, opacity = 0.13) => {
  parent.insertAdjacentHTML('beforeend', `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0;opacity:${opacity};mix-blend-mode:overlay;pointer-events:none"><filter id="grainf"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="1"/><feColorMatrix type="saturate" values="0"/></filter><rect width="${W}" height="${H}" filter="url(#grainf)"/></svg>`);
  const node = parent.querySelector('#grainf feTurbulence');
  return (t, fps = 30) => node.setAttribute('seed', (Math.floor(t * fps) % 97) + 1);
};

// ---- screen-in-screen zoom ----
// rect = where the inner screen sits in the outer scene {x, y, w, h}. p=0: the rect fills the frame. p=1: the whole outer scene shows.
// Apply to the outer scene with transform-origin 0 0. Run p backwards to dive IN to a screen.
// Zoom is interpolated in log space so it feels constant-speed to the eye; ease p yourself.
export const zoomTo = (rect, p, W = 1920, H = 1080) => {
  const s = Math.exp(lerp(Math.log(W / rect.w), 0, p));
  const cx = lerp(W / 2, rect.x + rect.w / 2, p), cy = lerp(H / 2, rect.y + rect.h / 2, p);
  return `translate(${cx - s * (rect.x + rect.w / 2)}px,${cy - s * (rect.y + rect.h / 2)}px) scale(${s})`;
};

// ---- isometric voxels on a canvas ----
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const c = v => Math.round(clamp(v * k, 0, 255)); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };
// cubes: [{x, y, z, color, s = 1 (0..1 pop scale), dz = 0 (extra height, for dropping in)}]. z is up.
export const drawVoxels = (ctx, cubes, { ox, oy, size = 40 }) => {
  const w = size * 0.866, h = size * 0.5;
  const sorted = [...cubes].sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z));
  for (const c of sorted) {
    const s = c.s ?? 1; if (s <= 0.001) continue;
    const cx = ox + (c.x - c.y) * w, cy = oy + (c.x + c.y) * h - (c.z + (c.dz ?? 0)) * size;
    const W2 = w * s, H2 = h * s, S = size * s, top = cy - S / 2;      // scaled about the cube's centre
    const face = (pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
    face([[cx, top - H2], [cx + W2, top], [cx, top + H2], [cx - W2, top]], shade(c.color, 1.12));          // top
    face([[cx - W2, top], [cx, top + H2], [cx, top + H2 + S], [cx - W2, top + S]], shade(c.color, 0.82));  // left
    face([[cx + W2, top], [cx, top + H2], [cx, top + H2 + S], [cx + W2, top + S]], shade(c.color, 0.62));  // right
  }
};
// Give each cube a pop-in time: build order by distance from the centre, bottom layers first.
export const buildOrder = (cubes, { start = 0, gap = 0.012, drop = 3 } = {}) => {
  const order = cubes.map((c, i) => [Math.hypot(c.x, c.y) + c.z * 2.2, i]).sort((a, b) => a[0] - b[0]);
  const at = []; order.forEach(([, i], k) => { at[i] = start + k * gap; });
  return t => cubes.map((c, i) => { const p = spring(t, at[i], { freq: 3, damp: 0.62 }); return { ...c, s: clamp(p, 0, 1.15), dz: (1 - clamp(p)) * drop }; });
};
// A small floating island with a tree, as a ready-made cube list.
export const island = (r = 3, seed = 5) => {
  const rnd = rng(seed), out = [];
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) {
    const d = Math.hypot(x, y); if (d > r + 0.3) continue;
    out.push({ x, y, z: 0, color: rnd() > 0.5 ? '#5DA83A' : '#6DB944' });
    if (d < r - 0.7) out.push({ x, y, z: -1, color: '#7A4A2A' });
    if (d < r - 1.8) out.push({ x, y, z: -2, color: '#6A3F24' });
  }
  for (let z = 1; z <= 3; z++) out.push({ x: 0, y: 0, z, color: '#7A4A2A' });
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = 4; z <= 5; z++) if (z === 4 || (x === 0 && y === 0)) out.push({ x, y, z, color: '#3F8F3A' });
  return out;
};

// ---- drifting code wall: the "it's all code underneath" background ----
export const mountCode = (parent, lines, { W = 1920, H = 1080, n = 46, seed = 9, color = '#8C7F78' } = {}) => {
  const rnd = rng(seed);
  const els = [...Array(n)].map(() => { const d = document.createElement('div'); const depth = 0.4 + rnd() * 0.6;
    d.textContent = lines[Math.floor(rnd() * lines.length)];
    d.style.cssText = `position:absolute;left:${rnd() * W - 80}px;white-space:pre;font:${Math.round(13 + depth * 14)}px Mono,monospace;color:${color};opacity:${0.12 + depth * 0.4}`;
    parent.appendChild(d); return { d, y: rnd() * H, depth }; });
  return (t, speed = 26) => els.forEach(({ d, y, depth }) => { d.style.top = ((((y - t * speed * depth) % (H + 60)) + H + 60) % (H + 60)) - 30 + 'px'; });
};

// ================= soft product-promo moves =================

// ---- words that come into focus one by one (blur + rise + opacity) ----
// const words = softWords(el); then per frame focusIn(words, t, start, { gap: 0.07 }).
// Pass out = time to start leaving; words blur away in the same order.
export const softWords = el => {
  const parts = el.textContent.split(/(\s+)/); el.textContent = '';
  return parts.filter(Boolean).map(p => {
    if (/^\s+$/.test(p)) { el.appendChild(document.createTextNode(' ')); return null; }
    const s = document.createElement('span'); s.textContent = p; s.style.cssText = 'display:inline-block;position:static;will-change:transform,filter';
    el.appendChild(s); return s;
  }).filter(Boolean);
};
export const focusIn = (words, t, start, { gap = 0.07, dur = 0.5, rise = 14, blur = 12, out = Infinity, outGap = 0.03 } = {}) =>
  words.forEach((w, i) => {
    const a = ease.outCubic(range(t, start + i * gap, start + i * gap + dur));
    const b = Number.isFinite(out) ? ease.inCubic(range(t, out + i * outGap, out + i * outGap + 0.3)) : 0;
    const v = a * (1 - b), bl = (1 - v) * blur;
    w.style.opacity = v; w.style.filter = bl > 0.2 ? `blur(${bl.toFixed(1)}px)` : 'none';
    w.style.transform = `translateY(${(1 - a) * rise - b * rise}px)`;
  });

// ---- scatter: seeded positions for cards around a clear centre box ----
// Returns [{x, y, r (deg), s (scale), rank (0..1 distance from centre, use for stagger)}] inside W x H, none overlapping `keep`.
export const scatter = (n, { W = 1920, H = 1080, keep = { x: 560, y: 380, w: 800, h: 320 }, size = 150, seed = 3, pad = 40 } = {}) => {
  const rnd = rng(seed), out = [];
  for (let tries = 0; out.length < n && tries < n * 200; tries++) {
    const x = pad + rnd() * (W - size - pad * 2), y = pad + rnd() * (H - size - pad * 2);
    const inKeep = x + size > keep.x && x < keep.x + keep.w && y + size > keep.y && y < keep.y + keep.h;
    if (inKeep || out.some(o => Math.abs(o.x - x) < size * 1.25 && Math.abs(o.y - y) < size * 1.25)) continue;
    out.push({ x, y, r: (rnd() - 0.5) * 10, s: 0.8 + rnd() * 0.4 });
  }
  const far = Math.hypot(W, H) / 2;
  return out.map(o => ({ ...o, rank: Math.hypot(o.x + size / 2 - W / 2, o.y + size / 2 - H / 2) / far }));
};

// ---- orbit: position of item i of n on a slowly turning ellipse ----
export const orbit = (i, n, t, { cx = 960, cy = 540, rx = 230, ry = 150, speed = 0.25, phase = 0 } = {}) => {
  const a = phase + (i / n) * Math.PI * 2 + t * speed;
  return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, depth: (Math.sin(a) + 1) / 2 };  // depth 1 = nearest
};

// ---- pixel field: squares on a grid that blink in and out, for a "building" background ----
export const mountPixels = (parent, { W = 1920, H = 1080, cell = 60, n = 40, seed = 6, colors = ['#3D8FC4', '#1D2433', '#5A7088'] } = {}) => {
  const rnd = rng(seed);
  const els = [...Array(n)].map(() => { const d = document.createElement('div');
    d.style.cssText = `position:absolute;left:${Math.floor(rnd() * (W / cell)) * cell}px;top:${Math.floor(rnd() * (H / cell)) * cell}px;width:${cell}px;height:${cell}px;background:${colors[Math.floor(rnd() * colors.length)]}`;
    parent.appendChild(d); return { d, at: rnd() * 2.5, life: 0.8 + rnd() * 1.6 }; });
  return (t, start = 0) => els.forEach(({ d, at, life }) => { const p = ((t - start - at) % (life + 0.6) + life + 0.6) % (life + 0.6);
    d.style.opacity = t < start + at ? 0 : p < life ? 1 : 0; d.style.transform = `scale(${p < 0.12 ? 0.6 + p / 0.3 : 1})`; });
};
