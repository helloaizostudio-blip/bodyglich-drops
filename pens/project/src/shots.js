// MISPRINT Ep 10: "Pens returned by post (since 1972)". Grandpa returns every pen. By post. With a letter.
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
/** a ballpoint pen, tilt radians */
function pen(x, y, s = 1, tilt = 0, col = 'blue', seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  rect(-10, -140, 20, 260, { fill: { [col]: 1 }, line: 3.5, seed });
  shape([[-10, 120], [10, 120], [0, 150]], { fill: { line: 0.85 }, line: 3, seed: seed + 1 });
  rect(-14, -160, 28, 24, { fill: { pink: 1 }, line: 3, seed: seed + 2 });
  rect(-4, -176, 8, 24, { fill: { line: 0.85 }, line: 3, seed: seed + 3 });
  ctx.restore();
}
/** a sealed envelope */
function envelope(x, y, s = 1, rot = 0, seed = 8100, labelled = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rect(-80, -50, 160, 100, { fill: { paper: 1 }, line: 4, seed });
  shape([[-80, -50], [0, 10], [80, -50]], { fill: { paper: 1, blue: 0.1 }, line: 4, seed: seed + 1 });
  ellipse(50, 30, 16, 16, { fill: { pink: 0.9 }, line: 3, seed: seed + 2 });
  if (labelled) text('PEN', 0, 36, 20, { col: 'line', normal: true });
  ctx.restore();
}
/** a mailbag spilling pens */
function mailbag(x, y, s = 1, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[-180, 0], [180, 0], [160, -220], [-160, -220]], { fill: { pink: 0.9 }, line: 5, seed });
  rect(-80, -240, 160, 40, { fill: { line: 0.85 }, line: 4, seed: seed + 1 });
  text('POST', 0, -40, 44, { col: 'paper' });
  // pens poking out
  for (let i = 0; i < 6; i++) { const u = (i - 2.5) * 0.3; pen(Math.cos(u) * 90, -220 - Math.sin(u) * 90, 0.5, u, ['blue','yellow','pink'][i % 3], seed + 10 + i); }
  ctx.restore();
}
/** a post office counter with a nameplate */
function postCounter(t) {
  wall({ blue: 0.28, paper: 0.6 }, { blue: 0.15 });
  rect(-700, 60, 1400, 60, { fill: { paper: 1 }, line: 5, seed: 8300 });
  rect(-700, 120, 1400, 100, { fill: { blue: 0.6 }, line: 5, seed: 8301 });
  rect(-620, -200, 240, 260, { fill: { paper: 1 }, line: 5, seed: 8302 });
  text('POST OFFICE', 0, -740, 76, { col: 'blue' });
  rect(-180, -56, 360, 60, { fill: { yellow: 1 }, line: 4, seed: 8310 });
  text('RESERVED FOR GRANDPA', 0, -24, 22, { col: 'line', normal: true });
}
/** a telephone with a cable */
function phone(x, y, s = 1, seed = 8400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-80, -40, 160, 40, { fill: { pink: 1 }, line: 5, seed });
  shape([[-70, -50], [70, -50], [60, -100], [-60, -100]], { fill: { pink: 1 }, line: 4, seed: seed + 1 });
  curve([[-110, -40], [-160, 0], [-140, 60]], 4, { seed: seed + 2 });
  ctx.restore();
}
/** a waiter silhouette (ghost with tray) */
function waiter(x, y, s = 1, seed = 8500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ghost(0, 0, 1, { f: 1 });
  rect(50, -200, 80, 10, { fill: { paper: 1 }, line: 3, seed });
  ellipse(90, -210, 30, 8, { fill: { yellow: 0.7 }, line: 3, seed: seed + 1 });
  ctx.restore();
}
/** a sombrero/hat for Peru reference (actually traditional poncho-ish is harder — simplify with sun+palm) */
function peruScene(t) {
  S.sky({});
  // ancient terraces
  for (let i = 0; i < 4; i++) rect(-900 + i * 300, -200 + i * 40, 240, 40, { fill: { yellow: 0.6, pink: 0.2 }, line: 4, seed: 8600 + i });
}
/** stacks of pens as a mountain (40,000) */
function penMountain(x, y, s = 1, seed = 8700) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let r = 0; r < 20; r++) {
    const row = r;
    const span = 500 - r * 22;
    const n = Math.max(3, 16 - r);
    for (let i = 0; i < n; i++) {
      const px = -span + (span * 2) * (i / (n - 1 || 1));
      const py = -r * 28;
      pen(px, py, 0.45, ((i + r) % 5 - 2) * 0.08, ['blue','yellow','pink'][(i + r) % 3], seed + r * 30 + i);
    }
  }
  ctx.restore();
}
/** a sad bare tree stump */
function stump(x, y, s = 1, seed = 8800) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-80, -40, 160, 50, { fill: { pink: 0.5, yellow: 0.3 }, line: 5, seed });
  ellipse(0, -40, 80, 20, { fill: { paper: 0.9 }, line: 4, seed: seed + 1 });
  for (let i = 1; i < 4; i++) ellipse(0, -40, 80 - i * 18, 20 - i * 4, { fill: {}, line: 2, seed: seed + 2 + i });
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // ───── L0 hook: grandpa at a desk, holding a single pen, three sealed envelopes beside him; EVERY PEN. stamp ─────
  { const st = cut(0), wp = at('returned', 0);
    add('S01', st, 'hook: grandpa at a desk, holding a pen, envelopes stacked; EVERY PEN. stamp', (lt, d, t) => {
      camLerp([0, -340, 1.1], [60, -345, 1.18], eio(clamp(lt / d)));
      wall({ pink: 0.2, paper: 0.6 }, { pink: 0.12 });
      // desk
      rect(-500, 60, 1000, 40, { fill: { paper: 1 }, line: 5, seed: 9000 });
      rect(-500, 100, 1000, 120, { fill: { yellow: 0.6, pink: 0.25 }, line: 5, seed: 9001 });
      // envelope stack
      for (let i = 0; i < 5; i++) envelope(-320 + i * 30, 50 - i * 12, 0.7, -0.05 + (i % 3 - 1) * 0.04, 9020 + i * 7, true);
      grandpa(180, -20, 0.95, { f: -1, age: 1, mood: 'neutral', armR: [-30, -40], blink: blink(t) });
      // pen in grandpa's hand
      pen(60, 20, 0.6, -0.3, 'blue', 9050);
      if (t > wp) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('EVERY PEN.', 540, 1680, 110, eo(pop(t, wp, 0.18)), -0.08, 'blue'); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(wp, 'stamp'); }
  // ───── L1 by post, with a letter — envelope flies in with a tag ─────
  { const st = cut(1), wp = at('post.', 1), wl = at('letter.', 1);
    add('S02', st, 'close on one envelope flying across, pen tucked inside, "pen enclosed" label', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -405, 1.32], eio(clamp(lt / d)));
      S.sky({});
      const k = clamp((t - st) / 1.4);
      ctx.save(); ctx.translate(lerp(-900, 540, k), -400 + Math.sin(k * 6) * 40);
      envelope(0, 0, 1.6, Math.sin(k * 4) * 0.1, 9100, true);
      ctx.restore();
      if (t > wp) sfx('WHOOSH!', 540, 1680, 90, pop(t, wp, 0.18), 'yellow', -0.08);
      if (t > wl) sfx('+ LETTER', 540, 1760, 70, pop(t, wl, 0.18), 'pink', 0.02);
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wp, 'zip', { gain: 0.6 }); cue(wl, 'pop', { gain: 0.5 }); }
  // ───── L2 since 1972 — a pen on a calendar that flips years ─────
  { const st = cut(2), w72 = at('1972.', 2);
    add('S03', st, 'calendar pages flying off; pen marks YEAR 1 then speeds; SINCE 1972 stamp', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -405, 1.3], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.08 }, { blue: 0.1 });
      // calendar
      rect(-300, -260, 600, 500, { fill: { paper: 1 }, line: 6, seed: 9200 });
      rect(-300, -260, 600, 100, { fill: { pink: 1 }, line: 5, seed: 9201 });
      text('1972', 0, -202, 72, { col: 'paper' });
      // grid
      for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) rect(-280 + c * 78, -140 + r * 70, 74, 66, { fill: {}, line: 2.5, seed: 9210 + r * 7 + c });
      // flying pages
      for (let i = 0; i < 4; i++) { const u = ((t - st) * 1.8 + i * 0.3) % 2; ctx.save(); ctx.translate(lerp(-100, 900, u), lerp(-240, -80, u)); ctx.rotate(u * 4); rect(-120, -80, 240, 160, { fill: { paper: 1 }, line: 4, seed: 9240 + i }); ctx.restore(); }
      if (t > w72) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1972', 540, 1680, 110, eo(pop(t, w72, 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.3, 'tock', { gain: 0.3 }); cue(w72, 'stamp'); }
  // ───── L3 post office keeps him on speed dial ─────
  { const st = cut(3), ws = at('speed', 3);
    add('S04', st, 'post office counter with RESERVED FOR GRANDPA plaque; phone ringing; clerk', (lt, d, t) => {
      camLerp([0, -340, 1.05], [0, -345, 1.12], eio(clamp(lt / d)));
      postCounter(t);
      ghost(-220, 20, 0.95, { f: 1 });
      phone(260, 40, 1.0, 9400);
      if (t > ws) { sfx('RING RING', 540, 1680, 90, pop(t, ws, 0.18), 'yellow', -0.06); for (let i = 0; i < 3; i++) { const u = clamp((t - ws) / 0.5) * (1 - i * 0.2); curve([[260 + 50 + i * 20, 40 - u * 200], [260 + 90 + i * 20, 40 - u * 220]], 4, { seed: 9410 + i }); } }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(ws, 'ding', { gain: 0.7 }); cue(ws + 0.25, 'ding', { gain: 0.6 }); }
  // ───── L4 last tuesday, pen to a waiter in Peru ─────
  { const st = cut(4), wp = at('Peru.', 4);
    add('S05', st, 'Peruvian terraced hills, a ghost-waiter with a tray; a pen in an envelope on the tray', (lt, d, t) => {
      camLerp([0, -340, 1.0], [40, -345, 1.1], eio(clamp(lt / d)));
      peruScene(t);
      waiter(200, 120, 1.1, 9500);
      // llama shape (two lumps + neck)
      ellipse(-460, 140, 90, 50, { fill: { paper: 1 }, line: 5, seed: 9510 });
      rect(-510, 60, 30, 100, { fill: { paper: 1 }, line: 4, seed: 9511 });
      ellipse(-520, 50, 30, 30, { fill: { paper: 1 }, line: 4, seed: 9512 });
      // the pen envelope on the tray
      envelope(290, -90, 0.75, -0.1, 9520, true);
      if (t > wp) sfx('PERU?', 540, 1680, 110, pop(t, wp, 0.18), 'pink', -0.08);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wp, 'tock', { gain: 0.5 }); }
  // ───── L5 waiter doesn't remember ─────
  { const st = cut(5), wn = at('not', 5);
    add('S06', st, 'close on the waiter ghost, shrugging; ???', (lt, d, t) => {
      camLerp([200, -400, 1.5], [200, -405, 1.62], eio(clamp(lt / d)));
      peruScene(t);
      waiter(200, 140, 1.3, 9500);
      if (t > wn) sfx('???', 540, 1680, 140, pop(t, wn, 0.2), 'pink', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wn, 'tock', { gain: 0.5 }); }
  // ───── L6 forty thousand pens — a mountain ─────
  { const st = cut(6), w40 = at('forty', 6);
    add('S07', st, 'vast mountain of pens; x40,000 stamp', (lt, d, t) => {
      camLerp([0, -380, 0.9], [0, -400, 0.95], eio(clamp(lt / d)));
      wall({ pink: 0.2, paper: 0.6 }, { pink: 0.12 });
      penMountain(0, 160, 1.4, 9600);
      if (t > w40) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('x40,000', 540, 1680, 150, eo(pop(t, w40, 0.18)), -0.1, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(w40, 'stamp'); }
  // ───── L7 the forest misses him — rows of bare stumps ─────
  { const st = cut(7), wf = at('forest', 7);
    add('S08', st, 'wide: a field of stumps stretching back; a single tiny tear', (lt, d, t) => {
      camLerp([0, -300, 0.95], [0, -305, 1.0], eio(clamp(lt / d)));
      S.sky({ dusk: true }); S.ground(-2600, 2600);
      for (let r = 0; r < 4; r++) for (let i = -4; i <= 4; i++) {
        const x = i * 260 + (r % 2) * 80, y = 60 + r * 60;
        stump(x, y, 1.0 - r * 0.12, 9700 + r * 10 + i);
      }
      if (t > wf) sfx('SNIFF.', 540, 1680, 100, pop(t, wf, 0.18), 'blue', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.3 }); }
  // ───── L8 yesterday, I let him sign for a parcel with my pen ─────
  { const st = cut(8), wp = at('pen.', 8);
    add('S09', st, 'kid and grandpa at a doorway; a parcel on the step; grandpa holds the kid\'s pen', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ yellow: 0.3, pink: 0.15 }, { pink: 0.12 });
      // parcel
      rect(-100, 160, 200, 80, { fill: { paper: 1 }, line: 5, seed: 9800 });
      curve([[0, 160], [0, 240]], 4, { col: INK.pink, seed: 9801 });
      curve([[-100, 200], [100, 200]], 4, { col: INK.pink, seed: 9802 });
      kid(-320, 80, 0.88, { f: 1, mood: 'happy', blink: blink(t) });
      grandpa(260, 80, 0.92, { f: -1, age: 1, mood: 'happy', armR: [-30, -40], blink: blink(t, 1) });
      pen(190, 20, 0.55, -0.4, 'blue', 9810);
      if (t > wp) sfx('UH OH.', 540, 1680, 90, pop(t, wp, 0.18), 'pink', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wp, 'thud', { gain: 0.5 }); }
  // ───── L9 he is drafting the letter — grandpa at desk, pen poised ─────
  { const st = cut(9), wd = at('drafting', 9);
    add('S10', st, 'grandpa at the desk, pen in hand over a huge sheet of paper; pile of crumpled drafts beside him', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -405, 1.3], eio(clamp(lt / d)));
      wall({ pink: 0.2, paper: 0.6 }, { pink: 0.12 });
      rect(-500, 60, 1000, 40, { fill: { paper: 1 }, line: 5, seed: 9900 });
      rect(-500, 100, 1000, 120, { fill: { yellow: 0.6, pink: 0.25 }, line: 5, seed: 9901 });
      // paper
      rect(-200, -40, 400, 100, { fill: { paper: 1 }, line: 5, seed: 9910 });
      for (let i = 0; i < 3; i++) curve([[-170, -20 + i * 26], [170, -20 + i * 26]], 3, { seed: 9911 + i });
      // crumpled balls
      for (let i = 0; i < 5; i++) ellipse(260 + i * 60, 50 - (i % 2) * 20, 30, 24, { fill: { paper: 1 }, line: 4, seed: 9920 + i });
      grandpa(-340, -20, 0.95, { f: 1, age: 1, mood: 'neutral', armR: [30, -40], blink: blink(t) });
      pen(-180, -20, 0.55, 0.3, 'blue', 9930);
      if (t > wd) S.clock(600, -1100, 100, (t - wd) * 10);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wd, 'tock', { gain: 0.4 }); }
  // ───── L10 button: he asked me to spell my name again ─────
  { const st = cut(10), wa = at('again.', 10);
    add('S11', st, 'close on kid, deadpan, resigned; AGAIN. bubble from offscreen', (lt, d, t) => {
      camLerp([0, -440, 1.4], [0, -445, 1.52], eio(clamp(lt / d)));
      wall({ yellow: 0.3, pink: 0.15 }, { pink: 0.12 });
      kid(0, 140, 1.05, { f: 1, mood: 'sly', blink: blink(t) });
      bubble('SPELL IT AGAIN.', 560, 1680, 62, pop(t, wa - 0.3, 0.2), 1080, 460);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wa, 'pop', { gain: 0.6 }); cue(wa + 0.3, 'tock', { gain: 0.4 }); }

  return { shots, cues: CUES };
}
