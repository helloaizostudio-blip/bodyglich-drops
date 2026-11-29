// MISPRINT Ep2: THE LAST SLICE (riso boil). Same cast, same engine as Ep1.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Wd, T, lineWords } from './core/timing.js';
import { INK, text, shape, ellipse, rect, curve, inks, hash } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma, kid } from './core/chars.js';
import { diningRoom, table, slice, crumbs, tinyChair, beach, parasol, deckchair, sunnies, dog } from './core/ep2.js';

const q = (t) => Math.floor(t * 12) / 12;
const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
const nth = (word, line, n) => { const ws = lineWords(line).filter((w) => w.w.toLowerCase().replace(/[^a-z0-9]/g, '') === word); return ws[Math.min(n, ws.length - 1)].s; };
function sfx(str, x, y, size, k, col = 'yellow', rot = -0.1) {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const sc = lerp(0.4, 1, eob(clamp(k)));
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.pink; ctx.fillText(str, 12, 12);
  ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK.line; ctx.strokeText(str, 0, 0); ctx.fillStyle = INK[col] || col; ctx.fillText(str, 0, 0);
  ctx.restore();
}
function bubble(x, y, w, h, tailX, tailY, draw) {
  shape([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], { fill: { paper: 1 }, line: 6, seed: 2000 });
  [[0.35, 26], [0.6, 16], [0.82, 10]].forEach(([k, r], i) => ellipse(lerp(x, tailX, k), lerp(y + h / 2, tailY, k), r, r * 0.8, { fill: { paper: 1 }, line: 5, seed: 2001 + i }));
  ctx.save(); const p = new Path2D(); p.rect(x - w / 2 + 8, y - h / 2 + 8, w - 16, h - 16); ctx.clip(p); draw(); ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  const TOP = -210, GPX = -330, GMX = 330, SC = 0.9;

  // the family at the table, staring at the slice. o: what's on the table, moods, arm poses
  const room = (t, o = {}) => {
    diningRoom({ night: o.night, door: o.door, clock: o.clock ?? q(t) * 0.4 });
    if (o.gp !== false) grandpa(GPX, 0, SC, { f: 1, age: 1, mood: o.gm || 'neutral', look: o.gl || [1, 0.3], armR: o.gpArm || [14, 10], blink: blink(t), sweat: o.gs });
    if (o.gma !== false) grandma(GMX, 0, SC, { f: -1, age: 1, mood: o.mm || 'neutral', look: o.ml || [1, 0.3], armR: o.gmArm || [14, 10], blink: blink(t, 1.2), sweat: o.ms, bag: false });
    table(0, 1100, TOP);
    if (o.thing) o.thing();
  };
  const theSlice = (o = {}) => () => slice(0, TOP - 30, 0.85, { dome: true, cobweb: true, ...o });

  // ───── L0 hook: the slice, under a dome, cobwebs, two grandparents staring at it ─────
  { const st = cut(0), ws = at('slice', 0), w3 = at('2003', 0);
    add('S01', st, 'hook: dining room, the ancient slice under a dome, both grandparents staring', (lt, d, t) => {
      camLerp([0, -330, 1.45], [0, -330, 1.58], eio(clamp(lt / d))); room(t, { thing: theSlice() });
    });
    add('S02', ws, 'close: the slice itself, a fly circling the dome', (lt, d, t) => {
      camLerp([0, -330, 2.6], [0, -330, 2.85], eio(clamp(lt / d))); room(t, { thing: theSlice() });
      const fa = q(t) * 5; const fx = Math.cos(fa) * 150, fy = TOP - 200 + Math.sin(fa * 1.3) * 60;
      ellipse(fx, fy, 9, 7, { fill: { line: 1 }, line: 0, seed: 2010 }); ellipse(fx - 6, fy - 9, 9, 5, { fill: { paper: 1 }, line: 3, seed: 2011 }); ellipse(fx + 6, fy - 9, 9, 5, { fill: { paper: 1 }, line: 3, seed: 2012 });
    });
    add('S03', w3, 'SINCE 2003 stamp', (lt, d, t) => {
      camLerp([0, -330, 1.5], [0, -330, 1.56], eio(clamp(lt / d))); room(t, { thing: theSlice() });
      ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 2003', 540, 1120, 96, eo(clamp(lt / 0.18)), -0.1, 'blue');
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(ws, 'whoosh', { gain: 0.4 }); cue(ws + 0.2, 'zip', { gain: 0.3 }); cue(w3, 'stamp'); }

  // ───── L1 "Nobody will take the last slice." hands reach, retreat ─────
  { const st = cut(1);
    add('S04', st, 'two hands creep toward the dome and snap back, in turn', (lt, d, t) => {
      camLerp([0, -380, 1.5], [0, -380, 1.6], eio(clamp(lt / d)));
      const a = Math.max(0, Math.sin(lt * 4.4)), b = Math.max(0, Math.sin(lt * 4.4 + Math.PI));
      room(t, { thing: theSlice(), gpArm: [lerp(20, 82, a), 10], gmArm: [lerp(20, 82, b), 10], gm: a > 0.6 ? 'worried' : 'neutral', mm: b > 0.6 ? 'worried' : 'neutral' });
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.3, 'slide', { dur: 0.3, gain: 0.3 }); cue(st + 1.0, 'slide', { dur: 0.3, gain: 0.3 }); }

  // ───── L2 / L3: each imagines the other eating it ─────
  const dream = (who) => () => { if (who === 'gma') grandma(0, 120, 0.42, { f: 1, age: 1, mood: 'happy', armR: [120, 40], bag: false }); else grandpa(0, 120, 0.42, { f: 1, age: 1, mood: 'happy', armR: [120, 40] }); slice(40, -230, 0.35, {}); heartsIn(); };
  const heartsIn = () => { S.heart(-120, -200, 0.6); S.heart(130, -150, 0.5); };
  { const st = cut(2), w = at('grandma', 2);
    add('S05', st, 'Grandpa, eyes sliding sideways; a thought bubble: Grandma blissfully eating it', (lt, d, t) => {
      camLerp([GPX + 170, -360, 1.9], [GPX + 170, -365, 2.0], eio(clamp(lt / d)));
      room(t, { thing: theSlice(), gl: [1, 0], gs: 1 });
      if (t > w - 0.2) { const k = eob(clamp((t - w + 0.2) / 0.25)); ctx.save(); ctx.translate(GPX + 120, -420); ctx.scale(k, k); ctx.translate(-(GPX + 120), 420); bubble(GPX + 320, -300, 260, 240, GPX + 120, -400, () => { ctx.save(); ctx.translate(GPX + 320, -300); dream('gma')(); ctx.restore(); }); ctx.restore(); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w, 'pop'); }
  { const st = cut(3), w = at('grandpa', 3);
    add('S06', st, 'Grandma, same face; her bubble: Grandpa blissfully eating it', (lt, d, t) => {
      camLerp([GMX - 170, -380, 1.9], [GMX - 170, -385, 2.0], eio(clamp(lt / d)));
      room(t, { thing: theSlice(), ml: [1, 0], ms: 1 });
      if (t > w - 0.2) { const k = eob(clamp((t - w + 0.2) / 0.25)); ctx.save(); ctx.translate(GMX - 120, -440); ctx.scale(k, k); ctx.translate(-(GMX - 120), 440); bubble(GMX - 320, -310, 260, 240, GMX - 110, -420, () => { ctx.save(); ctx.translate(GMX - 320, -310); dream('gpa')(); ctx.restore(); }); ctx.restore(); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w, 'pop'); }

  // ───── L4 "So they cut it in half. And in half again." ─────
  { const st = cut(4), wh = at('half', 4), wa = at('again', 4);
    add('S07', st, 'close on the slice: CHOP into 2, then CHOP into 4', (lt, d, t) => {
      camLerp([0, -320, 2.7], [0, -320, 2.9], eio(clamp(lt / d)));
      const n = t > wa + 0.1 ? 4 : t > wh + 0.1 ? 2 : 1;
      room(t, { thing: () => slice(0, TOP - 30, 0.85, { pieces: n, spread: 1 }) });
      const chop = (w0) => { const k = clamp((t - w0 + 0.12) / 0.22); if (k > 0 && k < 1) { const y = lerp(TOP - 420, TOP - 40, eo(k)); shape([[-12, y - 160], [12, y - 160], [14, y], [0, y + 30], [-14, y]], { fill: { paper: 1, blue: 0.2 }, line: 5, seed: 2050 }); rect(-16, y - 240, 32, 90, { fill: { pink: 1, blue: 0.5 }, line: 5, seed: 2051 }); } };
      chop(wh); chop(wa);
      sfx('CHOP!', 280, 1150, 120, clamp((t - wh) / 0.12) * (t < wa ? 1 : 0), 'yellow', -0.12);
      sfx('CHOP!', 800, 1100, 120, clamp((t - wa) / 0.12), 'yellow', 0.1);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wh, 'thud'); cue(wa, 'thud'); }

  // ───── L5 "It is now 41 crumbs." ─────
  { const st = cut(5), w41 = at('41', 5);
    add('S08', st, 'the plate: 41 crumbs in a neat grid, a magnifying glass, 41 CRUMBS stamp', (lt, d, t) => {
      camLerp([0, -300, 3.0], [0, -300, 3.15], eio(clamp(lt / d)));
      room(t, { thing: () => crumbs(0, TOP - 30, 0.85, 41) });
      const mx = lerp(-80, 60, eio(clamp(lt / d)));
      ctx.save(); ctx.globalAlpha = 0.85; ellipse(mx, TOP - 80, 50, 50, { fill: { paper: 0.4, blue: 0.2 }, line: 7, seed: 2060 }); ctx.restore();
      curve([[mx + 36, TOP - 44], [mx + 90, TOP + 10]], 12, { seed: 2061 });
      ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('41 CRUMBS', 540, 1280, 100, eo(clamp((t - w41) / 0.18)), -0.08, 'blue');
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w41, 'stamp'); }

  // ───── L6 "It has its own chair." ─────
  { const st = cut(6);
    add('S09', st, 'the crumbs have their own little chair at the table, with a napkin', (lt, d, t) => {
      camLerp([0, -300, 1.55], [0, -300, 1.65], eio(clamp(lt / d)));
      diningRoom({ clock: q(t) * 0.4 });
      grandpa(-330, 0, SC, { f: 1, age: 1, mood: 'proud', armR: [70, 30], blink: blink(t) });
      grandma(330, 0, SC, { f: -1, age: 1, mood: 'proud', armR: [70, 30], bag: false, blink: blink(t, 1) });
      tinyChair(0, 0, 1.05); crumbs(0, -230, 0.75, 41);
      shape([[-40, -250], [40, -250], [20, -170], [-20, -170]], { fill: { paper: 1, pink: 0.4 }, line: 4, seed: 2070 });
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.2, 'sparkle', { gain: 0.5 }); }

  // ───── L7 "Grandpa says goodnight to it." ─────
  { const st = cut(7), wg = at('goodnight', 7);
    add('S10', st, 'night: Grandpa tucks a tiny blanket over the crumbs on their chair; Zzz', (lt, d, t) => {
      camLerp([-120, -380, 1.6], [-120, -380, 1.72], eio(clamp(lt / d)));
      diningRoom({ night: 1, clock: 3.4 });
      tinyChair(0, 0, 1.05); crumbs(0, -230, 0.75, 41);
      shape([[-80, -250], [80, -250], [92, -200], [-92, -200]], { fill: { blue: 0.7, pink: 0.4 }, line: 5, seed: 2080 });
      grandpa(-260, 0, SC, { f: 1, age: 1, mood: 'happy', armR: [lerp(40, 70, Math.sin(q(t) * 3) * 0.5 + 0.5), 20], lean: 16, hat: false, talk: t > wg ? 0.5 : 0 });
      text('z', 90, -380 - (q(t) * 70) % 120, 60, { col: 'yellow' }); text('Z', 140, -470 - (q(t) * 70 + 50) % 120, 80, { col: 'yellow' });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(st + 0.2, 'chirp', { dur: 1.0, gain: 0.25 }); }

  // ───── L8 "It came on holiday with us." ─────
  { const st = cut(8), wh = at('holiday', 8);
    add('S11', st, 'beach: the crumbs in a tiny deckchair with tiny sunglasses under the parasol; postcard frame', (lt, d, t) => {
      camLerp([80, -300, 1.35], [120, -300, 1.45], eio(clamp(lt / d)));
      beach(q(t)); parasol(80, 120, 1);
      grandpa(-300, 140, SC, { f: 1, age: 1, mood: 'happy', armR: [20, 10] });
      grandma(-60, 140, SC, { f: 1, age: 1, mood: 'happy', armR: [20, 10], bag: false });
      deckchair(300, 140, 1.5); crumbs(300, -80, 0.7, 41, { plate: false }); sunnies(306, -150, 1.6);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = INK.paper; ctx.lineWidth = 40; ctx.strokeRect(20, 20, 1040, 1880); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = INK.line; ctx.lineWidth = 6; ctx.strokeRect(40, 40, 1000, 1840); ctx.restore();
      if (t > wh) S.stamp('WISH YOU WERE HERE', 540, 1300, 62, eo(clamp((t - wh) / 0.2)), -0.06, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(st + 0.05, 'bubbles', { dur: 1.6, gain: 0.25 }); }

  // ───── L9 "Then, on Sunday... a dog walked in." ─────
  { const st = cut(9), wd = at('dog', 9), wsun = at('sunday', 9);
    const DX = 980;
    add('S12', st, 'SUNDAY card; the door creaks open; a dog trots in; dramatic zoom', (lt, d, t) => {
      const open = eo(clamp((t - wd + 0.5) / 0.4)), walk = clamp((t - wd) / 1.0);
      const z = t > wd ? lerp(1.0, 1.6, eio(clamp((t - wd) / 0.4))) : 1.0;
      S.camera(t > wd ? lerp(300, 820, eio(clamp((t - wd) / 0.4))) : 300, -420, z);
      room(t, { door: open, thing: () => crumbs(0, TOP - 30, 0.85, 41), gm: t > wd + 0.2 ? 'shock' : 'neutral', mm: t > wd + 0.2 ? 'shock' : 'neutral', gl: [1, 0], ml: [-1, 0] });
      if (open > 0.4) dog(DX + 260 - walk * 260, 0, 1.05, { f: -1, legs: walk < 1 ? 'walk' : 'stand', ph: q(t) * 12, mood: 'neutral', tongue: true, wag: q(t) * 6 });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (t < wd) S.stamp('SUNDAY', 540, 1260, 100, eo(clamp((t - wsun) / 0.2)), -0.06, 'yellow');
    });
    cue(st, 'heartbeat', { gain: 0.5 }); cue(wd - 0.45, 'slide', { dur: 0.5, gain: 0.4 }); cue(wd + 0.1, 'boing', { gain: 0.4 }); }

  // ───── L10 "The dog ate every single crumb." ─────
  { const st = cut(10);
    add('S13', st, 'the dog at the table: CHOMP CHOMP CHOMP, a counter 41 → 1, grandparents in horror', (lt, d, t) => {
      camLerp([140, -380, 1.35], [140, -380, 1.45], eio(clamp(lt / d)));
      const left = Math.max(1, 41 - Math.floor(eio(clamp(lt / (d * 0.95))) * 40));
      room(t, { thing: () => crumbs(0, TOP - 30, 0.85, left), gm: 'shock', mm: 'shock', gl: [1, -0.2], ml: [1, -0.2], gs: 1, ms: 1 });
      const ch = Math.abs(Math.sin(q(t) * 14));
      dog(260, TOP + 150, 1.0, { f: -1, legs: 'stand', chomp: ch, mood: 'happy', wag: q(t) * 9 });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      rect(720, 1560, 300, 180, { fill: { line: 0.95 }, line: 6, seed: 2090 }); text(String(left), 870, 1650, 110, { col: 'yellow', shadow: 'pink' });
      if (ch > 0.7) sfx('CHOMP', 300, 1180, 110, 1, 'yellow', -0.14);
    });
    cue(st, 'whoosh', { gain: 0.4 }); for (let k = 0; k < 6; k++) cue(st + 0.15 + k * 0.3, 'gulp', { gain: 0.45 }); }

  // ───── L11 "Except one." ─────
  { const st = cut(11);
    add('S14', st, 'extreme close: one crumb left on the plate; the dog looks at it, then at us', (lt, d, t) => {
      camLerp([60, -250, 2.5], [60, -250, 2.7], eio(clamp(lt / d)));
      room(t, { thing: () => crumbs(0, TOP - 30, 0.85, 1), gm: 'shock', mm: 'shock' });
      dog(260, TOP + 150, 1.0, { f: -1, legs: 'stand', mood: lt > d * 0.5 ? 'sly' : 'neutral', look: [lt > d * 0.5 ? -0.2 : 1, 0.6], headTilt: lt > d * 0.5 ? -8 : 0 });
      const rk = eob(clamp((lt - 0.1) / 0.25)); if (rk > 0) { ellipse(-75, TOP - 40, 40 * rk, 34 * rk, { fill: {}, knock: false, line: 7, lineCol: INK.pink, seed: 2100 }); text('1', -75, TOP - 120, 80 * rk, { col: 'pink' }); }
    });
    cue(st, 'tock'); }

  // ───── L12 "Out of respect." ─────
  { const st = cut(12), wr = at('respect', 12);
    add('S15', st, 'the dog sits, bows to the last crumb; Grandpa and Grandma, moved to tears; a heart', (lt, d, t) => {
      camLerp([0, -280, 1.25], [0, -280, 1.32], eio(clamp(lt / d)));
      room(t, { thing: () => crumbs(0, TOP - 30, 0.85, 1), gm: 'happy', mm: 'happy', gpArm: [60, 40], gmArm: [60, 40] });
      dog(160, 260, 0.9, { f: -1, legs: 'sit', mood: 'proud', bow: t > wr ? -16 : 0 });
      if (t > wr) S.heart(0, -560 - (t - wr) * 140, 1.3);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wr, 'sparkle', { gain: 0.6 }); }

  return { shots, cues: CUES };
}
