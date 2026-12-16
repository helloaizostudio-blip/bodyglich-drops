// MISPRINT Ep 11: "One French word since 1979". Grandma learned 'baguette'. She uses it everywhere.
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
  rect(-2600, 0, 5200, 900, { fill: { blue: 0.3, paper: 0.5 }, line: 6, seed: 7310, n: 6 });
}

/** a baguette (long bread with hatch scoring) */
function baguette(x, y, s = 1, tilt = 0, seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  shape([[-260, 0], [-240, -40], [240, -40], [260, 0], [240, 40], [-240, 40]], { fill: { yellow: 1, pink: 0.25 }, line: 5, seed });
  for (let i = -3; i <= 3; i++) curve([[i * 60 - 14, -24], [i * 60 + 14, -8]], 4, { seed: seed + 5 + i });
  for (let i = -3; i <= 3; i++) curve([[i * 60 - 14, 10], [i * 60 + 14, 24]], 3.5, { seed: seed + 15 + i });
  ctx.restore();
}
/** chalkboard with text */
function chalkboard(x, y, s = 1, line1 = '', line2 = '', seed = 8100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-400, -220, 800, 440, { fill: { blue: 0.9, line: 0.3 }, line: 7, seed });
  rect(-420, -240, 840, 24, { fill: { yellow: 0.8, pink: 0.3 }, line: 5, seed: seed + 1 });
  text(line1, 0, -60, 72, { col: 'paper' });
  text(line2, 0, 70, 56, { col: 'paper' });
  ctx.restore();
}
/** a flat world map backdrop with a few pins */
function worldMap(t) {
  wall({ paper: 0.9, blue: 0.1 }, null);
  for (const [cx, cy, rx, ry, sd] of [[-520, -400, 180, 120, 8200], [-240, -300, 220, 150, 8201], [60, -360, 200, 130, 8202], [340, -420, 150, 110, 8203], [460, -200, 160, 90, 8204], [-440, -120, 120, 70, 8205]]) {
    ellipse(cx, cy, rx, ry, { fill: { yellow: 0.5, pink: 0.1 }, line: 5, seed: sd });
  }
  const pins = [[-240, -300], [60, -360], [460, -200]];
  pins.forEach((p, i) => {
    const t0 = 0.3 + i * 0.5;
    const k = clamp((t - t0) / 0.2);
    if (k <= 0) return;
    ellipse(p[0], p[1], 20 * eob(k), 20 * eob(k), { fill: { pink: 1 }, line: 3, seed: 8300 + i });
  });
}
/** a stall facade with signs */
function stall(x, y, s, label1, label2, col = 'pink', seed = 8400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-300, -300, 600, 80, { fill: { [col]: 1 }, line: 6, seed });
  text(label1, 0, -258, 48, { col: 'paper' });
  rect(-280, -210, 560, 60, { fill: { paper: 1 }, line: 5, seed: seed + 1 });
  text(label2, 0, -175, 32, { col: 'line', normal: true });
  rect(-300, -20, 600, 60, { fill: { paper: 1 }, line: 5, seed: seed + 2 });
  rect(-300, 40, 600, 100, { fill: { blue: 0.5 }, line: 5, seed: seed + 3 });
  ctx.restore();
}
/** signpost with arrows */
function signposts(x, y, s, items, seed = 8500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-10, -300, 20, 500, { fill: { line: 0.85 }, line: 4, seed });
  items.forEach(([label, dir], i) => {
    const sgn = dir < 0 ? -1 : 1;
    const yy = -280 + i * 90;
    const pts = sgn > 0
      ? [[0, yy], [220, yy], [260, yy + 30], [220, yy + 60], [0, yy + 60]]
      : [[0, yy], [-220, yy], [-260, yy + 30], [-220, yy + 60], [0, yy + 60]];
    shape(pts, { fill: { yellow: 1 }, line: 5, seed: seed + i + 1 });
    text(label, sgn * 90, yy + 36, 30, { col: 'line', normal: true });
  });
  ctx.restore();
}
/** tally marks */
function tally(x, y, s, count, seed = 8600) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < count; i++) {
    const gx = (i % 5) * 44 - 100 + Math.floor(i / 5) * 280;
    if (i % 5 === 4) {
      curve([[gx - 100, -60], [gx + 40, 60]], 7, { seed: seed + i });
    } else {
      rect(gx - 4, -60, 8, 120, { fill: { line: 1 }, line: 3, seed: seed + i });
    }
  }
  ctx.restore();
}
/** a sad baker (ghost in a chef hat with tears) */
function baker(x, y, s, tears = 0, seed = 8700) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ghost(0, 0, 1.0, { f: 1 });
  shape([[-70, -170], [70, -170], [80, -240], [-80, -240]], { fill: { paper: 1 }, line: 5, seed });
  ellipse(0, -250, 90, 40, { fill: { paper: 1 }, line: 5, seed: seed + 1 });
  if (tears > 0) {
    for (let i = 0; i < 2; i++) {
      const tx = (i === 0 ? -30 : 30);
      const ty = -80 + (tears * 60) % 120;
      shape([[tx - 10, ty], [tx + 10, ty], [tx, ty + 24]], { fill: { blue: 0.9 }, line: 2, seed: seed + 10 + i });
    }
  }
  ctx.restore();
}
/** a medal on a ribbon */
function medal(x, y, s, seed = 8800) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[-60, -200], [60, -200], [20, -60], [-20, -60]], { fill: { blue: 0.9 }, line: 4, seed });
  shape([[-40, -200], [40, -200], [10, -60], [-10, -60]], { fill: { pink: 1 }, line: 4, seed: seed + 1 });
  ellipse(0, 20, 110, 110, { fill: { yellow: 1 }, line: 6, seed: seed + 2 });
  ellipse(0, 20, 80, 80, { fill: {}, line: 5, seed: seed + 3 });
  text('★', 0, 32, 100, { col: 'pink' });
  ctx.restore();
}
/** french tricolor flag */
function tricolor(x, y, s, t = 0, seed = 8900) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-10, -300, 16, 500, { fill: { line: 0.85 }, line: 3, seed });
  const sway = Math.sin(t * 2) * 10;
  shape([[6, -300], [360 + sway, -290 + sway * 0.3], [360 + sway, -120 + sway * 0.3], [6, -130]],
    { fill: { paper: 1 }, line: 4, seed: seed + 1 });
  shape([[6, -300], [124 + sway * 0.3, -295], [124 + sway * 0.3, -125], [6, -130]], { fill: { blue: 1 }, line: 2, seed: seed + 2 });
  shape([[244 + sway * 0.6, -293], [360 + sway, -290 + sway * 0.3], [360 + sway, -120 + sway * 0.3], [244 + sway * 0.6, -123]], { fill: { pink: 1 }, line: 2, seed: seed + 3 });
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // L0 hook
  { const st = cut(0), w79 = at('1979', 0);
    add('S01', st, 'hook: grandma in a Paris classroom, chalkboard FRANÇAIS 101, 1979 stamp', (lt, d, t) => {
      camLerp([0, -340, 1.05], [0, -345, 1.14], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.1 }, { pink: 0.12 });
      chalkboard(0, -480, 1.0, 'FRANÇAIS', '101', 9000);
      rect(-520, 160, 1040, 50, { fill: { paper: 1 }, line: 5, seed: 9020 });
      rect(-520, 210, 1040, 110, { fill: { blue: 0.7 }, line: 5, seed: 9021 });
      grandma(0, -40, 1.0, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      if (t > w79) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1979', 540, 1680, 105, eo(pop(t, w79, 0.18)), -0.08, 'blue'); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(w79, 'stamp'); }
  // L1 Baguette trophy
  { const st = cut(1), wb = at('baguette', 1);
    add('S02', st, 'close grandma hoisting a baguette; giant BAGUETTE sfx', (lt, d, t) => {
      camLerp([0, -400, 1.4], [0, -405, 1.5], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.15 }, { yellow: 0.1 });
      grandma(0, 100, 1.2, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      baguette(0, -320, 1.1, -0.35 + Math.sin(t * 4) * 0.05, 9100);
      if (t > wb) sfx('BAGUETTE!', 540, 1680, 120, pop(t, wb, 0.18), 'yellow', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wb, 'ding', { gain: 0.8 }); }
  // L2 world map / every language
  { const st = cut(2), ws = at('since', 2);
    add('S03', st, 'world map backdrop; pins drop on cities', (lt, d, t) => {
      camLerp([0, -300, 1.0], [0, -305, 1.08], eio(clamp(lt / d)));
      worldMap(t - st);
      grandma(-400, 220, 0.8, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      baguette(-180, 190, 0.5, 0.15, 9200);
      if (t > ws) sfx('EVERYWHERE.', 540, 1680, 90, pop(t, ws, 0.2), 'pink', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(ws, 'tock', { gain: 0.5 }); }
  // L3 Tokyo
  { const st = cut(3), wb = at('baguette', 3);
    add('S04', st, 'Tokyo ramen stall; bewildered chef; BAGUETTE? bubble', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -325, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      stall(0, 40, 1.0, 'ラーメン', 'RAMEN · TOKYO', 'pink', 9300);
      ghost(220, 60, 0.85, { f: -1 });
      grandma(-280, 100, 0.95, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      bubble('BAGUETTE?', 560, 1680, 76, pop(t, wb - 0.3, 0.2), -280, 60);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wb, 'pop', { gain: 0.6 }); }
  // L4 Rome
  { const st = cut(4), wb = at('baguette', 4);
    add('S05', st, 'Roman piazza; stranger with bread; BELLA BAGUETTE bubble', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -325, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.15 }, { yellow: 0.1 });
      stall(0, 40, 1.0, 'ROMA', 'PANETTERIA', 'yellow', 9400);
      ghost(220, 60, 0.85, { f: -1 });
      baguette(220, -40, 0.55, -0.2, 9410);
      grandma(-280, 100, 0.95, { f: 1, age: 1, mood: 'sly', blink: blink(t) });
      bubble('BELLA BAGUETTE!', 540, 1680, 68, pop(t, wb - 0.3, 0.2), -280, 60);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wb, 'pop', { gain: 0.6 }); }
  // L5 Berlin signpost
  { const st = cut(5), wb = at('baguette', 5);
    add('S06', st, 'Berlin street: signposts with arrows; BAGUETTE? bubble', (lt, d, t) => {
      camLerp([0, -320, 1.0], [-80, -325, 1.08], eio(clamp(lt / d)));
      S.sky({}); S.ground(-2600, 2600);
      signposts(260, 80, 1.0, [['MUSEUM', 1], ['U-BAHN', 1], ['BRANDENBURG', 1]], 9500);
      grandma(-280, 100, 0.95, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      bubble('BAGUETTE?', 540, 1680, 76, pop(t, wb - 0.3, 0.2), -280, 60);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wb, 'pop', { gain: 0.6 }); }
  // L6 understood four times
  { const st = cut(6), wf = at('four', 6);
    add('S07', st, 'clipboard tally reveals 4', (lt, d, t) => {
      camLerp([0, -400, 1.1], [0, -405, 1.2], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.08 }, { blue: 0.08 });
      rect(-280, -280, 560, 500, { fill: { paper: 1 }, line: 6, seed: 9600 });
      rect(-80, -320, 160, 40, { fill: { pink: 1 }, line: 5, seed: 9601 });
      text('UNDERSTOOD', 0, -210, 40, { col: 'line', normal: true });
      const k = clamp((t - wf) / 0.5);
      tally(-120, -60, 1.0, Math.min(4, Math.floor(k * 5)), 9620);
      if (t > wf) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('4 TIMES', 540, 1680, 110, eo(pop(t, wf, 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wf, 'stamp'); }
  // L7 three bakers cried
  { const st = cut(7), wc = at('cried', 7);
    add('S08', st, 'three bakers; tears; 3 stamp', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -345, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.12 });
      baker(-340, 180, 0.85, t > wc ? (t - wc) : 0, 9700);
      baker(0, 180, 0.9, t > wc ? (t - wc + 0.2) : 0, 9710);
      baker(340, 180, 0.85, t > wc ? (t - wc + 0.4) : 0, 9720);
      if (t > wc) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('3 BAKERS', 540, 1680, 100, eo(pop(t, wc, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wc, 'stamp'); }
  // L8 embassy medal
  { const st = cut(8), wm = at('medal', 8);
    add('S09', st, 'tricolor; medal drops in on a ribbon', (lt, d, t) => {
      camLerp([0, -360, 1.0], [0, -365, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.12 }, { blue: 0.12 });
      tricolor(-320, -200, 1.0, t, 9800);
      const k = clamp((t - wm) / 0.4);
      if (k > 0) {
        ctx.save(); ctx.translate(120, lerp(-800, -40, eob(k))); ctx.scale(1.4, 1.4);
        medal(0, 0, 1.0, 9810);
        ctx.restore();
      }
      if (t > wm) sfx('CLUNK.', 540, 1680, 100, pop(t, wm, 0.18), 'yellow', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wm, 'ding', { gain: 0.8 }); }
  // L9 she thanked them
  { const st = cut(9), wb = at('baguette', 9);
    add('S10', st, 'Grandma holds the medal, MERCI POUR LA BAGUETTE bubble', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -405, 1.3], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.12 });
      grandma(-40, 100, 1.1, { f: 1, age: 1, mood: 'sly', talk: t > wb - 0.3 ? 0.6 : 0, blink: blink(t) });
      medal(180, -120, 0.7, 9900);
      bubble('MERCI POUR LA BAGUETTE!', 540, 1680, 56, pop(t, wb - 0.3, 0.2), -40, 60);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wb, 'pop', { gain: 0.7 }); }
  // L10 they sent another
  { const st = cut(10), wa = at('another', 10);
    add('S11', st, 'two medals; ANOTHER sfx', (lt, d, t) => {
      camLerp([0, -380, 1.1], [0, -385, 1.22], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.12 }, { blue: 0.12 });
      rect(-140, 40, 280, 180, { fill: { paper: 1 }, line: 6, seed: 9950 });
      rect(-160, 20, 320, 30, { fill: { yellow: 1 }, line: 5, seed: 9951 });
      medal(-70, -40, 0.9, 9960);
      const k = clamp((t - wa) / 0.4);
      if (k > 0) {
        ctx.save(); ctx.translate(90, lerp(-900, -40, eob(k))); ctx.scale(0.9, 0.9);
        medal(0, 0, 1.0, 9970);
        ctx.restore();
      }
      if (t > wa) sfx('ANOTHER.', 540, 1680, 100, pop(t, wa, 0.18), 'pink', -0.08);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wa, 'tock', { gain: 0.6 }); cue(wa + 0.35, 'ding', { gain: 0.5 }); }

  return { shots, cues: CUES };
}
