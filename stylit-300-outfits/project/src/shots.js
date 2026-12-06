// MISPRINT × STYLIT #3: "Grandpa tried on 300 outfits" (armchair try-on format, riso boil). Stylit is said in the VO and shown on the phone.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma } from './core/chars.js';
import { bedroom, phone } from './core/stylit.js';
import { miniPhone } from './core/chat.js';

const q = (t) => Math.floor(t * 12) / 12;
const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
function sfx(str, x, y, size, k, col = 'yellow', rot = -0.1) {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const sc = lerp(0.4, 1, eob(clamp(k)));
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.pink; ctx.fillText(str, 12, 12);
  ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK.line; ctx.strokeText(str, 0, 0); ctx.fillStyle = INK[col] || col; ctx.fillText(str, 0, 0);
  ctx.restore();
}

/** the armchair: back behind the sitter */
function chairBack(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[-230, -40], [-250, -520], [-200, -600], [200, -600], [250, -520], [230, -40]], { fill: { blue: 0.9, pink: 0.35 }, line: 7, seed: 5000 });
  for (let i = 0; i < 3; i++) ellipse(-120 + i * 120, -420, 9, 9, { fill: { yellow: 1 }, line: 3, seed: 5001 + i });
  ctx.restore();
}
/** the armchair front: seat, arms and skirt, drawn over the sitter's legs */
function chairFront(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-260, -170, 520, 170, { fill: { blue: 0.9, pink: 0.35 }, line: 7, seed: 5010 });
  for (let i = 0; i < 7; i++) curve([[-240 + i * 80, -30], [-230 + i * 80, 0]], 4, { seed: 5011 + i });
  [-1, 1].forEach((sg, k) => shape([[sg * 210, -330], [sg * 300, -340], [sg * 310, -300], [sg * 300, 0], [sg * 210, 0]], { fill: { blue: 1, pink: 0.45 }, line: 7, seed: 5020 + k }));
  if (o.web) S.cobweb(-300, -340, 0.8, 1);
  ctx.restore();
}
/** Grandpa sitting in the armchair; returns his hand position (world coords) */
function seated(x, y, s, st, o = {}) {
  chairBack(x, y, s);
  const hand = grandpa(x, y - 70 * s, s * 0.95, { f: 1, age: 1, ...st });
  chairFront(x, y, s, o);
  return [x + hand[0] * s * 0.95, y - 70 * s + hand[1] * s * 0.95];
}
const LOOKS = ['tux', 'leather', 'suit', 'ytux'];

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  const pop = (t, t0, d = 0.22) => clamp((t - t0) / d);

  // ───── L0 hook: Grandpa in his armchair, outfits flicking on him every few frames, 300 stamp ─────
  { const st = cut(0), w3 = at('three', 0);
    add('S01', st, 'hook: Grandpa in the armchair, phone up, his outfit flicks through looks; 300 stamp', (lt, d, t) => {
      camLerp([0, -330, 1.5], [0, -340, 1.62], eio(clamp(lt / d)));
      bedroom();
      const look = LOOKS[Math.floor(q(t) * 4) % 4];
      const hp = seated(0, 120, 1, { mood: 'proud', outfit: look, armR: [80, 10], blink: blink(t) });
      miniPhone(hp[0], hp[1] - 50, 1.1, -0.1);
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + q(t) * 3, r = 300 + (i % 2) * 60; shape([[Math.cos(a) * r, -420 + Math.sin(a) * r - 22], [Math.cos(a) * r + 8, -420 + Math.sin(a) * r], [Math.cos(a) * r, -420 + Math.sin(a) * r + 22], [Math.cos(a) * r - 8, -420 + Math.sin(a) * r]], { fill: { yellow: 1 }, line: 3, seed: 5100 + i }); }
      if (t > w3) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('300', 540, 1730, 170, eo(pop(t, w3, 0.18)), -0.1, 'blue'); }
    });
    cue(0.05, 'sparkle', { gain: 0.7 }); cue(w3, 'stamp'); }

  // ───── L1 "He never left his armchair." wide, cobweb, 0 STEPS ─────
  { const st = cut(1), wa = at('armchair', 1);
    add('S02', st, 'wide: Grandpa planted in the armchair (cardigan), cobweb on the arm; 0 STEPS', (lt, d, t) => {
      camLerp([0, -320, 1.3], [0, -320, 1.38], eio(clamp(lt / d)));
      bedroom();
      const hp = seated(0, 120, 1, { mood: 'neutral', armR: [80, 10], blink: blink(t, 1) }, { web: true });
      miniPhone(hp[0], hp[1] - 50, 1.1, -0.1);
      if (t > wa) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('0 STEPS', 540, 1750, 120, eo(pop(t, wa, 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wa, 'stamp'); }

  // ───── L2-L3 "It's Stylit. It puts outfits on you with AI." phone close-up ─────
  { const st = cut(2), ws = at('stylit', 2);
    add('S03', st, 'Stylit on the phone, close-up; Stylit stamp', (lt, d, t) => {
      camLerp([0, -560, 1.75], [0, -560, 1.85], eio(clamp(lt / d)));
      bedroom(); phone(0, -480, 1.0, { outfit: 'tux', sparkle: t > ws });
      if (t > ws) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('Stylit', 540, 1790, 120, eo(pop(t, ws, 0.18)), -0.06, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(ws, 'ding', { gain: 0.8 }); }
  { const st = cut(3);
    add('S04', st, 'Stylit: looks flick on Grandpa in the app, sparkles', (lt, d, t) => {
      camLerp([0, -560, 1.85], [0, -560, 1.95], eio(clamp(lt / d)));
      bedroom(); phone(0, -480, 1.0, { outfit: ['suit', 'leather', 'tux'][Math.floor(q(t) * 3) % 3], sparkle: true });
    });
    cue(st, 'sparkle', { gain: 0.6 }); }

  // two-shot: Grandpa in the chair holding the phone up to Grandma (stage right); look = what's on the screen
  const twoShot = (t, look, gmood, o = {}) => {
    bedroom();
    const hp = seated(-170, 120, 0.95, { mood: o.pmood || 'sly', armR: [100, -10], blink: o.wink ? 1 : blink(t) });
    phone(hp[0] + 110, hp[1] - 40, 0.38, { outfit: look, rot: 0.08, sparkle: true });
    grandma(300, 120, 0.95, { f: -1, age: 1, mood: gmood, armR: [20, 20], bag: false, look: [-1, 0.2], blink: 0, hive: o.hive || 1, sweat: o.sweat });
  };
  // ───── L4 tuxedo + wink ─────
  { const st = cut(4), wt = at('tuxedo', 4), ww = at('winked', 4);
    add('S05', st, 'two-shot: phone shows Grandpa in a tuxedo; he winks at Grandma; WINK', (lt, d, t) => {
      camLerp([40, -330, 1.12], [40, -335, 1.18], eio(clamp(lt / d)));
      twoShot(t, 'tux', t > ww ? 'shock' : 'neutral', { wink: t > ww && t < ww + 0.5 });
      if (t > ww) sfx('WINK', 330, 860, 110, pop(t, ww, 0.15), 'yellow', -0.12);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wt, 'sparkle', { gain: 0.5 }); cue(ww, 'boing', { gain: 0.6 }); }
  // ───── L5 leather + babe ─────
  { const st = cut(5), wl = at('leather', 5), wb = at('babe', 5);
    add('S06', st, 'two-shot: phone shows the leather jacket; "babe"', (lt, d, t) => {
      camLerp([40, -335, 1.18], [40, -340, 1.24], eio(clamp(lt / d)));
      twoShot(t, 'leather', t > wb ? 'shock' : 'neutral', { sweat: t > wb });
      if (t > wb) sfx('"BABE"', 760, 860, 120, pop(t, wb, 0.15), 'pink', 0.1);
    });
    cue(wl, 'sparkle', { gain: 0.5 }); cue(wb, 'pop', { gain: 0.8 }); }
  // ───── L6 the beehive grows ─────
  { const st = cut(6), wf = at('four', 6);
    add('S07', st, 'Grandma close-up, her beehive grows four inches; +4 IN', (lt, d, t) => {
      camLerp([0, -400, 1.8], [0, -470, 1.72], eio(clamp(lt / d)));
      bedroom();
      const g = eo(clamp((t - st - 0.2) / 1.0));
      grandma(0, 120, 1.0, { f: 1, age: 1, mood: 'happy', armR: [20, 20], bag: false, hive: 1 + 0.35 * g });
      if (t > wf) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('+4 IN', 840, 760, 110, eo(pop(t, wf, 0.18)), -0.08, 'pink'); }
    });
    cue(st + 0.2, 'slide', { gain: 0.5, dur: 1.0 }); cue(wf, 'stamp'); }
  // ───── L7 suit + dinner for two ─────
  { const st = cut(7), wsu = at('suit', 7), w2 = at('two', 7);
    add('S08', st, 'two-shot: phone shows the suit; TABLE FOR 2', (lt, d, t) => {
      camLerp([40, -330, 1.12], [40, -335, 1.18], eio(clamp(lt / d)));
      twoShot(t, 'suit', 'happy', { pmood: 'proud', hive: 1.35 });
      if (t > w2) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('TABLE FOR 2', 540, 1770, 100, eo(pop(t, w2, 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wsu, 'sparkle', { gain: 0.5 }); cue(w2, 'stamp'); }
  // ───── L8 five hours of getting ready: clock spins ─────
  { const st = cut(8), w5 = at('five', 8);
    add('S09', st, 'Grandma getting ready, clock hands spinning; 5 HRS', (lt, d, t) => {
      camLerp([80, -430, 1.5], [80, -430, 1.56], eio(clamp(lt / d)));
      bedroom();
      S.clock(330, -880, 110, (t - st) * 14);
      grandma(-100, 120, 1.0, { f: 1, age: 1, mood: 'happy', armR: [150, -70], armL: [150, -70], bag: false, hive: 1.35 });
      if (t > w5) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('5 HRS', 780, 1450, 120, eo(pop(t, w5, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w5, 'stamp'); }
  // ───── L9 7 PM, she comes down in her wedding dress ─────
  { const st = cut(9), ww = at('wedding', 9);
    add('S10', st, 'Grandma in her wedding dress, hearts; 7 PM', (lt, d, t) => {
      camLerp([0, -420, 1.55], [0, -440, 1.65], eio(clamp(lt / d)));
      bedroom();
      grandma(0, 120, 1.0, { f: 1, age: 1, mood: 'happy', armR: [40, 10], bag: false, outfit: 'wedding', hive: 1.35 });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      S.stamp('7 PM', 820, 760, 110, eo(pop(t, st + 0.1, 0.18)), 0.06, 'blue');
      if (t > ww) for (let i = 0; i < 3; i++) S.heart(220 + i * 320, 1500 - (t - ww) * 260 - i * 60, 1.2);
    });
    cue(st + 0.1, 'stamp'); cue(ww, 'sparkle', { gain: 0.7 }); }
  // ───── L10 reveal: Grandpa, real yellow cardigan, still in the chair ─────
  { const st = cut(10), wy = at('yellow', 10);
    add('S11', st, 'reveal: Grandpa in his real yellow cardigan in the armchair, Grandma in her wedding dress beside him, shocked', (lt, d, t) => {
      camLerp([40, -330, 1.12], [40, -330, 1.18], eio(clamp(lt / d)));
      bedroom();
      const hp = seated(-170, 120, 0.95, { mood: 'neutral', armR: [80, 10], blink: blink(t) }, { web: true });
      miniPhone(hp[0], hp[1] - 50, 1.0, -0.1);
      grandma(300, 120, 0.95, { f: -1, age: 1, mood: 'shock', armR: [20, 20], bag: false, outfit: 'wedding', hive: 1.35, look: [-1, 0.3], blink: 0 });
      if (t > wy) sfx('?!', 820, 860, 140, pop(t, wy, 0.15), 'pink', 0.15);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wy, 'thud', { gain: 0.6 }); }
  // ───── L11 button: still in the armchair ─────
  { const st = cut(11), wa = at('armchair', 11);
    add('S12', st, 'button: slow push on Grandpa, still in the armchair, cobweb; she is still standing there', (lt, d, t) => {
      camLerp([50, -330, 1.16], [50, -330, 1.26], eio(clamp(lt / d)));
      bedroom();
      const hp = seated(-170, 120, 0.95, { mood: 'proud', armR: [80, 10], blink: blink(t, 2) }, { web: true });
      miniPhone(hp[0], hp[1] - 50, 1.0, -0.1);
      grandma(300, 120, 0.95, { f: -1, age: 1, mood: 'neutral', armR: [20, 20], bag: false, outfit: 'wedding', hive: 1.35, look: [-1, 0.3] });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wa, 'tock', { gain: 0.6 }); }

  return { shots, cues: CUES };
}
