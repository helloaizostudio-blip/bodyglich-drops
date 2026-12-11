// MISPRINT Ep 8: "The 1994 potluck dish". Grandma brought a small dish. It has its own postcode now.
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
/** THE DISH: a small-looking pie on a plate, then a huge mountain of pie with steam, and even bigger: a cathedral-sized mound */
function pie(x, y, s = 1, seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 140, 36, { fill: { paper: 1 }, line: 5, seed });
  shape([[-130, -6], [130, -6], [110, -120], [60, -160], [-60, -160], [-110, -120]], { fill: { yellow: 1, pink: 0.3 }, line: 5, seed: seed + 1 });
  for (let i = -3; i <= 3; i++) curve([[i * 30 - 10, -140 + Math.abs(i) * 10], [i * 30 + 10, -130 + Math.abs(i) * 10]], 3.5, { seed: seed + 5 + i });
  ellipse(0, -80, 24, 10, { fill: { pink: 0.8 }, line: 3, seed: seed + 10 });
  ctx.restore();
}
/** a mountain of pie with steam */
function hugePie(x, y, s = 1, t = 0, seed = 8100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 900, 120, { fill: { paper: 1 }, line: 6, seed });
  shape([[-840, -10], [840, -10], [640, -620], [320, -920], [-320, -920], [-640, -620]], { fill: { yellow: 1, pink: 0.35 }, line: 6, seed: seed + 1 });
  for (let i = -8; i <= 8; i++) curve([[i * 70 - 20, -700 + Math.abs(i) * 30], [i * 70 + 20, -680 + Math.abs(i) * 30]], 4, { seed: seed + 5 + Math.abs(i) });
  for (let r = 0; r < 4; r++) ellipse(-200 + r * 140, -400 + r * 60, 44, 18, { fill: { pink: 0.8 }, line: 3, seed: seed + 20 + r });
  // steam swirls, gently rising
  for (let i = 0; i < 5; i++) {
    const ph = t * 0.6 + i * 0.6;
    const sx = -300 + i * 140 + Math.sin(ph * 2) * 24;
    const sy = -980 - ((t * 60 + i * 110) % 200);
    for (let k = 0; k < 3; k++) curve([[sx - 22 + Math.sin(ph + k) * 8, sy - k * 40], [sx + 22 + Math.sin(ph + k + 1) * 8, sy - 20 - k * 40]], 4, { col: INK.paper, seed: seed + 60 + i * 7 + k });
  }
  ctx.restore();
}
/** a cottage-sized mound of pie, wedged between actual houses */
function cathPie(x, y, s = 1, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 1900, 160, { fill: { paper: 1 }, line: 7, seed });
  shape([[-1800, -10], [1800, -10], [1300, -820], [800, -1280], [0, -1540], [-800, -1280], [-1300, -820]], { fill: { yellow: 1, pink: 0.35 }, line: 7, seed: seed + 1 });
  for (let i = -16; i <= 16; i++) curve([[i * 70 - 20, -1000 + Math.abs(i) * 30], [i * 70 + 20, -980 + Math.abs(i) * 30]], 4, { seed: seed + 5 + Math.abs(i) });
  for (let r = 0; r < 6; r++) ellipse(-700 + r * 240, -600 + r * 90, 60, 22, { fill: { pink: 0.8 }, line: 3, seed: seed + 60 + r });
  // a flag on top
  curve([[0, -1540], [0, -1720]], 5, { seed: seed + 80 });
  shape([[0, -1720], [120, -1680], [0, -1640]], { fill: { pink: 1 }, line: 4, seed: seed + 81 });
  ctx.restore();
}
/** a stamped PERMIT paper */
function permit(x, y, s = 1, rot = -0.08, seed = 8300) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rect(-180, -220, 360, 440, { fill: { paper: 1 }, line: 6, seed });
  text('PLANNING', 0, -140, 46, { col: 'blue' }); text('PERMISSION', 0, -86, 46, { col: 'blue' });
  for (let i = 0; i < 6; i++) curve([[-140, -20 + i * 36], [140, -20 + i * 36]], 3, { seed: seed + 5 + i });
  ctx.save(); ctx.rotate(-0.22); ellipse(60, 160, 100, 100, { fill: {}, line: 6, seed: seed + 20 }); text('APPROVED', 60, 160, 24, { col: 'pink' }); ctx.restore();
  ctx.restore();
}
/** a bright signpost showing a postcode */
function signpost(x, y, s = 1, code = 'PI1 4CE', seed = 8400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-10, -60, 20, 460, { fill: { line: 0.85 }, line: 4, seed });
  rect(-180, -200, 360, 150, { fill: { yellow: 1 }, line: 6, seed: seed + 1 });
  text(code, 0, -120, 76, { col: 'line' });
  ctx.restore();
}
/** a village street with a pie-shaped building in a row of houses */
function village(t) {
  S.sky({}); S.ground(-2600, 2600);
  // houses either side
  for (let i = -3; i <= 3; i++) if (i !== 0) S.house(i * 420, 20, 0.8, 0);
  cathPie(0, 40, 0.6, 8500);
  // tiny sign at the base
  signpost(-240, -20, 0.5, 'PI1 4CE', 8540);
}
/** a council crest shield */
function crest(x, y, s = 1, col = 'blue', letter = 'A', seed = 8600) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[-70, -90], [70, -90], [80, 10], [0, 100], [-80, 10]], { fill: { [col]: 1 }, line: 5.5, seed });
  text(letter, 0, 0, 80, { col: 'paper' });
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // ───── L0 hook: grandma at a 90s potluck with a tiny pie; SINCE 1994 stamp ─────
  { const st = cut(0), w94 = at('1994', 0);
    add('S01', st, 'hook: village hall table, grandma presenting a small pie; two guests looking on; SINCE 1994 stamp', (lt, d, t) => {
      camLerp([120, -280, 1.05], [120, -285, 1.14], eio(clamp(lt / d)));
      wall({ paper: 0.8, pink: 0.1 }, { pink: 0.15 });
      // table
      rect(-700, 80, 1400, 50, { fill: { paper: 1 }, line: 5, seed: 9000 });
      rect(-700, 130, 1400, 90, { fill: { pink: 0.8 }, line: 5, seed: 9001 });
      // other dishes along the table
      ellipse(-460, 70, 80, 20, { fill: { blue: 0.5, paper: 0.4 }, line: 4, seed: 9010 });
      ellipse(460, 70, 80, 20, { fill: { yellow: 0.6, pink: 0.2 }, line: 4, seed: 9011 });
      pie(280, 70, 1.1, 9020);
      grandma(-120, -40, 0.9, { f: 1, age: 1, mood: 'happy', bag: false, blink: blink(t) });
      ghost(-520, 60, 0.75, { f: 1 }); ghost(640, 60, 0.75, { f: -1 });
      if (t > w94) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1994', 540, 1680, 105, eo(pop(t, w94, 0.18)), -0.08, 'blue'); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(w94, 'stamp'); }
  // ───── L1 "It is still going." time-lapse pie grows ─────
  { const st = cut(1), ws = at('still', 1);
    add('S02', st, 'same shot, pie grows to a mountain; clock spins', (lt, d, t) => {
      camLerp([0, -400, 1.0], [0, -500, 0.85], eio(clamp(lt / d)));
      wall({ paper: 0.8, pink: 0.1 }, { pink: 0.15 });
      rect(-700, 80, 1400, 50, { fill: { paper: 1 }, line: 5, seed: 9000 });
      rect(-700, 130, 1400, 90, { fill: { pink: 0.8 }, line: 5, seed: 9001 });
      const g = eob(clamp((t - st) / 1.2));
      hugePie(0, 80, lerp(0.15, 0.9, g), t, 9100);
      grandma(-800, -40, 0.85, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      S.clock(600, -1100, 100, (t - st) * 10);
      if (t > ws) sfx('BOIL.', 400, 1680, 100, pop(t, ws, 0.18), 'yellow', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.2, 'bubbles', { gain: 0.5 }); }
  // ───── L2 planning permission stamp ─────
  { const st = cut(2), wn = at('needed', 2);
    add('S03', st, 'planning permission paper slams in; APPROVED stamp rotates on', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -405, 1.32], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      const k = eob(clamp((t - st) / 0.5));
      ctx.save(); ctx.translate(0, -400); ctx.scale(k * 1.6, k * 1.6);
      permit(0, 0, 1, -0.08, 9200);
      ctx.restore();
      if (t > wn) sfx('CLUNK.', 540, 1680, 100, pop(t, wn, 0.18), 'pink', -0.08);
    });
    cue(st + 0.05, 'thud', { gain: 0.7 }); cue(wn, 'stamp'); }
  // ───── L3 its own postcode ─────
  { const st = cut(3), wp = at('postcode', 3);
    add('S04', st, 'street scene: a yellow sign showing postcode PI1 4CE stuck in the ground next to the pie', (lt, d, t) => {
      camLerp([0, -400, 1.05], [0, -405, 1.15], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      hugePie(0, 40, 0.85, t, 9300);
      signpost(-480, -20, 1.0, 'PI1 4CE', 9350);
      if (t > wp) sfx('ADDRESS!', 540, 1680, 90, pop(t, wp, 0.18), 'yellow', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wp, 'ding', { gain: 0.5 }); }
  // ───── L4 a road was closed to deliver it ─────
  { const st = cut(4), wr = at('road', 4);
    add('S05', st, 'street with road closed sign; a truck carries a vast pie-shaped crate', (lt, d, t) => {
      camLerp([0, -340, 1.0], [160, -340, 1.08], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      // road closed signs
      rect(-520, -180, 200, 60, { fill: { pink: 1 }, line: 5, seed: 9400 }); text('ROAD CLOSED', -420, -150, 24, { col: 'paper' });
      rect(-520, -120, 10, 120, { fill: { line: 0.85 }, line: 3, seed: 9401 });
      // truck
      const tx = -400 + (t - st) * 260;
      rect(tx - 240, -40, 480, 200, { fill: { blue: 0.8 }, line: 5, seed: 9410 });
      rect(tx - 120, -140, 240, 100, { fill: { paper: 1 }, line: 5, seed: 9411 });
      // pie crate on top
      ellipse(tx, -260, 240, 60, { fill: { yellow: 1 }, line: 5, seed: 9412 });
      rect(tx - 240, -260, 480, 60, { fill: { paper: 1 }, line: 4, seed: 9413 });
      for (let i = 0; i < 2; i++) ellipse(tx - 160 + i * 320, 180, 54, 54, { fill: { line: 1 }, line: 4, seed: 9420 + i });
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wr, 'tock', { gain: 0.5 }); }
  // ───── L5 three councils fighting ─────
  { const st = cut(5), wf = at('fought', 5);
    add('S06', st, 'three crests tussling over a slice; dust burst', (lt, d, t) => {
      camLerp([0, -400, 1.15], [0, -405, 1.25], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      const d1 = Math.sin(t * 8) * 30, d2 = Math.cos(t * 8) * 30, d3 = Math.sin(t * 8 + 1.5) * 30;
      crest(-320 + d1, -340, 1.3, 'blue', 'A', 9500);
      crest(0 + d2, -400, 1.3, 'pink', 'B', 9510);
      crest(320 + d3, -340, 1.3, 'yellow', 'C', 9520);
      // slice in the middle, tugged
      ctx.save(); ctx.translate(d2 * 0.5, -100); ctx.rotate(Math.sin(t * 8) * 0.3);
      shape([[-80, 0], [80, 0], [0, -180]], { fill: { yellow: 1, pink: 0.3 }, line: 5, seed: 9530 });
      ctx.restore();
      if (t > wf) { S.burst(0, -200, 400, clamp(pop(t, wf, 0.3)), { yellow: 0.8 }); sfx('MINE!', 540, 1680, 110, pop(t, wf, 0.15), 'pink', -0.08); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wf, 'slam', { gain: 0.7 }); }
  // ───── L6 protected building ─────
  { const st = cut(6), wb = at('protected', 6);
    add('S07', st, 'village street: the giant pie now stands as a landmark with a brass plaque; PROTECTED stamp', (lt, d, t) => {
      camLerp([0, -360, 1.0], [0, -365, 1.08], eio(clamp(lt / d)));
      village(t);
      // plaque at its base
      rect(-320, 40, 220, 100, { fill: { yellow: 1 }, line: 5, seed: 9600 });
      text('EST. 1994', -210, 90, 28, { col: 'line', normal: true });
      if (t > wb) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('PROTECTED', 540, 1680, 100, eo(pop(t, wb, 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wb, 'stamp'); }
  // ───── L7 grandma asked to light it ─────
  { const st = cut(7), wl = at('light', 7);
    add('S08', st, 'grandma lights a single candle on the top of the giant pie; sparkle', (lt, d, t) => {
      camLerp([0, -800, 0.95], [0, -900, 1.02], eio(clamp(lt / d)));
      S.sky({ dusk: true }); S.ground(-2600, 2600);
      cathPie(0, 40, 0.6, 9700);
      // a single candle on top
      rect(-10, -940, 20, 60, { fill: { pink: 1 }, line: 3, seed: 9710 });
      if (t > wl) ellipse(0, -960, 14, 24, { fill: { yellow: 1 }, line: 3, seed: 9711 });
      grandma(-460, -40, 0.75, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      if (t > wl) S.burst(0, -960, 240, clamp(pop(t, wl, 0.3)), { yellow: 0.8 });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wl, 'sparkle', { gain: 0.7 }); }
  // ───── L8 whole village fed for a week ─────
  { const st = cut(8), ww = at('week', 8);
    add('S09', st, 'the whole village seated at long tables, eating; x50 stamp', (lt, d, t) => {
      camLerp([0, -320, 0.95], [0, -325, 1.02], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.1 }, { pink: 0.15 });
      // long table
      rect(-900, 80, 1800, 50, { fill: { paper: 1 }, line: 5, seed: 9800 });
      rect(-900, 130, 1800, 90, { fill: { pink: 0.8 }, line: 5, seed: 9801 });
      // crowd behind: 10 ghost silhouettes
      for (let i = 0; i < 10; i++) {
        const x = -780 + i * 170;
        ghost(x, 60, 0.55, { f: (i % 2) ? 1 : -1 });
        ellipse(x - 20, 70, 40, 12, { fill: { yellow: 0.6 }, line: 3, seed: 9810 + i });
      }
      hugePie(0, 80, 0.5, t, 9820);
      if (t > ww) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('x THE VILLAGE', 540, 1680, 90, eo(pop(t, ww, 0.18)), -0.09, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(ww, 'stamp'); }
  // ───── L9 the mayor came by, and said ─────
  { const st = cut(9), ws = at('mayor', 9);
    add('S10', st, 'the mayor arrives: ghost in a sash with a chain of office', (lt, d, t) => {
      camLerp([-80, -400, 1.2], [-80, -405, 1.3], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      // mayor = ghost with sash
      ghost(0, 120, 1.0, { f: 1 });
      ctx.save(); ctx.translate(0, -200);
      // sash
      shape([[-40, -120], [60, -120], [120, 60], [40, 60]], { fill: { pink: 1 }, line: 4, seed: 9900 });
      // chain
      for (let i = 0; i < 6; i++) ellipse(-30 + i * 10, 60 - i * 6, 12, 10, { fill: { yellow: 1 }, line: 3, seed: 9910 + i });
      ctx.restore();
      grandma(-460, 140, 0.85, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(ws, 'tock', { gain: 0.4 }); }
  // ───── L10 "Could we have the recipe?" ─────
  { const st = cut(10), wr = at('recipe', 10);
    add('S11', st, 'mayor close up, holds a tiny notebook; RECIPE? bubble', (lt, d, t) => {
      camLerp([0, -440, 1.5], [0, -445, 1.62], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      ghost(0, 140, 1.1, { f: 1 });
      // notebook in front
      rect(-60, -100, 120, 90, { fill: { paper: 1 }, line: 4, seed: 9950 });
      curve([[-40, -70], [40, -70]], 3, { seed: 9951 }); curve([[-40, -50], [40, -50]], 3, { seed: 9952 });
      bubble('RECIPE?', 560, 1680, 72, pop(t, wr - 0.3, 0.2), 480, 900);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wr, 'pop', { gain: 0.6 }); }
  // ───── L11 button: Grandma: "I'll bring it next time." ─────
  { const st = cut(11), wn = at('next', 11);
    add('S12', st, 'close on grandma, deadpan happy; NEXT TIME bubble; callback to hook composition', (lt, d, t) => {
      camLerp([-140, -440, 1.4], [-140, -445, 1.52], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.1 }, { pink: 0.15 });
      grandma(-140, 140, 1.05, { f: 1, age: 1, mood: 'sly', talk: t > wn - 0.35 ? 0.6 : 0, blink: blink(t) });
      bubble("NEXT TIME.", 580, 1680, 72, pop(t, wn - 0.3, 0.2), 360, 820);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wn, 'pop', { gain: 0.7 }); cue(wn + 0.35, 'tock', { gain: 0.4 }); }

  return { shots, cues: CUES };
}
