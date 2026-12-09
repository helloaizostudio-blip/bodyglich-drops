// MISPRINT Ep 6: "The quick trip to the shop" (riso boil). Grandma popped out for milk in 2023. She is still out.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text, inks } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma } from './core/chars.js';
import { bedroom } from './core/stylit.js';
import { miniPhone } from './core/chat.js';

const q = (t) => Math.floor(t * 12) / 12;
const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
const pop = (t, t0, d = 0.22) => clamp((t - t0) / d);

function sfx(str, x, y, size, k, col = 'yellow', rot = -0.1) {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const sc = lerp(0.4, 1, eob(clamp(k)));
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.pink; ctx.fillText(str, 12, 12);
  ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK.line; ctx.strokeText(str, 0, 0); ctx.fillStyle = INK[col] || col; ctx.fillText(str, 0, 0);
  ctx.restore();
}
/** screen-space speech bubble with a tail toward (tx, ty) */
function bubble(str, x, y, size, k, tx, ty, fill = 'paper') {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sc = lerp(0.3, 1, eob(clamp(k))); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(str).width + size * 1.0, h = size * 1.7;
  const dx = (tx - x) / sc, dy = (ty - y) / sc;
  shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [Math.sign(dx) * w * 0.12 + 30, h / 2], [dx * 0.55, dy * 0.55], [Math.sign(dx) * w * 0.12 - 30, h / 2], [-w / 2, h / 2]], { fill: { [fill]: 1 }, line: 7, sharp: true, seed: 7000 });
  text(str, 0, 4, size, { col: 'line', normal: true });
  ctx.restore();
}
/** an old rotary phone receiver in hand (reuse mini phone + cord) */
function cord(x1, y1, x2, y2, seed = 7200) {
  const pts = []; const n = 14;
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([lerp(x1, x2, u), lerp(y1, y2, u) + Math.sin(u * 26) * 26 + 40 * Math.sin(Math.PI * u)]); }
  curve(pts, 5, { seed });
}
function wall(fill, stripe) {
  rect(-2600, -1700, 5200, 1700, { fill, line: 0, seed: 7300 });
  if (stripe) for (let x = -2600; x < 2600; x += 140) rect(x, -1700, 46, 1700, { fill: stripe, line: 0, knock: false, seed: 7301 + ((x / 140) | 0) % 5 });
  rect(-2600, 0, 5200, 900, { fill: { pink: 0.45, yellow: 0.35 }, line: 6, seed: 7310, n: 6 });
}
/** a milk carton: box with a roof top and MILK label */
function carton(x, y, s = 1, seed = 8000, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  rect(-50, -140, 100, 140, { fill: { paper: 1, blue: 0.12 }, line: 5, seed });
  shape([[-50, -140], [50, -140], [30, -190], [-30, -190]], { fill: { blue: 0.5, paper: 0.6 }, line: 5, seed: seed + 1 });
  rect(-36, -112, 72, 46, { fill: { pink: 0.8 }, line: 4, seed: seed + 2 });
  text('MILK', 0, -86, 30, { col: 'line', normal: true });
  ctx.restore();
}
/** a postcard: rotated card with sky band, palm or landmark doodle, stamp corner */
function postcard(x, y, s, rot, kind, seed = 8100) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rect(-180, -130, 360, 260, { fill: { paper: 1 }, line: 6, seed });
  rect(-160, -110, 320, 130, { fill: { blue: 0.5 }, line: 4, seed: seed + 1 });
  if (kind === 0) { // palm island
    ellipse(0, 24, 120, 26, { fill: { yellow: 1 }, line: 4, seed: seed + 2 });
    curve([[0, 20], [-14, -40], [6, -80]], 7, { seed: seed + 3 });
    for (let i = 0; i < 4; i++) curve([[6, -80], [6 + Math.cos(i * 1.6 - 0.4) * 60, -80 + Math.sin(i * 1.6 - 0.4) * 26 - 12]], 6, { seed: seed + 4 + i });
  } else if (kind === 1) { // mountain
    shape([[-120, 20], [-30, -84], [50, 20]], { fill: { pink: 0.8 }, line: 5, seed: seed + 2 });
    shape([[-46, -66], [-30, -84], [-12, -66], [-30, -56]], { fill: { paper: 1 }, line: 4, seed: seed + 3 });
  } else if (kind === 2) { // tower
    rect(-16, -84, 32, 104, { fill: { yellow: 1 }, line: 5, seed: seed + 2 });
    shape([[-26, -84], [26, -84], [0, -118]], { fill: { pink: 1 }, line: 4, seed: seed + 3 });
  } else { // desert camel-ish dunes
    ellipse(-50, 10, 90, 30, { fill: { yellow: 1 }, line: 4, seed: seed + 2 });
    ellipse(60, 18, 80, 24, { fill: { yellow: 0.8, pink: 0.2 }, line: 4, seed: seed + 3 });
    ellipse(70, -40, 16, 16, { fill: { yellow: 1 }, line: 3, seed: seed + 4 });
  }
  rect(100, -110, 56, 66, { fill: { pink: 0.6 }, line: 4, seed: seed + 9 });
  curve([[-150, 60], [-20, 60]], 4, { seed: seed + 10 }); curve([[-150, 92], [40, 92]], 4, { seed: seed + 11 });
  ctx.restore();
}
/** the corner shop front; closed = shutters, dust, cobweb */
function shop(x, y, s = 1, closed = 0, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-360, -560, 720, 560, { fill: { yellow: 0.5, paper: 0.6 }, line: 7, seed });
  rect(-380, -640, 760, 90, { fill: { pink: 1 }, line: 6, seed: seed + 1 });
  text('SHOP', 0, -576, 64, { col: 'paper' });
  rect(-300, -440, 260, 300, { fill: { blue: 0.35 }, line: 6, seed: seed + 2 });
  S.door(150, 200, 380, closed ? 0 : 0.1, { blue: 0.8 }, seed + 3, -140);
  if (closed) {
    for (let i = 0; i < 5; i++) curve([[-300, -420 + i * 60], [-40, -420 + i * 60]], 6, { seed: seed + 10 + i });
    ctx.save(); ctx.translate(0, -300); ctx.rotate(-0.12);
    rect(-170, -50, 340, 100, { fill: { paper: 1 }, line: 6, seed: seed + 20 });
    text('CLOSED', 0, 12, 56, { col: 'pink' });
    ctx.restore();
    S.cobweb(-300, -560, 1.2, 1);
  }
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // ───── L0 hook: grandma leaves the house with a tiny bag; 2023 stamp ─────
  { const st = cut(0), w23 = at('2023', 0), wm = at('milk', 0);
    add('S01', st, 'hook: street, grandma walking off with a bag, grandpa waves at the door; 2023 stamp', (lt, d, t) => {
      camLerp([0, -300, 1.0], [40, -300, 1.04], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      S.house(-520, 0, 1.0, 0.5);
      const x = -140 + (t - st) * 260;
      grandma(x, 60, 0.92, { f: 1, age: 1, mood: 'happy', bag: true, legs: 'walk', ph: t * 7, blink: blink(t) });
      grandpa(-420, 80, 0.86, { f: 1, age: 1, mood: 'happy', armR: [-40, -160], blink: blink(t, 1) });
      if (t > w23) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('2023', 540, 480, 150, eo(pop(t, w23, 0.18)), -0.08, 'blue'); }
      if (t > wm) sfx('BACK IN 5!', 700, 900, 78, pop(t, wm, 0.18), 'yellow', -0.06);
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(w23, 'stamp'); cue(wm, 'pop', { gain: 0.5 }); }
  // ───── L1 DAY 1,400 slams in ─────
  { const st = cut(1), wd = at('days', 1);
    add('S02', st, 'same street, empty horizon, grandpa still at the door; DAY 1,400 stamp; tumbleweed', (lt, d, t) => {
      camLerp([0, -300, 1.02], [20, -300, 1.08], eio(clamp(lt / d)));
      S.sky({ dusk: true }); S.ground(-2600, 2600);
      S.house(-520, 0, 1.0, 0.2);
      grandpa(-420, 80, 0.86, { f: 1, age: 1, mood: 'neutral', armR: [-40, -160], blink: blink(t) });
      S.tumbleweed(-300 + (t - st) * 520, 180, 60, (t - st) * 4);
      if (t > wd) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('DAY 1,400', 540, 760, 120, eo(pop(t, wd, 0.18)), -0.1, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wd, 'stamp'); }
  // ───── L2 she calls every night: grandpa on the phone ─────
  { const st = cut(2), wt = at('till', 2);
    add('S03', st, 'night room, grandpa on the phone; NEARLY AT THE TILL bubble from offscreen', (lt, d, t) => {
      camLerp([-100, -380, 1.3], [-100, -385, 1.4], eio(clamp(lt / d)));
      wall({ blue: 0.28, yellow: 0.15 }, { blue: 0.2 });
      const gp = grandpa(-200, 120, 0.95, { f: 1, age: 1, mood: 'neutral', armR: [150, -55], blink: blink(t) });
      miniPhone(-200 + gp[0] * 0.95, 120 + gp[1] * 0.95 - 55, 1.05, -0.15);
      cord(-200 + gp[0] * 0.95, 120 + gp[1] * 0.95, -620, 60, 7400);
      bubble('NEARLY AT THE TILL!', 620, 380, 56, pop(t, wt - 0.35, 0.2), 1120, 540);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wt, 'pop', { gain: 0.6 }); }
  // ───── L3 postcards from four countries ─────
  { const st = cut(3), w4 = at('four', 3);
    add('S04', st, 'wall of four postcards; x4 stamp', (lt, d, t) => {
      camLerp([0, -480, 1.15], [0, -485, 1.24], eio(clamp(lt / d)));
      wall({ yellow: 0.3, pink: 0.12 }, { pink: 0.15 });
      const k0 = pop(t, st + 0.1, 0.25), k1 = pop(t, st + 0.3, 0.25), k2 = pop(t, st + 0.5, 0.25), k3 = pop(t, st + 0.7, 0.25);
      if (k0 > 0) { ctx.save(); ctx.scale(eob(k0), eob(k0)); postcard(-280, -840, 1.15, -0.1, 0, 8100); ctx.restore(); }
      if (k1 > 0) { ctx.save(); ctx.scale(eob(k1), eob(k1)); postcard(300, -800, 1.15, 0.08, 1, 8140); ctx.restore(); }
      if (k2 > 0) { ctx.save(); ctx.scale(eob(k2), eob(k2)); postcard(-250, -380, 1.15, 0.06, 2, 8180); ctx.restore(); }
      if (k3 > 0) { ctx.save(); ctx.scale(eob(k3), eob(k3)); postcard(320, -340, 1.15, -0.07, 3, 8220); ctx.restore(); }
      if (t > w4) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('x4', 540, 1700, 160, eo(pop(t, w4, 0.18)), -0.1, 'pink'); }
    });
    cue(st + 0.1, 'pop', { gain: 0.4 }); cue(st + 0.3, 'pop', { gain: 0.4 }); cue(st + 0.5, 'pop', { gain: 0.4 }); cue(st + 0.7, 'pop', { gain: 0.4 }); cue(w4, 'stamp'); }
  // ───── L4 none of them have the shop ─────
  { const st = cut(4), ws = at('shop', 4);
    add('S05', st, 'push into the palm-island postcard; NO SHOP. sfx', (lt, d, t) => {
      camLerp([-280, -840, 1.6], [-280, -845, 1.9], eio(clamp(lt / d)));
      wall({ yellow: 0.3, pink: 0.12 }, { pink: 0.15 });
      postcard(-280, -840, 1.15, -0.1, 0, 8100);
      if (t > ws) sfx('NO SHOP.', 540, 760, 110, pop(t, ws, 0.15), 'pink', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(ws, 'tock', { gain: 0.5 }); }
  // ───── L5 grandpa buys the milk himself ─────
  { const st = cut(5);
    add('S06', st, 'street: grandpa trudges home holding one carton', (lt, d, t) => {
      camLerp([0, -320, 1.1], [60, -320, 1.16], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      S.house(620, 0, 1.0, 0.3);
      const x = -420 + (t - st) * 300;
      const gp = grandpa(x, 80, 0.92, { f: 1, age: 1, mood: 'neutral', legs: 'walk', ph: t * 6.5, armR: [130, -40] });
      carton(x + gp[0] * 0.92 + 10, 80 + gp[1] * 0.92 + 40, 0.8, 8300, 0.08);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.35, 'tock', { gain: 0.3 }); cue(st + 0.75, 'tock', { gain: 0.3 }); }
  // ───── L6 hallway of 1,400 cartons ─────
  { const st = cut(6), wc = at('hundred', 6);
    add('S07', st, 'hallway stacked wall-to-wall with milk cartons; x1,400 stamp', (lt, d, t) => {
      camLerp([0, -420, 1.05], [0, -425, 1.14], eio(clamp(lt / d)));
      wall({ blue: 0.2, yellow: 0.2 }, { blue: 0.15 });
      for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) {
        const x = -600 + i * 150 + (r % 2) * 40, y = 160 - r * 150;
        carton(x, y, 1.0, 8400 + r * 17 + i * 3, ((r * 9 + i) % 5 - 2) * 0.03);
      }
      const gp = grandpa(430, 140, 0.9, { f: -1, age: 1, mood: 'neutral', armR: [130, -40], blink: blink(t) });
      carton(430 - gp[0] * 0.9 - 10, 140 + gp[1] * 0.9 + 40, 0.8, 8395, -0.06);
      if (t > wc) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('x1,400', 540, 560, 140, eo(pop(t, wc, 0.18)), -0.09, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wc, 'stamp'); }
  // ───── L7 the shop closed in 2024 ─────
  { const st = cut(7), wc = at('closed', 7);
    add('S08', st, 'the shop, shuttered, CLOSED sign, cobweb', (lt, d, t) => {
      camLerp([0, -460, 1.05], [0, -465, 1.14], eio(clamp(lt / d)));
      S.sky({ dusk: true }); S.ground(-2600, 2600);
      shop(0, 360, 1.15, t > wc - 0.2 ? 1 : 1);
      S.dust(400, 340, clamp((t - st) * 0.8), 5);
      if (t > wc) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('2024', 540, 1660, 120, eo(pop(t, wc, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wc, 'thud', { gain: 0.6 }); }
  // ───── L8 nobody has told her ─────
  { const st = cut(8), wt = at('told', 8);
    add('S09', st, 'close on grandpa, deadpan to camera; ... sfx', (lt, d, t) => {
      camLerp([-80, -420, 1.8], [-80, -425, 1.95], eio(clamp(lt / d)));
      wall({ blue: 0.28, yellow: 0.15 }, { blue: 0.2 });
      grandpa(-80, 120, 1.0, { f: 1, age: 1, mood: 'sly', look: [0.4, -0.2], blink: blink(t) });
      if (t > wt) sfx('...', 660, 520, 150, pop(t, wt, 0.2), 'paper', 0);
    });
    cue(st, 'whoosh', { gain: 0.3 }); }
  // ───── L9 the doorbell rang ─────
  { const st = cut(9), wb = at('doorbell', 9);
    add('S10', st, 'front door from inside, bell ringing; DING DONG', (lt, d, t) => {
      camLerp([0, -380, 1.15], [0, -385, 1.26], eio(clamp(lt / d)));
      wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.25 });
      S.door(0, 420, 820, 0, { blue: 0.9 }, 8500);
      S.bell(330, -760, t > wb ? 1 : 0, t);
      grandpa(-430, 140, 0.9, { f: 1, age: 1, mood: t > wb ? 'shock' : 'neutral', blink: blink(t) });
      if (t > wb) sfx('DING DONG', 540, 360, 90, pop(t, wb, 0.15), 'yellow', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wb, 'ding', { gain: 0.8 }); }
  // ───── L10 it was Grandma, with one bag ─────
  { const st = cut(10), wg = at('Grandma', 10);
    add('S11', st, 'door swings open: grandma stands there with one small bag; burst', (lt, d, t) => {
      camLerp([0, -380, 1.2], [0, -385, 1.3], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.25 });
      const open = eo(pop(t, wg - 0.25, 0.3));
      if (open > 0.4) S.burst(0, -300, 700, clamp((open - 0.4) / 0.6), { yellow: 0.8 });
      S.door(0, 420, 820, open * 0.85, { blue: 0.9 }, 8500);
      if (open > 0.5) grandma(10, 130, 0.95, { f: 1, age: 1, mood: 'happy', bag: true, blink: blink(t) });
      grandpa(-430, 140, 0.9, { f: 1, age: 1, mood: 'shock', sweat: 1, blink: blink(t, 1) });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wg, 'sparkle', { gain: 0.7 }); }
  // ───── L11 she'd forgotten the milk ─────
  { const st = cut(11), wm = at('milk', 11);
    add('S12', st, 'close on grandma, cheerful; FORGOT THE MILK bubble', (lt, d, t) => {
      camLerp([0, -440, 1.4], [0, -445, 1.52], eio(clamp(lt / d)));
      wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.25 });
      grandma(0, 130, 1.0, { f: 1, age: 1, mood: 'happy', bag: true, talk: t > wm - 0.4 ? 0.6 : 0, blink: blink(t) });
      bubble('FORGOT THE MILK!', 540, 560, 60, pop(t, wm - 0.35, 0.2), 540, 900);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wm, 'pop', { gain: 0.6 }); }
  // ───── L12 she's gone back: callback, DAY 1 ─────
  { const st = cut(12), wb = at('back', 12);
    add('S13', st, 'button: same street as the hook, grandma walking off again, grandpa waving; DAY 1 stamp', (lt, d, t) => {
      camLerp([0, -300, 1.0], [60, -300, 1.06], eio(clamp(lt / d)));
      S.sky({ dusk: true }); S.ground(-2600, 2600);
      S.house(-520, 0, 1.0, 0.5);
      const x = -80 + (t - st) * 300;
      grandma(x, 60, 0.92, { f: 1, age: 1, mood: 'happy', bag: true, legs: 'walk', ph: t * 7, blink: blink(t) });
      grandpa(-420, 80, 0.86, { f: 1, age: 1, mood: 'neutral', armR: [-40, -160], blink: blink(t, 1) });
      if (t > wb) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('DAY 1', 540, 760, 130, eo(pop(t, wb, 0.18)), -0.09, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wb, 'stamp'); cue(wb + 0.3, 'tock', { gain: 0.4 }); }

  return { shots, cues: CUES };
}
