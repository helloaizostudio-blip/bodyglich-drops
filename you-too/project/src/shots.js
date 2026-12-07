// MISPRINT Ep 4: "Grandma says 'you too'" (riso boil). Running gag: a tally counter ticks up on every "you too".
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma, kid } from './core/chars.js';
import { bedroom } from './core/stylit.js';

const q = (t) => Math.floor(t * 12) / 12;
const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
const pop = (t, t0, d = 0.22) => clamp((t - t0) / d);

/** screen-space speech bubble with a tail pointing at (tx, ty) */
function bubble(str, x, y, size, k, tx, ty, fill = 'paper') {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sc = lerp(0.3, 1, eob(clamp(k))); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(str).width + size * 1.0, h = size * 1.7;
  const dx = (tx - x) / sc, dy = (ty - y) / sc;
  shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [Math.sign(dx) * w * 0.12 + 30, h / 2], [dx * 0.55, dy * 0.55], [Math.sign(dx) * w * 0.12 - 30, h / 2], [-w / 2, h / 2]], { fill: { [fill]: 1 }, line: 7, sharp: true, seed: 6000 });
  text(str, 0, 4, size, { col: 'line', normal: true });
  ctx.restore();
}
/** the tally counter (screen space, top right) */
function counter(n, kick) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sc = 1 + 0.25 * Math.max(0, 1 - kick * 4);
  ctx.translate(880, 250); ctx.rotate(0.06); ctx.scale(sc, sc);
  rect(-150, -58, 300, 116, { fill: { yellow: 1 }, line: 7, seed: 6010 });
  text('"YOU TOO" COUNT', 0, -84, 26, { col: 'line', normal: true });
  text(n.toLocaleString('en-US'), 0, 4, 70, { col: 'line', normal: true });
  ctx.restore();
}
function sfx(str, x, y, size, k, col = 'yellow', rot = -0.1) {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const sc = lerp(0.4, 1, eob(clamp(k)));
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.pink; ctx.fillText(str, 12, 12);
  ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK.line; ctx.strokeText(str, 0, 0); ctx.fillStyle = INK[col] || col; ctx.fillText(str, 0, 0);
  ctx.restore();
}
// ---- sets ----
function wall(fill, stripe) {
  rect(-2600, -1700, 5200, 1700, { fill, line: 0, seed: 6100 });
  if (stripe) for (let x = -2600; x < 2600; x += 140) rect(x, -1700, 46, 1700, { fill: stripe, line: 0, knock: false, seed: 6101 + ((x / 140) | 0) % 5 });
  rect(-2600, 0, 5200, 900, { fill: { pink: 0.45, yellow: 0.35 }, line: 6, seed: 6110, n: 6 });
}
function restaurant() {
  wall({ yellow: 0.35, pink: 0.15 }, { pink: 0.2 });
  rect(-2600, -380, 5200, 30, { fill: { paper: 1 }, line: 5, seed: 6120 });
  // table with a plate of spaghetti
  rect(-330, -300, 660, 40, { fill: { paper: 1, blue: 0.1 }, line: 6, seed: 6121 });
  rect(-300, -260, 600, 260, { fill: { pink: 0.7 }, line: 6, seed: 6122 });
  for (let i = 0; i < 6; i++) curve([[-300 + i * 120, -260], [-300 + i * 120, 0]], 3, { seed: 6123 + i });
  ellipse(0, -310, 120, 26, { fill: { paper: 1 }, line: 5, seed: 6130 });
  ellipse(0, -326, 70, 24, { fill: { yellow: 1, pink: 0.3 }, line: 4, seed: 6131 });
  ellipse(-20, -342, 14, 12, { fill: { pink: 1 }, line: 3, seed: 6132 }); ellipse(24, -336, 14, 12, { fill: { pink: 1 }, line: 3, seed: 6133 });
}
function plane() {
  wall({ paper: 1, blue: 0.18 });
  for (let i = -3; i <= 3; i++) { ellipse(i * 420, -900, 90, 120, { fill: { blue: 0.6, paper: 0.4 }, line: 7, n: 18, seed: 6140 + i }); curve([[i * 420 - 40, -940], [i * 420 + 20, -980]], 5, { col: INK.paper, seed: 6150 + i }); }
}
function cockpit(t) {
  wall({ line: 0.18, blue: 0.4 });
  shape([[-900, -1500], [900, -1500], [700, -700], [-700, -700]], { fill: { blue: 0.8, paper: 0.3 }, line: 8, seed: 6160 });
  for (let i = 0; i < 3; i++) ellipse(-400 + i * 400 + ((t * 300) % 400), -1100 + i * 60, 110, 40, { fill: { paper: 1 }, line: 5, seed: 6161 + i });
  rect(-800, -700, 1600, 200, { fill: { line: 0.7 }, line: 7, seed: 6170 });
  for (let i = 0; i < 6; i++) ellipse(-600 + i * 240, -600, 30, 30, { fill: { yellow: 1 }, line: 4, seed: 6171 + i });
}
function clinic() {
  wall({ blue: 0.25, paper: 0.6 }, { blue: 0.12 });
  // dentist lamp
  curve([[700, -1500], [700, -1200], [300, -1050]], 14, { seed: 6180 });
  ellipse(260, -1030, 120, 60, { fill: { yellow: 1 }, line: 7, seed: 6181 });
  // chart on the wall
  rect(-760, -1200, 300, 380, { fill: { paper: 1 }, line: 6, seed: 6182 });
  for (let i = 0; i < 5; i++) text('E'.padEnd(5 - i, ' '), -610, -1130 + i * 64, 60 - i * 10, { col: 'line' });
}
function church() {
  wall({ yellow: 0.45, paper: 0.4 });
  shape([[-500, 0], [-500, -1100], [-300, -1450], [0, -1600], [300, -1450], [500, -1100], [500, 0]], { fill: { blue: 0.55, pink: 0.3 }, line: 8, seed: 6190 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) rect(-300 + i * 200, -1300 + j * 220, 160, 180, { fill: { [['pink', 'yellow', 'blue'][(i + j) % 3]]: 1 }, line: 5, seed: 6191 + i * 3 + j });
}
/** Grandma's hand position helper: returns [x,y] world of her mouth area for bubble tails */
const gMouth = (x, y, s, f = 1) => [x + f * 26 * s, y - 388 * s];

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  // world -> screen for bubble tails (camera at cx,cy zoom z): screen = (wx - cx) * z + W/2
  const scr = (c, wx, wy) => [(wx - c[0]) * c[2] + W / 2, (wy - c[1]) * c[2] + H / 2];

  // "you too" moments → counter ticks
  const TOO = [2, 4, 7, 10, 12].map((i) => at('you', i));
  const count = (t) => 11000 + TOO.filter((x) => t >= x).length;
  const lastTick = (t) => { const p = TOO.filter((x) => t >= x); return p.length ? t - p[p.length - 1] : 9; };
  const HUD = (t) => { if (t > at('eleven', 0)) counter(count(t), lastTick(t)); };

  // ───── L0 hook: Grandma mid-"YOU TOO", the counter slams in at 11,000 ─────
  { const st = cut(0), w11 = at('eleven', 0), wy = at('you', 0);
    add('S01', st, 'hook: Grandma close-up saying YOU TOO (bubble), counter slams in at 11,000', (lt, d, t) => {
      const c = [0, -560, lerp(1.7, 1.82, eio(clamp(lt / d)))]; camLerp(c, c, 0);
      bedroom();
      grandma(-40, 120, 1.0, { f: 1, age: 1, mood: 'happy', talk: t > wy && t < wy + 0.6 ? 0.8 : 0, bag: true, armR: [40, 10], blink: blink(t) });
      const m = scr(c, ...gMouth(-40, 120, 1.0)); bubble('YOU TOO!', 700, 700, 84, pop(t, 0.05, 0.25), m[0] + 40, m[1]);
      HUD(t);
      if (t > w11) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('11,000', 540, 1790, 140, eo(pop(t, w11, 0.18)), -0.08, 'blue'); }
    });
    cue(0.05, 'pop', { gain: 0.8 }); cue(w11, 'stamp'); }

  // two-shot helper: Grandma left, someone right, set behind
  const pair = (set, other, gst = {}, cam = [0, -330, 1.15]) => (lt, d, t) => {
    const c = [cam[0], cam[1], cam[2] * lerp(1, 1.05, eio(clamp(lt / d)))]; S.camera(...c);
    set(t);
    grandma(-230, 120, 0.95, { f: 1, age: 1, mood: 'happy', bag: true, armR: [40, 10], blink: blink(t), ...gst });
    other(t);
    return c;
  };
  const waiter = (st = {}) => (t) => { const s = 0.95, x = 260; kid(x, 120, s, { f: -1, mood: 'neutral', armR: [90, -20], blink: blink(t, 1), ...st });
    curve([[x - 30 * s, -150 * s + 120 - 170], [x + 30 * s, -150 * s + 120 - 170]], 0, {}); ellipse(x - 150 * s, 120 - 300 * s, 70, 14, { fill: { paper: 1, blue: 0.2 }, line: 5, seed: 6200 });
    shape([[x - 30, 120 - 320 * s], [x, 120 - 300 * s], [x - 30, 120 - 280 * s]], { fill: { pink: 1 }, line: 4, seed: 6201 }); shape([[x + 30, 120 - 320 * s], [x, 120 - 300 * s], [x + 30, 120 - 280 * s]], { fill: { pink: 1 }, line: 4, seed: 6202 }); };
  const capOn = (x, s, fill, seed) => { const hy = 120 - 405 * s - 70 * s; shape([[x - 80 * s, hy], [x - 70 * s, hy - 60 * s], [x + 70 * s, hy - 60 * s], [x + 100 * s, hy], [x + 140 * s, hy + 10 * s], [x - 80 * s, hy + 10 * s]], { fill, line: 5, seed }); };
  const pilot = (st = {}) => (t) => { const s = 0.95, x = 260; kid(x, 120, s, { f: -1, mood: 'neutral', armR: [20, 10], blink: blink(t, 1), ...st }); capOn(x + 10, s, { blue: 1, line: 0.4 }, 6210); ellipse(x - 4, 120 - 470 * s, 18, 12, { fill: { yellow: 1 }, line: 3, seed: 6211 }); };
  const dentist = (st = {}) => (t) => { const s = 0.95, x = 260; kid(x, 120, s, { f: -1, mood: 'neutral', armR: [100, -20], blink: blink(t, 1), ...st }); ellipse(x - 40, 120 - 500 * s, 34, 34, { fill: { paper: 1, yellow: 0.3 }, line: 5, seed: 6220 }); };

  // ───── L1 waiter ─────
  { const st = cut(1);
    add('S02', st, 'restaurant: the waiter (tray, bow tie) says enjoy your meal', pair(() => restaurant(), waiter({ talk: 0.5 })));
    cue(st, 'whoosh', { gain: 0.4 }); }
  // ───── L2 YOU TOO ─────
  { const st = cut(2), wy = TOO[0];
    add('S03', st, 'Grandma: YOU TOO (bubble); waiter freezes; counter +1', (lt, d, t) => {
      const c = pair(() => restaurant(), waiter({ mood: 'worried' }), { talk: 0.8 })(lt, d, t);
      const m = scr(c, ...gMouth(-230, 120, 0.95)); bubble('YOU TOO.', 360, 660, 80, pop(t, wy, 0.18), m[0], m[1]); HUD(t);
    });
    cue(wy, 'pop', { gain: 0.8 }); cue(wy + 0.05, 'tock', { gain: 0.5 }); }
  // ───── L3 pilot ─────
  { const st = cut(3);
    add('S04', st, 'plane aisle: the pilot (cap) says have a nice flight', pair(() => plane(), pilot({ talk: 0.5 })));
    cue(st, 'whoosh', { gain: 0.4 }); }
  { const st = cut(4), wy = TOO[1];
    add('S05', st, 'Grandma: YOU TOO; counter +1', (lt, d, t) => {
      const c = pair(() => plane(), pilot({ mood: 'worried' }), { talk: 0.8 })(lt, d, t);
      const m = scr(c, ...gMouth(-230, 120, 0.95)); bubble('YOU TOO.', 360, 660, 80, pop(t, wy, 0.18), m[0], m[1]); HUD(t);
    });
    cue(wy, 'pop', { gain: 0.8 }); cue(wy + 0.05, 'tock', { gain: 0.5 }); }
  // ───── L5 "He was flying it." pilot in the cockpit, sweating ─────
  { const st = cut(5), wf = at('flying', 5);
    add('S06', st, 'cockpit: the pilot at the controls stares at camera, sweating; ?!', (lt, d, t) => {
      camLerp([0, -520, 1.35], [0, -540, 1.45], eio(clamp(lt / d)));
      cockpit(t);
      const s = 1.0, x = 0; kid(x, 120, s, { f: 1, mood: 'shock', armR: [70, 10], armL: [70, 10], sweat: true }); capOn(x + 10, s, { blue: 1, line: 0.4 }, 6230);
      if (t > wf) sfx('?!', 820, 900, 150, pop(t, wf, 0.15), 'pink', 0.15);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wf, 'boing', { gain: 0.5 }); }
  // ───── L6 dentist ─────
  { const st = cut(6);
    add('S07', st, 'clinic: the dentist (head mirror) says open wide', pair(() => clinic(), dentist({ talk: 0.5 })));
    cue(st, 'whoosh', { gain: 0.4 }); }
  { const st = cut(7), wy = TOO[2];
    add('S08', st, 'Grandma: YOU TOO; counter +1', (lt, d, t) => {
      const c = pair(() => clinic(), dentist({ mood: 'worried' }), { talk: 0.8 })(lt, d, t);
      const m = scr(c, ...gMouth(-230, 120, 0.95)); bubble('YOU TOO.', 360, 660, 80, pop(t, wy, 0.18), m[0], m[1]); HUD(t);
    });
    cue(wy, 'pop', { gain: 0.8 }); cue(wy + 0.05, 'tock', { gain: 0.5 }); }
  // ───── L8 "He did." the dentist, mouth wide open ─────
  { const st = cut(8), wd = at('did', 8);
    add('S09', st, 'the dentist obediently opens wide, lamp shining in his mouth', (lt, d, t) => {
      camLerp([60, -330, 1.7], [60, -340, 1.8], eio(clamp(lt / d)));
      clinic();
      const s = 1.0, x = 60; kid(x, 120, s, { f: 1, mood: t > wd ? 'shock' : 'neutral', talk: t > wd ? 1 : 0, armR: [20, 10] }); ellipse(x + 40, 120 - 500 * s, 34, 34, { fill: { paper: 1, yellow: 0.3 }, line: 5, seed: 6240 });
      if (t > wd) sfx('AAAH', 780, 1150, 150, pop(t, wd, 0.15), 'yellow', -0.1);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wd, 'boing', { gain: 0.5 }); }
  // ───── L9 the wedding, 1961: young Arthur and Mabel, the priest ─────
  { const st = cut(9), wk = at('kiss', 9);
    add('S10', st, 'flashback wedding: young Grandpa (tux) and young Grandma (wedding dress) at the altar; SINCE 1961 feel', (lt, d, t) => {
      camLerp([0, -380, 1.05], [0, -390, 1.12], eio(clamp(lt / d)));
      church();
      grandpa(-280, 120, 0.95, { f: 1, age: 0.1, mood: 'happy', outfit: 'tux', armR: [20, 10], blink: blink(t) });
      grandma(260, 120, 0.95, { f: -1, age: 0.2, mood: 'happy', outfit: 'wedding', bag: false, armR: [30, 10], blink: blink(t, 1) });
      if (t > wk) S.heart(0, -900 - (t - wk) * 120, 1.2);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wk, 'sparkle', { gain: 0.6 }); }
  { const st = cut(10), wy = TOO[3];
    add('S11', st, 'young Grandma to the priest/groom: YOU TOO; young Grandpa shocked; counter +1', (lt, d, t) => {
      const c = [0, -380, lerp(1.12, 1.18, eio(clamp(lt / d)))]; S.camera(...c);
      church();
      grandpa(-280, 120, 0.95, { f: 1, age: 0.1, mood: 'shock', outfit: 'tux', armR: [20, 10] });
      grandma(260, 120, 0.95, { f: -1, age: 0.2, mood: 'happy', outfit: 'wedding', bag: false, armR: [30, 10], talk: 0.8 });
      const m = scr(c, ...gMouth(260, 120, 0.95, -1)); bubble('YOU TOO.', 720, 660, 80, pop(t, wy, 0.18), m[0], m[1]); HUD(t);
    });
    cue(wy, 'pop', { gain: 0.8 }); cue(wy + 0.05, 'tock', { gain: 0.5 }); }
  // ───── L11 last night: Grandpa (armchair-free, at home) says I love you ─────
  { const st = cut(11), wl = at('love', 11);
    add('S12', st, 'present day, home: old Grandpa turns to Grandma, says I love you; a heart', (lt, d, t) => {
      const c = [0, -330, lerp(1.15, 1.22, eio(clamp(lt / d)))]; S.camera(...c);
      bedroom();
      grandpa(-230, 120, 0.95, { f: 1, age: 1, mood: 'happy', armR: [60, 10], talk: t > wl && t < wl + 0.5 ? 0.6 : 0 });
      grandma(260, 120, 0.95, { f: -1, age: 1, mood: 'neutral', bag: false, armR: [20, 10], blink: blink(t) });
      if (t > wl) S.heart(-120, -760 - (t - wl) * 140, 1.1);
      HUD(t);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wl, 'heartbeat', { gain: 0.5 }); }
  { const st = cut(12), wy = TOO[4];
    add('S13', st, 'Grandma: YOU TOO, for once to the right person; hearts; counter +1', (lt, d, t) => {
      const c = [0, -330, lerp(1.22, 1.3, eio(clamp(lt / d)))]; S.camera(...c);
      bedroom();
      grandpa(-230, 120, 0.95, { f: 1, age: 1, mood: 'happy', armR: [60, 10] });
      grandma(260, 120, 0.95, { f: -1, age: 1, mood: 'happy', bag: false, armR: [20, 10], talk: 0.8 });
      const m = scr(c, ...gMouth(260, 120, 0.95, -1)); bubble('YOU TOO.', 720, 660, 80, pop(t, wy, 0.18), m[0], m[1], 'pink');
      if (t > wy) for (let i = 0; i < 3; i++) S.heart(-200 + i * 200, -700 - (t - wy) * 160 - i * 60, 0.9);
      HUD(t);
    });
    cue(wy, 'pop', { gain: 0.8 }); cue(wy + 0.1, 'sparkle', { gain: 0.6 }); }
  // ───── L13 "It finally fit." both, hearts, the counter stamps FIT ─────
  { const st = cut(13), wf = at('fit', 13);
    add('S14', st, 'button: the two of them smiling, slow push; counter, then a FINALLY stamp', (lt, d, t) => {
      const c = [0, -360, lerp(1.3, 1.45, eio(clamp(lt / d)))]; S.camera(...c);
      bedroom();
      grandpa(-200, 120, 0.95, { f: 1, age: 1, mood: 'happy', armR: [60, 10] });
      grandma(220, 120, 0.95, { f: -1, age: 1, mood: 'happy', bag: false, armR: [40, 10] });
      for (let i = 0; i < 4; i++) S.heart(-300 + i * 200, -800 - ((t - st) * 120 + i * 90) % 500, 0.8);
      HUD(t);
      if (t > wf) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('FINALLY', 540, 1750, 130, eo(pop(t, wf, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wf, 'stamp'); }

  return { shots, cues: CUES };
}
