// MISPRINT Ep 21: "Airport security queue - 4 hours, 3 people"
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text, inks } from './core/riso.js';
import * as S from './core/sets.js';
import { grandma, grandpa, kid, ghost } from './core/chars.js';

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
function slam(str, x, y, size, col = 'yellow') {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(x, y);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.pink; ctx.fillText(str, 12, 12);
  ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK.line; ctx.strokeText(str, 0, 0); ctx.fillStyle = INK[col] || col; ctx.fillText(str, 0, 0);
  ctx.restore();
}
function wall(fill, stripe) {
  rect(-2600, -1700, 5200, 1700, { fill, line: 0, seed: 7300 });
  if (stripe) for (let x = -2600; x < 2600; x += 140) rect(x, -1700, 46, 1700, { fill: stripe, line: 0, knock: false, seed: 7301 + ((x / 140) | 0) % 5 });
  rect(-2600, 0, 5200, 900, { fill: { blue: 0.3, paper: 0.5 }, line: 6, seed: 7310, n: 6 });
}
function zigzag(t, n = 12) {
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 2);
    const leftToRight = row % 2 === 0;
    const xProg = (i % 2) / 2;
    const x = leftToRight ? lerp(-460, 460, xProg) : lerp(460, -460, xProg);
    const y = -260 + row * 90;
    const wobble = Math.sin(t * 2 + i) * 4;
    curve([[x - 200, y + wobble], [x + 200, y + wobble]], 8, { seed: 9000 + i });
  }
}
function stanchion(x, y, s = 1, seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-8, -80, 16, 80, { fill: { line: 0.85 }, line: 3, seed });
  ellipse(0, -90, 16, 16, { fill: { yellow: 1 }, line: 3, seed: seed + 1 });
  ellipse(0, 20, 30, 10, { fill: { line: 0.85 }, line: 3, seed: seed + 2 });
  ctx.restore();
}
function detector(x, y, s = 1, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-100, -280, 200, 40, { fill: { pink: 0.85 }, line: 5, seed });
  rect(-110, -240, 30, 240, { fill: { blue: 0.6 }, line: 5, seed: seed + 1 });
  rect(80, -240, 30, 240, { fill: { blue: 0.6 }, line: 5, seed: seed + 2 });
  ctx.restore();
}
function laptop(x, y, s = 1, seed = 8300) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-120, -80, 240, 16, { fill: { line: 0.85 }, line: 4, seed });
  shape([[-120, -80], [120, -80], [140, -200], [-140, -200]], { fill: { paper: 1 }, line: 5, seed: seed + 1 });
  for (let i = 0; i < 4; i++) rect(-100 + i * 60, -180, 40, 40, { fill: { pink: 0.5 + i * 0.1 }, line: 3, seed: seed + 2 + i });
  ctx.restore();
}
function clock(x, y, s, label, seed = 8500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 90, 90, { fill: { paper: 1 }, line: 6, seed });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    rect(Math.cos(a) * 72 - 3, Math.sin(a) * 72 - 3, 6, 6, { fill: { line: 1 }, line: 0, knock: false, seed: seed + i });
  }
  text(label, 0, 12, 36, { col: 'line', normal: true });
  ctx.restore();
}
function plane(x, y, s = 1, seed = 8600) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[0, 0], [60, -8], [80, -20], [60, -16], [40, -8], [-60, -8], [-80, 0], [-60, 8], [40, 16], [60, 20], [80, 16], [60, 8]], { fill: { yellow: 1 }, line: 4, seed });
  ctx.restore();
}
function board(x, y, s = 1, seed = 8400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-260, -200, 520, 400, { fill: { line: 0.88 }, line: 6, seed });
  for (let r = 0; r < 4; r++) {
    text('FLIGHT ' + (100 + r * 37), -180, -140 + r * 90, 28, { col: 'yellow' });
    text('DEPARTED', 80, -140 + r * 90, 28, { col: 'pink' });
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

  // L0 HOOK
  { const st = cut(0), w7 = at('seven', 0);
    add('S01', st, 'HOOK: clock at 7, plane taking off', (lt, d, t) => {
      camLerp([0, -340, 1.0], [10, -342, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.1 }, { pink: 0.1 });
      clock(-280, -280, 1.6, '7:00', 8500);
      const px = lerp(-200, 400, clamp((t - st) / d));
      plane(px, 100, 1.2, 8600);
      if (t > w7) slam("FLIGHT @ 7AM", 540, 1600, 130, 'yellow');
    });
    cue(0.02, 'whoosh', { gain: 0.6 }); cue(w7, 'stamp', { gain: 1.0 }); }

  // L1
  { const st = cut(1), w5 = at('five', 1);
    add('S02', st, 'massive zigzag queue, tiny Priya at back', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -320, 1.05], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.1 }, { blue: 0.1 });
      zigzag(t, 14);
      stanchion(-460, -160, 0.8, 8000);
      stanchion(460, -160, 0.8, 8010);
      stanchion(-460, 60, 0.8, 8020);
      stanchion(460, 60, 0.8, 8030);
      grandma(-460, 340, 0.75, { f: 1, blink: blink(t) });
      clock(380, -380, 0.8, '5:00', 8700);
      if (t > w5) slam("5:00 AM", 540, 1620, 150, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(w5, 'stamp', { gain: 0.9 }); }

  // L2
  { const st = cut(2), w4 = at('four', 2);
    add('S03', st, '3 hours passed, she moved 4 metres', (lt, d, t) => {
      camLerp([0, -320, 1.0], [10, -322, 1.05], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.12 }, { yellow: 0.12 });
      rect(-500, 80, 1000, 20, { fill: { yellow: 1 }, line: 4, seed: 9100 });
      for (let i = 0; i <= 10; i++) rect(-500 + i * 100 - 2, 80, 4, 20, { fill: { line: 1 }, line: 0, knock: false, seed: 9101 + i });
      text('0m', -460, 140, 36, { col: 'line', normal: true });
      text('4m', -380, 140, 36, { col: 'line', normal: true });
      text('10m', 480, 140, 36, { col: 'line', normal: true });
      curve([[-460, 180], [-420, 220], [-380, 180]], 6, { seed: 9200 });
      grandma(-380, 30, 0.9, { f: 1, blink: blink(t), age: 1 });
      if (t > w4) slam("3 HRS → 4 METRES", 540, 1620, 110, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(w4, 'stamp'); }

  // L3
  { const st = cut(3), w1 = at('one', 3);
    add('S04', st, 'single guard, spotlight, ominous', (lt, d, t) => {
      camLerp([0, -340, 1.15], [0, -340, 1.2], eio(clamp(lt / d)));
      wall({ paper: 0.85 }, null);
      ctx.save(); ctx.globalAlpha = 0.18;
      shape([[0, -600], [-280, 200], [280, 200]], { fill: { yellow: 1 }, line: 0, knock: false, seed: 9300 });
      ctx.restore();
      detector(0, 100, 1.4, 8200);
      grandpa(0, -80, 1.1, { f: 1, mood: 'patient', blink: blink(t) });
      if (t > w1) slam("ONE GUARD.", 540, 300, 180, 'pink');
    });
    cue(st, 'slam', { gain: 0.8 }); cue(w1, 'thud', { gain: 1.0 }); }

  // L4
  { const st = cut(4), wa = at('every', 4);
    add('S05', st, 'guard checking laptops', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -322, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.1 }, { blue: 0.1 });
      laptop(-200, -100, 1.3, 8300);
      laptop(180, -80, 1.1, 8320);
      laptop(40, 200, 1.4, 8340);
      grandpa(-360, 260, 0.8, { f: 1, blink: blink(t) });
      ctx.save(); ctx.translate(-160, -140);
      ellipse(0, 0, 40, 40, { fill: { paper: 0.3 }, line: 6, seed: 9400 });
      rect(30, 20, 14, 60, { fill: { line: 0.85 }, line: 3, seed: 9401 });
      ctx.restore();
      if (t > wa) slam("EVERY. APP.", 540, 1620, 140, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wa, 'stamp'); }

  // L5
  { const st = cut(5), wt = at('took', 5);
    add('S06', st, 'split: plane takes off | she removes belt', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -322, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.1 }, { pink: 0.1 });
      curve([[0, -500], [0, 360]], 4, { seed: 9500 });
      const k = clamp((t - st) / d);
      const px = lerp(-200, 200, eio(k)), py = lerp(100, -200, eio(k));
      ctx.save(); ctx.translate(-260 + px, py); ctx.rotate(-0.4);
      plane(0, 0, 1.0, 8601);
      ctx.restore();
      ctx.save(); ctx.translate(260, 0);
      grandma(0, 200, 1.1, { f: 1, blink: blink(t) });
      const bw = lerp(20, 140, clamp((t - st) / d));
      curve([[-80, 80], [-80 + bw * 0.5, 40], [-80 + bw, 80]], 12, { seed: 9600 });
      ctx.restore();
      if (t > wt) slam("WHILE SHE TOOK HER BELT OFF", 540, 1700, 72, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.6 }); cue(wt, 'slam', { gain: 0.9 }); }

  // L6
  { const st = cut(6), ww = at('worst', 6);
    add('S07', st, 'DEBATE QUESTION', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.02], eio(clamp(lt / d)));
      wall({ yellow: 0.85, pink: 0.1 }, null);
      board(0, -160, 1.2, 8400);
      slam("WHICH AIRPORT", 540, 1200, 150, 'pink');
      if (t > ww) slam("IS WORST?", 540, 1450, 200, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.6 }); cue(ww, 'stamp', { gain: 1.0 }); }

  return { shots, cues: CUES };
}
