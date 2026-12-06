// Stylit episode props: Grandpa's bedroom, the wardrobe of 41 identical cardigans, and a phone with the Stylit app.
// The app screen is a simple generic mock (logo + "try on"), drawn in the riso style: it shows the idea, no invented features.
import { ctx, clamp, lerp } from './lib.js';
import { INK, shape, ellipse, ellPts, rect, curve, tube, inks, stroke, smooth, wob, text, hash, BOIL } from './riso.js';
import { grandpa } from './chars.js';

export function bedroom(o = {}) {
  rect(-2600, -1700, 5200, 1700, { fill: { blue: 0.28, yellow: 0.15 }, line: 0, seed: 3000 });
  for (let x = -2600; x < 2600; x += 120) rect(x, -1700, 40, 1700, { fill: { blue: 0.22 }, line: 0, knock: false, seed: 3001 + ((x / 120) | 0) % 5 });
  rect(-2600, -360, 5200, 40, { fill: { paper: 1 }, line: 5, seed: 3010, n: 6 });
  rect(-2600, 0, 5200, 900, { fill: { pink: 0.5, yellow: 0.3 }, line: 6, seed: 3011, n: 6 });
  for (let x = -2600; x < 2600; x += 200) curve([[x, 6], [x - 50, 880]], 3, { seed: 3012 + ((x / 200) | 0) % 9 });
  // a framed picture of… a yellow cardigan
  rect(620, -1260, 260, 300, { fill: { pink: 1 }, line: 6, seed: 3020 });
  rect(650, -1230, 200, 240, { fill: { paper: 1 }, line: 4, seed: 3021 });
  cardigan(750, -1110, 0.55, 3022);
  // rug
  ellipse(0, 160, 700, 90, { fill: { pink: 0.8, yellow: 0.3 }, line: 6, n: 26, seed: 3030 });
}
/** one cardigan on a hanger (centre x, top y) */
export function cardigan(x, y, s = 1, seed = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  curve([[0, -30], [0, -6]], 4, { seed: seed + 1 }); curve([[-60, 10], [0, -10], [60, 10]], 5, { seed: seed + 2 });
  shape([[-60, 10], [-90, 60], [-80, 200], [80, 200], [90, 60], [60, 10], [20, 6], [0, 60], [-20, 6]], { fill: { yellow: 1 }, line: 5, seed: seed + 3 });
  for (let i = 0; i < 3; i++) ellipse(8, 90 + i * 34, 5, 5, { fill: { blue: 1 }, line: 2.5, seed: seed + 4 + i });
  ctx.restore();
}
/** the wardrobe: two doors (open 0..1), a rail of 41 identical yellow cardigans packed tight */
export function wardrobe(x, y, s = 1, open = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-520, -1180, 1040, 1180, { fill: { pink: 0.4, yellow: 0.6 }, line: 7, seed: 3100 });
  rect(-480, -1140, 960, 1080, { fill: { line: 0.85 }, line: 5, seed: 3101 });
  curve([[-470, -1060], [470, -1060]], 9, { seed: 3102 });
  const n = o.count ?? 41;
  for (let i = 0; i < n; i++) { const cx = -450 + (i + 0.5) * (900 / n); ctx.save(); ctx.translate(cx, -1040); ctx.scale(0.95, 2.4); cardigan(0, 0, 1, 3110 + (i % 13)); ctx.restore(); }
  // bottom shelf: identical blue bowler hats
  rect(-480, -380, 960, 26, { fill: { paper: 1, yellow: 0.3 }, line: 5, seed: 3103 });
  for (let i = 0; i < 7; i++) { const hx = -400 + i * 133; shape([[hx - 50, -240], [hx - 40, -300], [hx - 16, -326], [hx + 16, -326], [hx + 40, -300], [hx + 50, -240]], { fill: { blue: 1 }, line: 5, seed: 3104 + i }); shape([[hx - 66, -240], [hx + 66, -240], [hx + 60, -226], [hx - 60, -226]], { fill: { blue: 1 }, line: 4, seed: 3111 + i }); }
  for (let i = 0; i < 9; i++) { const bx = -420 + i * 105; ellipse(bx, -90, 40, 20, { fill: { blue: 1, pink: 0.7 }, line: 4, seed: 3170 + i }); }
  if (o.tags) for (let i = 0; i < n; i += 5) { const cx = -450 + (i + 0.5) * (900 / n); rect(cx - 16, -780, 34, 26, { fill: { paper: 1 }, line: 3, seed: 3150 + i }); text(String(i + 1), cx, -767, 18, { col: 'line' }); }
  // doors swing toward us: drawn as narrowing panels
  const w = 520 * Math.cos(open * 1.35);
  [-1, 1].forEach((sg, k) => { const hx = sg * 520; shape([[hx, -1180], [hx - sg * w, -1190 - Math.sin(open * 1.35) * 40], [hx - sg * w, 10 + Math.sin(open * 1.35) * 30], [hx, 0]], { fill: { pink: 0.5, yellow: 0.6 }, line: 6, sharp: true, seed: 3160 + k }); if (w > 80) ellipse(hx - sg * w * 0.85, -600, 12, 12, { fill: { yellow: 1 }, line: 4, seed: 3162 + k }); });
  ctx.restore();
}
/** a phone in a hand-ish grip, screen showing the Stylit app; outfit: which look Grandpa wears on screen; k = screen swipe progress */
export function phone(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0);
  shape([[-170, -330], [170, -330], [180, -310], [180, 320], [160, 340], [-160, 340], [-180, 320], [-180, -310]], { fill: { line: 1 }, line: 6, seed: 3200 });
  const scr = new Path2D(); scr.rect(-150, -290, 300, 600);
  ctx.save(); ctx.clip(scr);
  inks(scr, { paper: 1, yellow: 0.15 });
  // header: the Stylit wordmark
  rect(-160, -300, 320, 90, { fill: { pink: 1 }, line: 0, seed: 3201 });
  text('Stylit', 0, -250, 64, { col: 'paper', normal: true, shadow: 'line' });
  if (o.screen === 'download') {
    text('GET', 0, -40, 70, { col: 'line' }); rect(-110, 40, 220, 34, { fill: { paper: 1 }, line: 4, seed: 3202 }); rect(-110, 40, 220 * clamp(o.k ?? 1), 34, { fill: { blue: 1 }, line: 0, seed: 3203 });
  } else if (o.screen === 'camera') {
    for (let k = 0; k < 4; k++) curve([[-110 + (k % 2) * 220, -150 + Math.floor(k / 2) * 380], [-110 + (k % 2) * 220 + (k % 2 ? -40 : 40), -150 + Math.floor(k / 2) * 380]], 6, { seed: 3204 + k });
    ctx.save(); ctx.translate(0, 230); grandpa(0, 0, 0.42, { f: 1, age: 1, mood: 'neutral', armR: [10, 10], outfit: 'cardigan' }); ctx.restore();
    ellipse(0, 270, 30, 30, { fill: { paper: 1 }, line: 5, seed: 3208 });
  } else {
    // try-on result: Grandpa in the current look, an outfit strip below, a "try on" button
    ctx.save(); ctx.translate((o.slide || 0) * -300, 0);
    ctx.save(); ctx.translate(0, 170); grandpa(0, 0, 0.42, { f: 1, age: 1, mood: o.mood || 'neutral', armR: [10, 10], outfit: o.outfit || 'cardigan' }); ctx.restore();
    ctx.restore();
    ['suit', 'leather', 'tux'].forEach((k, i) => { const on = k === o.outfit; rect(-130 + i * 92, 200, 76, 76, { fill: on ? { yellow: 1 } : { paper: 1, blue: 0.2 }, line: on ? 6 : 4, seed: 3210 + i }); rect(-108 + i * 92, 216, 32, 44, { fill: k === 'suit' ? { blue: 1 } : { line: 0.9 }, line: 3, seed: 3214 + i }); });
    rect(-100, 270, 200, 36, { fill: { blue: 1 }, line: 4, seed: 3220 }); text('TRY ON', 0, 288, 26, { col: 'paper', normal: true });
    if (o.sparkle) for (let i = 0; i < 6; i++) { const a = i + BOIL * 0.7, r = 120 + (i % 2) * 30; shape([[Math.cos(a) * r, -30 + Math.sin(a) * r - 16], [Math.cos(a) * r + 6, -30 + Math.sin(a) * r], [Math.cos(a) * r, -30 + Math.sin(a) * r + 16], [Math.cos(a) * r - 6, -30 + Math.sin(a) * r]], { fill: { yellow: 1 }, line: 3, seed: 3230 + i }); }
  }
  ctx.restore();
  ellipse(0, 316, 40, 6, { fill: { paper: 0.6 }, line: 0, seed: 3240 });
  ctx.restore();
}
