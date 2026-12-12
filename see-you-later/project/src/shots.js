// MISPRINT Ep 9: "See you later (2019)". Grandson said it. Grandpa took it literally. Six years ago.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text, inks } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma, ghost, kid } from './core/chars.js';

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
function wall(fill, stripe) {
  rect(-2600, -1700, 5200, 1700, { fill, line: 0, seed: 7300 });
  if (stripe) for (let x = -2600; x < 2600; x += 140) rect(x, -1700, 46, 1700, { fill: stripe, line: 0, knock: false, seed: 7301 + ((x / 140) | 0) % 5 });
  rect(-2600, 0, 5200, 900, { fill: { pink: 0.4, yellow: 0.3 }, line: 6, seed: 7310, n: 6 });
}
// kid and grandpa walking helper — returns kid x (absolute)
function pair(t, o = {}) {
  const kx = o.kx !== undefined ? o.kx : -200;
  const gx = o.gx !== undefined ? o.gx : -500;
  kid(kx, 80, 0.88, { f: 1, mood: o.km || 'neutral', legs: o.legs || null, ph: t * 7, blink: blink(t), ...(o.kst || {}) });
  grandpa(gx, 80, 0.92, { f: 1, age: 1, mood: o.gm || 'happy', legs: o.legs || null, ph: t * 7 + 0.4, armR: [-30, -160], blink: blink(t, 1), ...(o.gst || {}) });
}
function suitcase(x, y, s = 1, seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-80, -80, 160, 110, { fill: { blue: 0.8 }, line: 5, seed });
  rect(-40, -100, 80, 20, { fill: { blue: 0.8 }, line: 4, seed: seed + 1 });
  curve([[-40, -100], [-30, -124], [30, -124], [40, -100]], 5, { seed: seed + 2 });
  ctx.restore();
}
function plane(x, y, s = 1, seed = 8100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[-200, 0], [-40, -30], [160, -30], [200, 0], [160, 30], [-40, 30]], { fill: { paper: 1 }, line: 5, seed });
  shape([[-40, -30], [20, -90], [40, -90], [20, -30]], { fill: { paper: 1 }, line: 4, seed: seed + 1 });
  shape([[-100, 30], [-40, 120], [-20, 120], [-60, 30]], { fill: { paper: 1 }, line: 4, seed: seed + 2 });
  ellipse(160, 0, 30, 20, { fill: { blue: 0.5 }, line: 3, seed: seed + 3 });
  for (let i = 0; i < 4; i++) ellipse(-120 + i * 70, 0, 14, 10, { fill: { blue: 0.5 }, line: 3, seed: seed + 4 + i });
  ctx.restore();
}
function maple(x, y, s = 1, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[0, -80], [30, -30], [80, -40], [50, 10], [90, 50], [30, 50], [0, 100], [-30, 50], [-90, 50], [-50, 10], [-80, -40], [-30, -30]], { fill: { pink: 1 }, line: 5, seed });
  ctx.restore();
}
function cardigan(x, y, s = 1, seed = 8300, sway = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(sway); ctx.scale(s, s);
  shape([[-70, -80], [70, -80], [90, 20], [70, 120], [-70, 120], [-90, 20]], { fill: { yellow: 1 }, line: 5, seed });
  shape([[-70, -80], [-10, -40], [-10, 120], [-70, 120]], { fill: { yellow: 1, pink: 0.2 }, line: 0, knock: false, seed: seed + 1 });
  for (let i = 0; i < 4; i++) ellipse(0, -40 + i * 40, 7, 7, { fill: { blue: 1 }, line: 3, seed: seed + 2 + i });
  shape([[-90, 20], [-120, 80], [-100, 100], [-70, 60]], { fill: { yellow: 1 }, line: 4, seed: seed + 10 });
  shape([[90, 20], [120, 80], [100, 100], [70, 60]], { fill: { yellow: 1 }, line: 4, seed: seed + 11 });
  ctx.restore();
}
function door(x, y, s = 1, color = { pink: 1 }, seed = 8400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-100, -300, 200, 300, { fill: color, line: 5, seed });
  ellipse(60, -150, 10, 10, { fill: { line: 1 }, line: 3, seed: seed + 1 });
  rect(-80, -40, 160, 40, { fill: { paper: 1 }, line: 4, seed: seed + 2 });
  text('WELCOME', 0, -14, 18, { col: 'line', normal: true });
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // ───── L0 hook: street 2019, grandson waves off, Grandpa behind him; SINCE 2019 stamp ─────
  { const st = cut(0), w19 = at('2019', 0), wl = at('later', 0);
    add('S01', st, 'hook: grandson on street waving goodbye, grandpa 40cm behind; SINCE 2019 stamp', (lt, d, t) => {
      camLerp([0, -300, 1.0], [60, -300, 1.08], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      S.house(620, 0, 1.0, 0);
      kid(100, 80, 0.9, { f: -1, mood: 'happy', armL: [-80, -180], blink: blink(t) });
      grandpa(-220, 80, 0.92, { f: 1, age: 1, mood: 'happy', armR: [120, -40], blink: blink(t, 1) });
      if (t > wl) bubble('SEE YOU LATER!', 540, 460, 60, pop(t, wl - 0.3, 0.2), 380, 760);
      if (t > w19) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 2019', 540, 1680, 110, eo(pop(t, w19, 0.18)), -0.08, 'blue'); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(wl, 'pop', { gain: 0.5 }); cue(w19, 'stamp'); }
  // ───── L1 Grandpa took it literally — close on Grandpa, deadpan ─────
  { const st = cut(1), wl = at('literally', 1);
    add('S02', st, 'close on grandpa, deadpan to camera; LITERALLY sfx', (lt, d, t) => {
      camLerp([-220, -400, 1.5], [-220, -405, 1.62], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      grandpa(-220, 80, 1.05, { f: 1, age: 1, mood: 'sly', blink: blink(t) });
      if (t > wl) sfx('LITERALLY.', 540, 1680, 90, pop(t, wl, 0.18), 'pink', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wl, 'tock', { gain: 0.6 }); }
  // ───── L2 three parallel walks: home, work, holiday ─────
  { const st = cut(2), wh = at('home.', 2), ww = at('work.', 2), wv = at('holiday.', 2);
    add('S03', st, 'triptych: home (house), work (office), holiday (palms); grandson + grandpa in each', (lt, d, t) => {
      camLerp([0, -400, 0.85], [0, -405, 0.9], eio(clamp(lt / d)));
      // panel 1: home
      ctx.save(); ctx.translate(-760, 0);
      wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.2 });
      S.house(200, 0, 0.85, 0.3);
      pair(t, { kx: -60, gx: -280, legs: 'walk', km: 'happy' });
      ctx.restore();
      // panel 2: work
      ctx.save(); ctx.translate(0, 0);
      wall({ blue: 0.3, paper: 0.6 }, { blue: 0.2 });
      for (let i = 0; i < 3; i++) rect(-320 + i * 220, -500, 140, 500, { fill: { blue: 0.5, paper: 0.5 }, line: 5, seed: 8500 + i });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) rect(-290 + i * 220 + (j % 2) * 40, -460 + j * 90, 40, 50, { fill: { yellow: 1 }, line: 3, seed: 8510 + i * 10 + j });
      pair(t, { kx: 0, gx: -220, legs: 'walk', km: 'neutral' });
      ctx.restore();
      // panel 3: holiday
      ctx.save(); ctx.translate(760, 0);
      S.sky({});
      for (let i = -1; i <= 1; i += 2) { curve([[i * 140, 100], [i * 100, -100], [i * 160, -240]], 6, { seed: 8600 + i }); for (let k = 0; k < 4; k++) curve([[i * 160, -240], [i * 220 + k * 20, -240 + k * 20]], 5, { seed: 8610 + i * 4 + k }); }
      pair(t, { kx: 0, gx: -220, legs: 'walk', km: 'happy', kst: { outfit: null }, gst: {} });
      ctx.restore();
      // panel dividers
      curve([[-380, -1700], [-380, 900]], 10, { seed: 8700 });
      curve([[380, -1700], [380, 900]], 10, { seed: 8701 });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wh, 'tock', { gain: 0.4 }); cue(ww, 'tock', { gain: 0.4 }); cue(wv, 'tock', { gain: 0.4 }); }
  // ───── L3 grandson moved three times — three doors appearing ─────
  { const st = cut(3), w3 = at('three', 3);
    add('S04', st, 'three doors pop in; 3 TIMES stamp', (lt, d, t) => {
      camLerp([0, -400, 1.05], [0, -405, 1.14], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.08 }, { blue: 0.1 });
      const k0 = eob(pop(t, st + 0.1, 0.25)), k1 = eob(pop(t, st + 0.35, 0.25)), k2 = eob(pop(t, st + 0.6, 0.25));
      ctx.save(); ctx.translate(-400, 120); ctx.scale(k0, k0); door(0, 0, 1.0, { pink: 1 }, 8800); ctx.restore();
      ctx.save(); ctx.translate(0, 120); ctx.scale(k1, k1); door(0, 0, 1.0, { yellow: 1 }, 8820); ctx.restore();
      ctx.save(); ctx.translate(400, 120); ctx.scale(k2, k2); door(0, 0, 1.0, { blue: 0.9 }, 8840); ctx.restore();
      if (t > w3) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('x3', 540, 1680, 150, eo(pop(t, w3, 0.18)), -0.1, 'pink'); }
    });
    cue(st + 0.1, 'thud', { gain: 0.5 }); cue(st + 0.35, 'thud', { gain: 0.5 }); cue(st + 0.6, 'thud', { gain: 0.5 }); cue(w3, 'stamp'); }
  // ───── L4 grandpa on the new doorstep every morning ─────
  { const st = cut(4), wn = at('new', 4);
    add('S05', st, 'push in: a bright-colored door, grandpa sitting on the step with his cardigan', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -405, 1.3], eio(clamp(lt / d)));
      wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.2 });
      door(0, 120, 1.05, { blue: 0.9 }, 8900);
      // grandpa on the step
      grandpa(260, 100, 0.85, { f: -1, age: 1, mood: 'happy', armR: [-10, -40], blink: blink(t) });
      // morning light rays
      for (let i = 0; i < 5; i++) curve([[-800 + i * 40, -1200], [-700 + i * 60, -400]], 4, { col: INK.yellow, seed: 8920 + i });
    });
    cue(st, 'whoosh', { gain: 0.3 }); }
  // ───── L5 last year, grandson moved to Canada ─────
  { const st = cut(5), wc = at('Canada', 5);
    add('S06', st, 'airplane flying across sky, maple leaf stamp; TO CANADA', (lt, d, t) => {
      camLerp([0, -380, 1.0], [40, -380, 1.06], eio(clamp(lt / d)));
      S.sky({});
      const k = clamp((t - st) / 1.8);
      plane(lerp(-1600, 1200, k), -400 + Math.sin(k * 6) * 40, 1.1, 9000);
      maple(-400, -1000, 1.2, 9010);
      if (t > wc) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('CANADA', 540, 1680, 110, eo(pop(t, wc, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wc, 'stamp'); }
  // ───── L6 a yellow cardigan waiting at the airport ─────
  { const st = cut(6), wy = at('yellow', 6);
    add('S07', st, 'airport baggage carousel: luggage going by, then suddenly a yellow cardigan bobs around on the belt', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ blue: 0.2, paper: 0.7 }, { blue: 0.15 });
      // carousel belt
      rect(-900, 50, 1800, 60, { fill: { line: 0.85 }, line: 5, seed: 9100 });
      ellipse(-900, 80, 60, 50, { fill: { line: 0.85 }, line: 4, seed: 9101 });
      ellipse(900, 80, 60, 50, { fill: { line: 0.85 }, line: 4, seed: 9102 });
      // items on belt scrolling
      const cycle = 1200; const ph = (t - st) * 240;
      for (let i = 0; i < 6; i++) {
        const u = ((i * (cycle / 6) + ph) % cycle) - 600;
        if (i === 2 && t > wy - 0.4) cardigan(u, 10, 0.65, 9200 + i, Math.sin(t * 3) * 0.1);
        else suitcase(u, 20, 0.55, 9120 + i * 7);
      }
      // the grandson looking confused (ghost)
      ghost(-600, 140, 0.85, { f: 1 });
      if (t > wy) sfx('?!', 540, 1680, 140, pop(t, wy, 0.18), 'yellow', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wy, 'pop', { gain: 0.6 }); }
  // ───── L7 grandson gave up ─────
  { const st = cut(7), wg = at('gave', 7);
    add('S08', st, 'grandson slumps, hands in the air; GAVE UP sfx', (lt, d, t) => {
      camLerp([0, -400, 1.3], [0, -405, 1.42], eio(clamp(lt / d)));
      wall({ blue: 0.2, paper: 0.7 }, { blue: 0.15 });
      kid(0, 120, 1.0, { f: 1, mood: 'worried', armL: [-10, -180], armR: [10, -180], blink: blink(t) });
      if (t > wg) sfx('UGH.', 540, 1680, 110, pop(t, wg, 0.18), 'pink', -0.08);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wg, 'thud', { gain: 0.5 }); }
  // ───── L8 takes Grandpa everywhere: montage of three quick settings ─────
  { const st = cut(8);
    add('S09', st, 'quick cuts: grandson + grandpa in a cafe, on a bike, at the gym', (lt, d, t) => {
      camLerp([0, -340, 1.05], [0, -345, 1.12], eio(clamp(lt / d)));
      const u = ((t - st) / 2.2) * 3; // 3 cells across
      if (u < 1) { // cafe
        wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.2 });
        rect(-700, 10, 600, 60, { fill: { paper: 1 }, line: 5, seed: 9300 });
        for (let i = 0; i < 3; i++) ellipse(-620 + i * 180, -30, 40, 50, { fill: { blue: 0.5 }, line: 4, seed: 9310 + i });
        pair(t, { kx: 100, gx: -100, km: 'happy' });
      } else if (u < 2) { // bike
        S.sky({}); S.ground(-2600, 2600);
        const bx = -200 + ((u - 1) * 200);
        // one tandem bike
        ellipse(bx - 100, 220, 70, 70, { fill: {}, line: 6, seed: 9400 });
        ellipse(bx + 200, 220, 70, 70, { fill: {}, line: 6, seed: 9401 });
        curve([[bx - 100, 220], [bx + 50, 100], [bx + 200, 220]], 6, { seed: 9402 });
        rect(bx - 40, 60, 20, 60, { fill: { line: 0.85 }, line: 3, seed: 9403 });
        rect(bx + 140, 60, 20, 60, { fill: { line: 0.85 }, line: 3, seed: 9404 });
        kid(bx - 30, 60, 0.75, { f: 1, mood: 'happy', blink: blink(t) });
        grandpa(bx + 150, 60, 0.75, { f: 1, age: 1, mood: 'happy', blink: blink(t, 1) });
      } else { // gym
        wall({ pink: 0.3, paper: 0.6 }, { pink: 0.2 });
        // treadmill
        rect(-200, 160, 480, 36, { fill: { line: 0.85 }, line: 5, seed: 9500 });
        kid(40, 150, 0.85, { f: 1, mood: 'neutral', legs: 'walk', ph: t * 9, blink: blink(t) });
        grandpa(220, 150, 0.85, { f: 1, age: 1, mood: 'happy', armR: [-30, -40], blink: blink(t, 1) });
      }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(st + 0.75, 'whoosh', { gain: 0.3 }); cue(st + 1.5, 'whoosh', { gain: 0.3 }); }
  // ───── L9 yesterday, grandpa said see you later ─────
  { const st = cut(9), wl = at('later.', 9);
    add('S10', st, 'close on grandpa, waving; SEE YOU LATER bubble', (lt, d, t) => {
      camLerp([-80, -400, 1.4], [-80, -405, 1.52], eio(clamp(lt / d)));
      wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.2 });
      grandpa(-80, 120, 1.05, { f: 1, age: 1, mood: 'happy', armR: [120, -200], blink: blink(t), talk: t > wl - 0.4 ? 0.6 : 0 });
      bubble('SEE YOU LATER.', 560, 1680, 68, pop(t, wl - 0.3, 0.2), 380, 940);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wl, 'pop', { gain: 0.6 }); }
  // ───── L10 button: grandson looks around empty frame; NOT SEEN HIM SINCE sfx ─────
  { const st = cut(10), wn = at('not', 10);
    add('S11', st, 'empty street; grandson alone, head turning; "??" sfx, GONE stamp', (lt, d, t) => {
      camLerp([0, -300, 1.0], [0, -300, 1.08], eio(clamp(lt / d)));
      S.sky({ dusk: true }); S.ground(-2600, 2600);
      S.house(620, 0, 1.0, 0);
      kid(-100, 80, 0.92, { f: ((t * 2) % 2 > 1) ? -1 : 1, mood: 'worried', blink: blink(t) });
      if (t > wn) { sfx('?', 540, 400, 160, pop(t, wn, 0.2), 'pink', -0.1); ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('GONE', 540, 1680, 150, eo(pop(t, wn, 0.18)), -0.1, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wn, 'tock', { gain: 0.6 }); cue(wn + 0.4, 'thud', { gain: 0.5 }); }

  return { shots, cues: CUES };
}
