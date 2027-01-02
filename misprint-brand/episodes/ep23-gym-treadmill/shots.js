// MISPRINT Ep 23: "Joined the gym January 1 - still warming up"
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
/** treadmill */
function treadmill(x, y, s = 1, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-180, -40, 360, 60, { fill: { line: 0.7 }, line: 5, seed });
  rect(-180, -40, 360, 10, { fill: { yellow: 1 }, line: 3, seed: seed + 1 });
  for (let i = -160; i < 180; i += 30) curve([[i, -30], [i, 10]], 1.5, { seed: seed + 2 + i });
  rect(170, -280, 20, 240, { fill: { line: 0.85 }, line: 4, seed: seed + 3 });
  rect(-190, -280, 20, 240, { fill: { line: 0.85 }, line: 4, seed: seed + 4 });
  rect(-200, -320, 400, 60, { fill: { pink: 0.85 }, line: 5, seed: seed + 5 });
  text("0.1 MPH", 0, -286, 26, { col: 'paper' });
  ctx.restore();
}
/** bearded man (custom, long beard) */
function beardMan(x, y, s = 1, seed = 8300, beardLen = 200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // legs
  rect(-34, -150, 26, 130, { fill: { blue: 0.6 }, line: 4, seed });
  rect(8, -150, 26, 130, { fill: { blue: 0.6 }, line: 4, seed: seed + 1 });
  // body
  rect(-60, -300, 120, 160, { fill: { yellow: 0.5 }, line: 4, seed: seed + 2 });
  // head
  ellipse(0, -340, 42, 50, { fill: { pink: 0.4, yellow: 0.5 }, line: 4, seed: seed + 3 });
  // hair
  shape([[-40, -370], [0, -400], [40, -370], [36, -340], [-36, -340]], { fill: { line: 0.85 }, line: 3, seed: seed + 4 });
  // beard
  shape([[-40, -310], [-30, -310 + beardLen], [30, -310 + beardLen], [40, -310]], { fill: { line: 0.75 }, line: 3, seed: seed + 5 });
  // eyes
  ellipse(-14, -340, 4, 4, { fill: { line: 1 }, line: 0, knock: false, seed: seed + 6 });
  ellipse(14, -340, 4, 4, { fill: { line: 1 }, line: 0, knock: false, seed: seed + 7 });
  ctx.restore();
}
/** calendar (big) */
function calendar(x, y, s, month, seed = 8500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-180, -220, 360, 440, { fill: { paper: 1 }, line: 6, seed });
  rect(-180, -220, 360, 80, { fill: { pink: 0.85 }, line: 4, seed: seed + 1 });
  text(month, 0, -180, 56, { col: 'paper', normal: true });
  // date grid
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    rect(-160 + c * 68, -120 + r * 70, 54, 54, { fill: {}, line: 2, seed: seed + 10 + r * 5 + c });
  }
  ctx.restore();
}
/** fireworks */
function firework(x, y, s, col, seed = 9000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    curve([[0, 0], [Math.cos(a) * 80, Math.sin(a) * 80]], 4, { seed: seed + i });
    ellipse(Math.cos(a) * 90, Math.sin(a) * 90, 8, 8, { fill: { [col]: 1 }, line: 2, seed: seed + 20 + i });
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

  // L0: "Mark joined the gym on January the first"
  { const st = cut(0), wj = at('January', 0);
    add('S01', st, 'HOOK: man on treadmill, Jan 1 calendar', (lt, d, t) => {
      camLerp([0, -340, 1.0], [10, -342, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.1 }, { yellow: 0.1 });
      calendar(-340, -100, 0.8, 'JAN', 8500);
      treadmill(200, 200, 1.1, 8200);
      beardMan(200, 180, 0.85, 8300, 40);
      if (t > wj) slam("JAN 1st.", 540, 1620, 180, 'pink');
    });
    cue(0.02, 'whoosh', { gain: 0.6 }); cue(wj, 'stamp', { gain: 1.0 }); }

  // L1: "He's been on the treadmill since"
  { const st = cut(1), wt = at('treadmill', 1);
    add('S02', st, 'treadmill screen counter ticking', (lt, d, t) => {
      camLerp([0, -320, 1.1], [0, -322, 1.15], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.1 }, { blue: 0.1 });
      treadmill(0, 200, 1.6, 8200);
      beardMan(0, 180, 1.2, 8300, 140);
      // counter on display
      rect(-220, -260, 440, 160, { fill: { line: 0.88 }, line: 5, seed: 9100 });
      text('334 DAYS', 0, -200, 56, { col: 'yellow', normal: true });
      text('0.4 MILES', 0, -140, 40, { col: 'pink' });
      if (t > wt) slam("STILL ON IT.", 540, 1620, 140, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wt, 'stamp'); }

  // L2: "He tells himself this is the warm up"
  { const st = cut(2), ww = at('warm', 2);
    add('S03', st, 'speech bubble: warm up', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.05], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.1 }, { pink: 0.1 });
      beardMan(-200, 200, 1.0, 8300, 180);
      treadmill(-200, 200, 1.0, 8200);
      // thought bubble
      ellipse(180, -200, 200, 110, { fill: { paper: 1 }, line: 6, seed: 9200 });
      ellipse(50, -80, 30, 30, { fill: { paper: 1 }, line: 4, seed: 9201 });
      ellipse(80, -140, 20, 20, { fill: { paper: 1 }, line: 3, seed: 9202 });
      text('WARM UP', 180, -195, 48, { col: 'line', normal: true });
      if (t > ww) slam('"WARM UP"', 540, 1620, 150, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(ww, 'stamp'); }

  // L3: "One visit."
  { const st = cut(3), w1 = at('One', 3);
    add('S04', st, 'membership card: visits 1', (lt, d, t) => {
      camLerp([0, -400, 1.3], [0, -400, 1.4], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.08 }, { yellow: 0.08 });
      rect(-260, -160, 520, 320, { fill: { pink: 0.85 }, line: 7, seed: 9300 });
      text('GYM MEMBERSHIP', 0, -100, 36, { col: 'paper' });
      text('MARK', 0, -20, 44, { col: 'paper', normal: true });
      text('VISITS: 1', 0, 80, 72, { col: 'yellow', normal: true });
      if (t > w1) slam("ONE VISIT.", 540, 1620, 180, 'yellow');
    });
    cue(st, 'thud', { gain: 0.8 }); cue(w1, 'stamp', { gain: 1.0 }); }

  // L4: "Still counting"
  { const st = cut(4), ws = at('Still', 4);
    add('S05', st, 'counter stuck on 1 with dots', (lt, d, t) => {
      camLerp([0, -400, 1.3], [0, -400, 1.35], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.08 }, { blue: 0.08 });
      rect(-160, -100, 320, 200, { fill: { line: 0.88 }, line: 6, seed: 9400 });
      text('VISITS', 0, -40, 40, { col: 'paper' });
      text('1', 0, 40, 160, { col: 'yellow', normal: true });
      // blinking cursor
      if (blink(t)) rect(80, -10, 20, 80, { fill: { pink: 1 }, line: 0, knock: false, seed: 9410 });
      if (t > ws) slam("STILL COUNTING.", 540, 1620, 110, 'pink');
    });
    cue(st, 'tock', { gain: 0.6 }); cue(ws, 'stamp'); }

  // L5: "It is now New Year's Eve"
  { const st = cut(5), wn = at('New', 5);
    add('S06', st, 'calendar flips to Dec 31, fireworks', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -322, 1.05], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.12 });
      calendar(0, -80, 1.2, 'DEC', 8500);
      // date 31 circled
      ctx.save(); ctx.translate(180, 200); ellipse(0, 0, 50, 50, { fill: { pink: 0.85 }, line: 5, seed: 9500 }); text('31', 0, 12, 48, { col: 'paper', normal: true }); ctx.restore();
      // fireworks
      firework(-280, -300, 0.6, 'yellow', 9600);
      firework(260, -320, 0.8, 'pink', 9650);
      if (t > wn) slam("NYE.", 540, 1620, 200, 'yellow');
    });
    cue(st, 'slam', { gain: 0.8 }); cue(wn, 'stamp'); }

  // L6: "He is still warming up"
  { const st = cut(6), ws = at('still', 6);
    add('S07', st, 'bearded Mark still on treadmill', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.04], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.08 }, { blue: 0.08 });
      treadmill(0, 200, 1.5, 8200);
      beardMan(0, 180, 1.4, 8300, 260);
      // confused onlookers
      grandma(-380, 260, 0.7, { f: 1, blink: blink(t) });
      grandpa(400, 260, 0.7, { f: -1, blink: blink(t + 0.4) });
      if (t > ws) slam("STILL WARMING UP.", 540, 1620, 110, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(ws, 'stamp'); }

  // L7: "What resolution did you give up fastest?"
  { const st = cut(7), wf = at('fastest', 7);
    add('S08', st, 'DEBATE SLAM', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.02], eio(clamp(lt / d)));
      wall({ yellow: 0.85, pink: 0.1 }, null);
      treadmill(0, -100, 0.7, 8200);
      beardMan(0, -120, 0.6, 8300, 120);
      slam("WHAT RESOLUTION", 540, 1180, 120, 'pink');
      slam("DID YOU GIVE UP", 540, 1340, 120, 'line');
      if (t > wf) slam("FASTEST?", 540, 1560, 180, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.6 }); cue(wf, 'stamp', { gain: 1.0 }); }

  return { shots, cues: CUES };
}
