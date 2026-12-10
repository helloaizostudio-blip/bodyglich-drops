// MISPRINT Ep 7: "I'm fine (1988)". Grandpa told a doctor he was fine. The tests continue.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text, inks } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma } from './core/chars.js';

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
  rect(-2600, 0, 5200, 900, { fill: { blue: 0.35, paper: 0.5 }, line: 6, seed: 7310, n: 6 });
}
const SKIN = { pink: 0.4, yellow: 0.45 };
/** a doctor: white coat, head mirror, clipboard. old: grey hair+moustache; else young with yellow mop */
function doctor(x, y, s = 1, o = {}) {
  const f = o.f ?? 1, t = o.t || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * f, s);
  // legs
  rect(-52, -150, 34, 130, { fill: { blue: 0.8 }, line: 4.5, seed: 9000 }); rect(18, -150, 34, 130, { fill: { blue: 0.8 }, line: 4.5, seed: 9001 });
  ellipse(-32, -14, 40, 16, { fill: { line: 0.85 }, line: 4, seed: 9002 }); ellipse(38, -14, 40, 16, { fill: { line: 0.85 }, line: 4, seed: 9003 });
  // white coat
  const body = [[0, -340], [52, -320], [72, -240], [78, -160], [-78, -160], [-72, -240], [-52, -320]];
  shape(body, { fill: { paper: 1 }, line: 5.5, seed: 9010 });
  curve([[0, -336], [4, -240], [0, -162]], 4, { seed: 9011 });
  shape([[-26, -336], [26, -336], [0, -260]], { fill: { blue: 0.35 }, line: 4, sharp: true, seed: 9012 });
  // arms: left down, right holds clipboard unless armsUp
  if (o.clip !== false) { rect(28, -300, 26, 120, { fill: { paper: 1 }, line: 4.5, seed: 9013 });
    ctx.save(); ctx.translate(70, -190); ctx.rotate(-0.15);
    rect(-46, -66, 92, 120, { fill: { yellow: 0.8, paper: 0.5 }, line: 5, seed: 9014 });
    for (let i = 0; i < 4; i++) curve([[-30, -40 + i * 26], [30, -40 + i * 26]], 3.5, { seed: 9015 + i });
    ctx.restore(); }
  rect(-56, -302, 26, 128, { fill: { paper: 1 }, line: 4.5, seed: 9019 });
  // head
  const hy = -416;
  shape([[-54, hy + 50], [54, hy + 50], [58, hy - 30], [34, hy - 62], [-34, hy - 62], [-58, hy - 30]], { fill: SKIN, line: 5.5, seed: 9020 });
  // hair
  if (o.old) { shape([[-58, hy - 26], [-34, hy - 60], [34, hy - 60], [58, hy - 26], [58, hy - 48], [0, hy - 76], [-58, hy - 48]], { fill: { blue: 0.25, paper: 0.7 }, line: 4.5, seed: 9025 }); }
  else { const mop = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + 0.9 * i / 8); const r = i % 2 ? 56 : 70; mop.push([Math.cos(a) * r, hy - 34 + Math.sin(a) * r * 0.8]); } shape(mop, { fill: { yellow: 1 }, line: 4.5, seed: 9026 }); }
  // head mirror
  ellipse(0, hy - 58, 26, 26, { fill: { blue: 0.2, paper: 0.8 }, line: 5, seed: 9030 }); ellipse(0, hy - 58, 10, 10, { fill: { pink: 0.6 }, line: 3, seed: 9031 });
  curve([[-34, hy - 44], [0, hy - 70], [34, hy - 44]], 4, { seed: 9032 });
  // face
  const bl = o.blink || 0, look = o.look || [0, 0];
  [-1, 1].forEach((sg, i) => { ellipse(sg * 22, hy - 2, 16, bl ? 2.5 : 13, { fill: { paper: 1 }, line: 4.5, seed: 9040 + i }); if (!bl) ellipse(sg * 22 + look[0] * 6, hy - 2 + look[1] * 5, 5.5, 5.5, { fill: { line: 1 }, line: 0, knock: false, seed: 9042 + i }); });
  const sq = o.squint ? 1 : 0;
  if (sq) [-1, 1].forEach((sg, i) => curve([[sg * 22 - 14, hy - 16], [sg * 22 + 14, hy - 12 - sg * 2]], 5, { seed: 9044 + i }));
  ellipse(0, hy + 16, 12, 10, { fill: { pink: 0.8, yellow: 0.3 }, line: 4, seed: 9046 });
  if (o.old) shape([[-24, hy + 26], [24, hy + 26], [28, hy + 38], [0, hy + 46], [-28, hy + 38]], { fill: { blue: 0.25, paper: 0.7 }, line: 4, seed: 9047 });
  const open = clamp(o.talk || 0);
  if (open > 0.15) ellipse(0, hy + 40 + (o.old ? 10 : 0), 12, 4 + open * 10, { fill: { line: 1 }, line: 4, seed: 9048 });
  else if (!o.old) curve([[-12, hy + 40], [12, hy + 40]], 4.5, { seed: 9049 });
  ctx.restore();
}
/** exam bench */
function bench(x, y, s = 1, seed = 9100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-240, -200, 480, 60, { fill: { pink: 0.8 }, line: 5.5, seed });
  rect(-250, -210, 500, 20, { fill: { paper: 1 }, line: 4, seed: seed + 1 });
  rect(-210, -140, 28, 140, { fill: { blue: 0.6 }, line: 4.5, seed: seed + 2 }); rect(182, -140, 28, 140, { fill: { blue: 0.6 }, line: 4.5, seed: seed + 3 });
  ctx.restore();
}
/** a beeping machine box */
function machine(x, y, s = 1, t = 0, seed = 9200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-90, -260, 180, 260, { fill: { blue: 0.5, paper: 0.5 }, line: 5.5, seed });
  rect(-66, -232, 132, 90, { fill: { line: 0.85 }, line: 4, seed: seed + 1 });
  const ph = Math.floor(t * 8);
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; const sp = (i + ph) % 5 === 0 ? -26 : 0; pts.push([-56 + u * 112, -186 + sp]); }
  curve(pts, 4, { col: INK.yellow, seed: seed + 2 });
  for (let i = 0; i < 3; i++) ellipse(-40 + i * 40, -100, 11, 11, { fill: i === ph % 3 ? { pink: 1 } : { paper: 1 }, line: 3.5, seed: seed + 3 + i });
  ctx.restore();
}
/** a blood vial */
function vial(x, y, s = 1, seed = 9300, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  rect(-16, -76, 32, 76, { fill: { paper: 1 }, line: 3.5, seed });
  rect(-16, -40, 32, 40, { fill: { pink: 1 }, line: 0, knock: false, seed: seed + 1 });
  rect(-20, -88, 40, 14, { fill: { blue: 0.7 }, line: 3.5, seed: seed + 2 });
  ctx.restore();
}
function office(stripeInk = { blue: 0.12 }) {
  wall({ paper: 0.85, blue: 0.08 }, stripeInk);
  // eye chart + poster
  rect(-700, -1150, 220, 300, { fill: { paper: 1 }, line: 5, seed: 9400 });
  text('E', -590, -1060, 70, { col: 'line' }); text('F P', -590, -990, 44, { col: 'line' }); text('T O Z', -590, -930, 28, { col: 'line' });
  rect(480, -1120, 240, 240, { fill: { yellow: 0.6 }, line: 5, seed: 9401 });
  S.heart(600, -1000, 1.4, { pink: 1 });
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // ───── L0 hook: exam room, grandpa on the bench, doctor with clipboard; SINCE 1988 stamp ─────
  { const st = cut(0), w88 = at('1988', 0);
    add('S01', st, 'hook: 1988 exam room, grandpa on bench, old doctor; SINCE 1988 stamp', (lt, d, t) => {
      camLerp([0, -340, 1.05], [0, -345, 1.12], eio(clamp(lt / d)));
      office();
      bench(220, 160, 1.05);
      grandpa(220, -30, 0.92, { f: -1, age: 1, mood: 'neutral', blink: blink(t) });
      doctor(-320, 160, 1.0, { f: 1, old: true, t, blink: blink(t, 1), talk: t < w88 ? 0.5 : 0 });
      if (t > w88) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1988', 540, 1500, 105, eo(pop(t, w88, 0.18)), -0.08, 'blue'); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(w88, 'stamp'); }
  // ───── L1 "I'm fine." ─────
  { const st = cut(1), wf = at('fine', 1);
    add('S02', st, 'closer on grandpa: I\'M FINE bubble', (lt, d, t) => {
      camLerp([150, -380, 1.3], [150, -385, 1.4], eio(clamp(lt / d)));
      office(); bench(220, 160, 1.05);
      grandpa(220, -30, 0.92, { f: -1, age: 1, mood: 'neutral', talk: t > wf - 0.4 ? 0.6 : 0, blink: blink(t) });
      doctor(-320, 160, 1.0, { f: 1, old: true, t, squint: true });
      bubble("I'M FINE.", 620, 1480, 72, pop(t, wf - 0.3, 0.2), 740, 820);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wf, 'pop', { gain: 0.7 }); }
  // ───── L2 the doctor didn't believe him ─────
  { const st = cut(2), wb = at('believe', 2);
    add('S03', st, 'close on doctor, squinting hard; HMM. sfx', (lt, d, t) => {
      camLerp([-250, -400, 1.5], [-250, -405, 1.62], eio(clamp(lt / d)));
      office(); doctor(-320, 160, 1.1, { f: 1, old: true, t, squint: true, look: [0.5, -0.1] });
      if (t > wb) sfx('HMM.', 640, 1450, 120, pop(t, wb, 0.15), 'pink', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wb, 'tock', { gain: 0.5 }); }
  // ───── L3 running tests for 38 years: treadmill ─────
  { const st = cut(3), wy = at('years', 3);
    add('S04', st, 'grandpa jogging on a treadmill, wired up; 38 YEARS stamp', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ blue: 0.2, paper: 0.7 }, { blue: 0.12 });
      // treadmill
      rect(-360, 160, 720, 36, { fill: { line: 0.85 }, line: 5, seed: 9500 });
      for (let i = 0; i < 8; i++) { const u = ((t * 1.4 + i / 8) % 1); curve([[-340 + u * 680, 166], [-340 + u * 680, 190]], 4, { col: INK.paper, seed: 9501 + i }); }
      rect(-400, -200, 26, 400, { fill: { blue: 0.6 }, line: 4.5, seed: 9510 }); rect(-400, -210, 240, 26, { fill: { blue: 0.6 }, line: 4.5, seed: 9511 });
      grandpa(40, 150, 0.95, { f: -1, age: 1, mood: 'neutral', legs: 'walk', ph: t * 9, lean: -4, blink: blink(t) });
      machine(430, 170, 0.9, t, 9520);
      curve([[40, -120], [240, -60], [350, -80]], 4.5, { seed: 9530 });
      doctor(-560, 170, 0.9, { f: 1, old: true, t });
      if (t > wy) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('38 YEARS', 540, 1500, 110, eo(pop(t, wy, 0.18)), -0.09, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wy, 'stamp'); }
  // ───── L4 four thousand blood samples ─────
  { const st = cut(4), wb = at('blood', 4);
    add('S05', st, 'shelves of blood vials; x4,000 stamp', (lt, d, t) => {
      camLerp([0, -480, 1.1], [0, -485, 1.2], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.08 }, { pink: 0.1 });
      for (let r = 0; r < 4; r++) { rect(-640, -1280 + r * 300, 1280, 20, { fill: { blue: 0.5, paper: 0.5 }, line: 4.5, seed: 9600 + r });
        for (let i = 0; i < 12; i++) vial(-580 + i * 106, -1290 + r * 300, 1.15, 9610 + r * 13 + i, ((r * 12 + i) % 5 - 2) * 0.04); }
      if (t > wb) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('x4,000', 540, 1680, 150, eo(pop(t, wb, 0.18)), -0.1, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wb, 'stamp'); }
  // ───── L5 three machines plugged in right now ─────
  { const st = cut(5), wp = at('plugged', 5);
    add('S06', st, 'grandpa in an armchair with three beeping machines; BEEP BEEP BEEP', (lt, d, t) => {
      camLerp([0, -360, 1.1], [0, -365, 1.2], eio(clamp(lt / d)));
      wall({ blue: 0.2, paper: 0.7 }, { blue: 0.12 });
      machine(-520, 170, 0.95, t, 9700); machine(-250, 170, 0.8, t + 0.4, 9720); machine(520, 170, 0.9, t + 0.8, 9740);
      grandpa(140, 140, 0.95, { f: 1, age: 1, mood: 'neutral', blink: blink(t) });
      curve([[-440, -60], [-180, 0], [80, -80]], 4.5, { seed: 9750 }); curve([[-220, -40], [0, 20], [110, -60]], 4.5, { seed: 9751 }); curve([[460, -60], [300, 10], [190, -70]], 4.5, { seed: 9752 });
      if (t > wp) { const k = Math.floor(t * 3) % 3; sfx('BEEP.', 300 + k * 160, 1460 + (k % 2) * 70, 70, 1, 'yellow', -0.06 + k * 0.05); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wp, 'pop', { gain: 0.5 }); cue(wp + 0.35, 'pop', { gain: 0.4 }); cue(wp + 0.7, 'pop', { gain: 0.4 }); }
  // ───── L6 the doctor retired; his son took over ─────
  { const st = cut(6), wr = at('retired', 6), ws = at('son', 6);
    add('S07', st, 'old doctor shuffles off right; young doctor pops in left; RETIRED stamp', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.16], eio(clamp(lt / d)));
      office();
      const xo = -100 + clamp((t - st) / 2) * 620;
      doctor(xo, 160, 0.95, { f: 1, old: true, t, clip: false });
      if (t > wr) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('RETIRED', xo * 0.4 + 640, 560, 90, eo(pop(t, wr, 0.18)), -0.08, 'blue'); ctx.setTransform(1, 0, 0, 1, 0, 0); }
      if (t > ws - 0.1) { const k = eob(pop(t, ws - 0.1, 0.25)); ctx.save(); ctx.translate(-460 * 1, 160); ctx.scale(k, k); ctx.translate(460, -160); doctor(-460, 160, 0.95, { f: 1, t, blink: blink(t) }); ctx.restore(); S.burst(-460, -200, 260, 1 - pop(t, ws + 0.3, 0.4), { yellow: 0.7 }); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wr, 'stamp'); cue(ws, 'boing', { gain: 0.6 }); }
  // ───── L7 the results finally came back ─────
  { const st = cut(7), wre = at('results', 7);
    add('S08', st, 'a giant envelope stamped RESULTS slides in', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -405, 1.3], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.08 }, { blue: 0.1 });
      const k = eob(pop(t, st + 0.15, 0.4));
      ctx.save(); ctx.translate(lerp(-1400, 0, k), -420); ctx.rotate(-0.06);
      rect(-440, -300, 880, 600, { fill: { paper: 1 }, line: 8, seed: 9800 });
      shape([[-440, -300], [0, 40], [440, -300]], { fill: { paper: 1, yellow: 0.15 }, line: 6, sharp: true, seed: 9801 });
      ellipse(300, 160, 90, 90, { fill: { pink: 0.9 }, line: 5, seed: 9802 });
      text('RESULTS', 0, 180, 92, { col: 'blue' });
      ctx.restore();
      if (t > wre) S.speedLines(140, 700, 800, 500, -1, 7, t);
    });
    cue(st + 0.15, 'zip', { gain: 0.6 }); cue(wre, 'thud', { gain: 0.6 }); }
  // ───── L8 he read them for a long time ─────
  { const st = cut(8), wl = at('long', 8);
    add('S09', st, 'young doctor reading a scroll that unrolls to the floor; clock spins', (lt, d, t) => {
      camLerp([0, -380, 1.15], [0, -385, 1.25], eio(clamp(lt / d)));
      office();
      const un = clamp((t - st) / 2.2);
      doctor(-180, 160, 1.0, { f: 1, t, clip: false, look: [0.2, 0.5], blink: blink(t) });
      ctx.save(); ctx.translate(60, -400);
      rect(-130, -40, 260, 80 + un * 900, { fill: { paper: 1 }, line: 5.5, seed: 9900 });
      for (let i = 0; i < 3 + un * 10; i++) curve([[-100, 10 + i * 70], [100, 10 + i * 70]], 3.5, { seed: 9901 + i });
      ellipse(0, 80 + un * 900, 130, 34, { fill: { paper: 1 }, line: 5, seed: 9950 });
      ctx.restore();
      S.clock(600, -1050, 110, (t - st) * 9);
      if (t > wl) sfx('...', 320, 1450, 120, pop(t, wl, 0.2), 'paper', 0);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(st + 0.5, 'tock', { gain: 0.4 }); cue(st + 1.0, 'tock', { gain: 0.4 }); }
  // ───── L9 then he looked up, and said ─────
  { const st = cut(9), ws = at('said', 9);
    add('S10', st, 'close on the young doctor, slow look up to camera', (lt, d, t) => {
      camLerp([-180, -420, 1.55], [-180, -425, 1.7], eio(clamp(lt / d)));
      office();
      const up = eio(clamp((t - st) / 1.2));
      doctor(-180, 160, 1.1, { f: 1, t, clip: false, look: [0.3, lerp(0.6, -0.3, up)], blink: blink(t) });
      if (t > ws) sfx('. . .', 600, 1450, 100, pop(t, ws, 0.25), 'paper', 0);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(ws, 'heartbeat', { gain: 0.5 }); }
  // ───── L10 "You're fine." ─────
  { const st = cut(10), wf = at('fine', 10);
    add('S11', st, 'YOU\'RE FINE bubble, burst behind the doctor', (lt, d, t) => {
      camLerp([-180, -400, 1.4], [-180, -405, 1.5], eio(clamp(lt / d)));
      office();
      if (t > wf - 0.2) S.burst(-180, -500, 600, clamp(pop(t, wf - 0.2, 0.4)), { yellow: 0.8 });
      doctor(-180, 160, 1.1, { f: 1, t, clip: false, talk: t > wf - 0.35 ? 0.7 : 0, blink: blink(t) });
      bubble("YOU'RE FINE.", 580, 1480, 72, pop(t, wf - 0.3, 0.2), 440, 760);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wf, 'sparkle', { gain: 0.7 }); }
  // ───── L11 Grandpa: "I know." ─────
  { const st = cut(11), wk = at('know', 11);
    add('S12', st, 'button: grandpa deadpan to camera, I KNOW bubble', (lt, d, t) => {
      camLerp([160, -400, 1.35], [160, -405, 1.48], eio(clamp(lt / d)));
      office(); bench(220, 160, 1.05);
      grandpa(220, -30, 0.95, { f: -1, age: 1, mood: 'sly', talk: t > wk - 0.35 ? 0.5 : 0, blink: blink(t) });
      bubble('I KNOW.', 560, 1480, 76, pop(t, wk - 0.3, 0.2), 680, 840);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wk, 'pop', { gain: 0.7 }); cue(wk + 0.35, 'tock', { gain: 0.4 }); }

  return { shots, cues: CUES };
}
