// MISPRINT Ep 5: "The 1997 phone call" (riso boil). Grandpa and Grandma, same house, one endless call.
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
/** an old rotary phone on a side table, cord wobbling */
function rotary(x, y, s = 1, seed = 7100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-130, -40, 260, 40, { fill: { paper: 1, blue: 0.1 }, line: 5, seed });
  rect(-110, 0, 30, 210, { fill: { paper: 1, blue: 0.1 }, line: 4, seed: seed + 1 }); rect(80, 0, 30, 210, { fill: { paper: 1, blue: 0.1 }, line: 4, seed: seed + 2 });
  shape([[-90, -40], [90, -40], [70, -140], [-70, -140]], { fill: { pink: 1 }, line: 5, seed: seed + 3 });
  ellipse(0, -110, 44, 44, { fill: { paper: 1 }, line: 4, seed: seed + 4 });
  for (let i = 0; i < 6; i++) ellipse(Math.cos(i) * 28, -110 + Math.sin(i) * 28, 7, 7, { fill: { line: 0.7 }, line: 0, seed: seed + 5 + i });
  curve([[-60, -150], [-90, -220], [-40, -260]], 6, { seed: seed + 11 });
  ctx.restore();
}
/** the cord: a curly line from (x1,y1) to (x2,y2) */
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
/** the split: Grandpa's room left, Grandma's room right, a wobbly divider */
function splitRooms(t, o = {}) {
  wall({ blue: 0.28, yellow: 0.15 }, { blue: 0.2 });
  // right half tint (Grandma's room, pink)
  ctx.save(); const p = new Path2D(); p.rect(20, -1700, 2600, 2600); ctx.clip(p);
  wall({ pink: 0.3, yellow: 0.2 }, { pink: 0.25 });
  ctx.restore();
  curve([[0, -1700], [10, -400], [0, 900]], 12, { seed: 7320 });
}
/** both of them on the phone, one per side; k = talk sides */
function pair(t, o = {}) {
  const gp = grandpa(-310, 120, 0.95, { f: 1, age: 1, mood: o.pm || 'happy', armR: [150, -55], blink: blink(t), talk: o.ptalk || 0, ...o.pst });
  miniPhone(-310 + gp[0] * 0.95, 120 + gp[1] * 0.95 - 55, 1.05, -0.15);
  cord(-310 + gp[0] * 0.95, 120 + gp[1] * 0.95, -620, 60, 7400);
  const gm = grandma(330, 120, 0.95, { f: -1, age: 1, mood: o.gm || 'happy', armR: [150, -55], bag: false, blink: blink(t, 1), talk: o.gtalk || 0, ...o.gst });
  miniPhone(330 - gm[0] * 0.95, 120 + gm[1] * 0.95 - 55, 1.05, 0.15);
  cord(330 - gm[0] * 0.95, 120 + gm[1] * 0.95, 640, 60, 7410);
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // ───── L0 hook: both on the phone, split rooms, SINCE 1997 slams in ─────
  { const st = cut(0), w97 = at('1997', 0);
    add('S01', st, 'hook: split rooms, Grandpa and Grandma each on an old phone; SINCE 1997 stamp', (lt, d, t) => {
      camLerp([0, -340, 1.12], [0, -345, 1.2], eio(clamp(lt / d)));
      splitRooms(t); pair(t, { ptalk: 0.6, gtalk: 0.6 });
      if (t > w97) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1997', 540, 1760, 110, eo(pop(t, w97, 0.18)), -0.08, 'blue'); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(w97, 'stamp'); }
  // ───── L1 "Neither will hang up first." ─────
  { const st = cut(1), wh = at('hang', 1);
    add('S02', st, 'closer: both gripping their phones, determined', (lt, d, t) => {
      camLerp([0, -400, 1.3], [0, -405, 1.38], eio(clamp(lt / d)));
      splitRooms(t); pair(t, { pm: 'sly', gm: 'sly' });
      if (t > wh) sfx('NEVER.', 540, 760, 100, pop(t, wh, 0.15), 'yellow', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wh, 'tock', { gain: 0.5 }); }
  // ───── L2 Grandpa: "Okay, bye." ─────
  { const st = cut(2), wb = at('bye', 2);
    add('S03', st, 'Grandpa side: OKAY, BYE bubble; he does not hang up', (lt, d, t) => {
      camLerp([-250, -400, 1.45], [-250, -405, 1.52], eio(clamp(lt / d)));
      splitRooms(t); pair(t, { ptalk: 0.8 });
      bubble('OKAY, BYE.', 620, 650, 76, pop(t, wb - 0.3, 0.2), 260, 980);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wb, 'pop', { gain: 0.7 }); }
  // ───── L3 Grandma: "Okay, bye." ─────
  { const st = cut(3), wb = at('bye', 3);
    add('S04', st, 'Grandma side: OKAY, BYE bubble; she does not hang up either', (lt, d, t) => {
      camLerp([250, -400, 1.45], [250, -405, 1.52], eio(clamp(lt / d)));
      splitRooms(t); pair(t, { gtalk: 0.8 });
      bubble('OKAY, BYE.', 460, 650, 76, pop(t, wb - 0.3, 0.2), 820, 980);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wb, 'pop', { gain: 0.7 }); }
  // ───── L4 "Nobody hangs up." frozen wide, tumbleweed ─────
  { const st = cut(4), wn = at('nobody', 4);
    add('S05', st, 'wide: both frozen mid-call; tumbleweed rolls through', (lt, d, t) => {
      camLerp([0, -330, 1.05], [0, -330, 1.1], eio(clamp(lt / d)));
      splitRooms(t); pair(t);
      S.tumbleweed(-700 + (t - st) * 500, 150, 60, (t - st) * 4);
      if (t > wn) sfx('...', 540, 700, 140, pop(t, wn, 0.2), 'pink', 0);
    });
    cue(st, 'whoosh', { gain: 0.3 }); }
  // ───── L5 nine worn-out telephones ─────
  { const st = cut(5), w9 = at('nine', 5);
    add('S06', st, 'a shelf of 9 dead telephones, each more melted; x9 stamp', (lt, d, t) => {
      camLerp([0, -480, 1.15], [0, -485, 1.22], eio(clamp(lt / d)));
      wall({ yellow: 0.3, pink: 0.12 }, { pink: 0.15 });
      for (let r = 0; r < 3; r++) { rect(-620, -1250 + r * 360, 1240, 24, { fill: { paper: 1 }, line: 5, seed: 7500 + r });
        for (let i = 0; i < 3; i++) { const k = r * 3 + i, x = -420 + i * 420, y = -1250 + r * 360; ctx.save(); ctx.translate(x, y); ctx.rotate((k % 3 - 1) * 0.1 * (k / 9)); ctx.scale(0.9, lerp(0.9, 0.55, k / 9)); rotary(0, 0, 1, 7510 + k * 7); ctx.restore();
          if (k < 8) { curve([[x - 60, y - 60], [x + 60, y - 120]], 6, { seed: 7600 + k }); curve([[x - 60, y - 120], [x + 60, y - 60]], 6, { seed: 7610 + k }); } } }
      if (t > w9) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('x9', 540, 1700, 160, eo(pop(t, w9, 0.18)), -0.1, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w9, 'stamp'); }
  // ───── L6 the thank-you card ─────
  { const st = cut(6), wt = at('thank', 6);
    add('S07', st, 'a giant thank-you card from the phone company, hearts', (lt, d, t) => {
      camLerp([0, -520, 1.3], [0, -530, 1.4], eio(clamp(lt / d)));
      wall({ paper: 0.8, blue: 0.1 });
      ctx.save(); ctx.translate(0, -480); ctx.rotate(-0.05);
      rect(-420, -520, 840, 1040, { fill: { paper: 1 }, line: 8, seed: 7700 });
      S.heart(0, -240, 2.2, { pink: 1 });
      text('THANK', 0, 80, 130, { col: 'blue' }); text('YOU', 0, 230, 130, { col: 'blue' });
      text('— the phone company', 0, 400, 44, { col: 'line', normal: true });
      ctx.restore();
      if (t > wt) for (let i = 0; i < 3; i++) S.heart(-300 + i * 300, -1200 - (t - wt) * 200 - i * 80, 0.9);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wt, 'sparkle', { gain: 0.6 }); }
  // ───── L7-L8 dinner together, still on the phone ─────
  const dinner = (lt, d, t, z0, z1) => {
    camLerp([0, -340, z0], [0, -345, z1], eio(clamp(lt / d)));
    bedroom();
    rect(-360, -300, 720, 44, { fill: { paper: 1, blue: 0.1 }, line: 6, seed: 7800 });
    rect(-320, -256, 640, 256, { fill: { pink: 0.7 }, line: 6, seed: 7801 });
    ellipse(-150, -320, 110, 24, { fill: { paper: 1 }, line: 5, seed: 7802 }); ellipse(150, -320, 110, 24, { fill: { paper: 1 }, line: 5, seed: 7803 });
    ellipse(-150, -334, 60, 18, { fill: { yellow: 1, pink: 0.3 }, line: 4, seed: 7804 }); ellipse(150, -334, 60, 18, { fill: { yellow: 1, pink: 0.3 }, line: 4, seed: 7805 });
    pair(t);
  };
  { const st = cut(7);
    add('S08', st, 'dinner: both at the table, still each on their phone', (lt, d, t) => dinner(lt, d, t, 1.1, 1.16));
    cue(st, 'whoosh', { gain: 0.4 }); }
  { const st = cut(8), wp = at('phone', 8);
    add('S09', st, 'push in: STILL ON THE PHONE stamp', (lt, d, t) => {
      dinner(lt, d, t, 1.16, 1.26);
      if (t > wp) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('STILL ON', 540, 1620, 110, eo(pop(t, wp, 0.18)), -0.08, 'blue'); }
    });
    cue(wp, 'stamp'); }
  // ───── L9 asleep, line open ─────
  { const st = cut(9), ws = at('sleep', 9);
    add('S10', st, 'night: both asleep sitting up, phones at their ears, Zzz', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -340, 1.16], eio(clamp(lt / d)));
      splitRooms(t);
      // night tint
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(60,70,140,0.35)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      pair(t, { pst: { blink: 1 }, gst: { blink: 1 } });
      const k = Math.floor(q(t) * 2) % 3;
      sfx('Z'.repeat(1 + k), 300, 520, 90, 1, 'paper', -0.15); sfx('Z'.repeat(1 + ((k + 1) % 3)), 820, 520, 90, 1, 'paper', 0.1);
    });
    cue(st, 'whoosh', { gain: 0.3 }); }
  // ───── L10 the line goes dead ─────
  { const st = cut(10), wd = at('dead', 10);
    add('S11', st, 'Grandpa shakes the silent phone; DEAD stamp, shock', (lt, d, t) => {
      camLerp([-250, -400, 1.4], [-250, -405, 1.5], eio(clamp(lt / d)));
      splitRooms(t);
      const sh = t > wd ? Math.sin(t * 60) * 7 : 0;
      const gp = grandpa(-310 + sh, 120, 0.95, { f: 1, age: 1, mood: t > wd ? 'shock' : 'neutral', armR: [150, -55] });
      miniPhone(-310 + sh + gp[0] * 0.95, 120 + gp[1] * 0.95 - 55, 1.05, -0.15 + sh * 0.01);
      cord(-310 + gp[0] * 0.95, 120 + gp[1] * 0.95, -620, 60, 7400);
      if (t > wd) { sfx('DEAD', 620, 700, 120, pop(t, wd, 0.15), 'pink', 0.08); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wd, 'thud', { gain: 0.7 }); }
  // ───── L11 he walks to her room ─────
  { const st = cut(11);
    add('S12', st, 'Grandpa walks down the hallway, phone still in hand, cord trailing', (lt, d, t) => {
      camLerp([0, -340, 1.15], [120, -340, 1.2], eio(clamp(lt / d)));
      wall({ blue: 0.2, yellow: 0.2 }, { blue: 0.15 });
      S.door(520, 360, 760, 0.15, { pink: 1 }, 7900);
      const x = -500 + (t - st) * 420;
      const gp = grandpa(x, 120, 0.95, { f: 1, age: 1, mood: 'neutral', legs: 'walk', ph: t * 7, armR: [150, -55] });
      miniPhone(x + gp[0] * 0.95, 120 + gp[1] * 0.95 - 55, 1.05, -0.15);
      cord(x + gp[0] * 0.95, 120 + gp[1] * 0.95, -900, 60, 7910);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.3, 'tock', { gain: 0.3 }); cue(st + 0.7, 'tock', { gain: 0.3 }); }
  // ───── L12 "As I was saying." same room at last ─────
  { const st = cut(12), ws = at('saying', 12);
    add('S13', st, 'button: he stands in her doorway, both smiling; AS I WAS SAYING bubble; hearts', (lt, d, t) => {
      camLerp([0, -360, 1.2], [0, -365, 1.32], eio(clamp(lt / d)));
      bedroom();
      const gp = grandpa(-240, 120, 0.95, { f: 1, age: 1, mood: 'happy', armR: [150, -55], talk: t > ws - 0.3 ? 0.6 : 0 });
      miniPhone(-240 + gp[0] * 0.95, 120 + gp[1] * 0.95 - 55, 1.05, -0.15);
      grandma(280, 120, 0.95, { f: -1, age: 1, mood: 'happy', armR: [150, -55], bag: false, blink: blink(t) });
      bubble('AS I WAS SAYING.', 540, 620, 62, pop(t, ws - 0.35, 0.2), 320, 950);
      if (t > ws) for (let i = 0; i < 3; i++) S.heart(-200 + i * 220, -760 - (t - ws) * 160 - i * 60, 0.9);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(ws, 'heartbeat', { gain: 0.5 }); cue(ws + 0.3, 'sparkle', { gain: 0.5 }); }

  return { shots, cues: CUES };
}
