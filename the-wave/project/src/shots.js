// MISPRINT Ep3: THE WAVE (riso boil). Same street as Ep1. Grandpa on the far pavement, the stranger (pink cap) on the near one.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Wd, T, lineWords } from './core/timing.js';
import { INK, text, shape, ellipse, rect, curve, inks, hash } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma, kid, ghost } from './core/chars.js';

const q = (t) => Math.floor(t * 12) / 12;
const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
const wave = (t, sp = 9, a = 18) => [160 + Math.sin(q(t) * sp) * a, 10];
function flashback(k = 1, year = '1979') {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k;
  inks(new Path2D(`M0 0H${W}V${H}H0Z`), { yellow: 0.3 });
  ctx.globalCompositeOperation = 'multiply'; const g = ctx.createRadialGradient(540, 960, 500, 540, 960, 1300); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(120,80,40,0.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; S.stamp(year, 870, 1760, 64, 1, -0.08, 'blue'); ctx.restore();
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

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  const GX = 0, SX = 560, SY = 700;                 // Grandpa (far pavement), the stranger (near pavement)
  const STR = { hat: 'cap' }, WIFE = { hat: 'bun', fill: { pink: 0.55 } };
  const scene = (t, o = {}) => {
    S.sky(); S.street(-1600, 2200, { t });
    if (o.behind) ghost(GX + 170, -6, 0.72, { f: -1, armR: wave(t, 7, 14) });
    if (o.gp !== false) grandpa(GX, 0, 0.75, { f: 1, age: o.age ?? 1, mood: o.gm || 'happy', armR: o.gArm || wave(t), blink: blink(t), sweat: o.gs });
    if (o.gma) grandma(GX - 230, 0, 0.75, { f: 1, age: 1, mood: 'proud', armR: wave(t, 8, 16), bag: false });
    if (o.wife) ghost(SX + 260, SY, 0.95, { f: -1, armR: wave(t, 8, 16), ...WIFE });
    if (o.st !== false) ghost(SX, SY, 0.95, { f: -1, armR: o.sArm || wave(t, 8, 16), lean: o.sLean || 0, ...STR });
  };

  // ───── L0 hook: today — Grandpa and the stranger, both still waving across the street. "1979" ─────
  { const st = cut(0), w79 = at('1979', 0), wso = at('someone', 0);
    add('S01', st, 'hook: present day, an old man and a stranger wave at each other across the road, frozen mid-wave', (lt, d, t) => {
      camLerp([280, 60, 0.92], [280, 70, 0.98], eio(clamp(lt / d))); scene(t, { gm: 'tired' });
      if (t > w79) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1979', 540, 1150, 90, eo(clamp((t - w79) / 0.18)), -0.08, 'pink'); }
    });
    add('S02', wso, '1979: young Grandpa on the far pavement; across the road, a man in a pink cap waves', (lt, d, t) => {
      camLerp([280, 60, 0.92], [290, 60, 0.98], eio(clamp(lt / d)));
      scene(t, { age: 0, gArm: [12, 10], gm: 'neutral' }); flashback(1);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w79, 'stamp'); cue(wso, 'whoosh', { gain: 0.4 }); }

  // ───── L1 "He waved back." ─────
  { const st = cut(1);
    add('S03', st, 'close: young Grandpa waves back, delighted', (lt, d, t) => {
      camLerp([GX + 30, -330, 2.0], [GX + 30, -335, 2.15], eio(clamp(lt / d)));
      scene(t, { age: 0, gArm: wave(t, 10, 22), gm: 'happy' }); flashback(1);
    });
    cue(st, 'pop', { gain: 0.6 }); }

  // ───── L2 "They were waving at the man behind him." ─────
  { const st = cut(2), wb = at('behind', 2);
    add('S04', st, 'pull back: a man behind Grandpa was the one being waved at; Grandpa freezes', (lt, d, t) => {
      camLerp([GX + 80, -320, 1.6], [GX + 100, -300, 1.3], eio(clamp(lt / d)));
      scene(t, { age: 0, behind: true, gArm: wave(t, 3, 4), gm: t > wb ? 'shock' : 'happy' }); flashback(1);
      if (t > wb) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.burst(860, 760, 70, eob(clamp((t - wb) / 0.2)), { yellow: 1 }); text('!', 860, 764, 90, { col: 'line' }); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wb, 'boing', { gain: 0.6 }); }

  // ───── L3 "Most people would pretend to fix their hair." ─────
  { const st = cut(3), wh = at('hair', 3);
    add('S05', st, '"most people": a blue figure turns the wave into a casual hair-fix', (lt, d, t) => {
      camLerp([GX + 40, -300, 1.5], [GX + 40, -300, 1.6], eio(clamp(lt / d)));
      S.sky(); S.street(-1600, 2200, { t });
      const k = eo(clamp((t - wh + 0.5) / 0.4));
      ghost(GX, 0, 0.75, { f: 1, armR: [lerp(160, 175, k), lerp(10, 120, k)] });
      flashback(1);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wh, 'slide', { dur: 0.3, gain: 0.4 }); }

  // ───── L4 "Not Grandpa." ─────
  { const st = cut(4);
    add('S06', st, 'close: young Grandpa, jaw set, waves even harder', (lt, d, t) => {
      camLerp([GX + 30, -330, 2.2], [GX + 30, -335, 2.4], eio(clamp(lt / d)));
      scene(t, { age: 0, gArm: wave(t, 14, 26), gm: 'sly' }); flashback(1);
    });
    cue(st, 'tock'); }

  // ───── L5 "He kept waving, to make it look intentional." ─────
  { const st = cut(5), wi = at('intentional', 5);
    add('S07', st, 'Grandpa waves wildly at nobody, sweating; INTENTIONAL stamp', (lt, d, t) => {
      camLerp([GX + 60, -320, 1.3], [GX + 60, -320, 1.4], eio(clamp(lt / d)));
      scene(t, { age: 0, gArm: wave(t, 18, 28), gm: 'happy', gs: 1, st: false }); flashback(1);
      S.speedLines(GX + 160, -560, 160, 200, 1, 5);
      if (t > wi) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('INTENTIONAL', 540, 1260, 84, eo(clamp((t - wi) / 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wi, 'stamp'); }

  // ───── L6 "So the stranger kept waving too. To be polite." ─────
  { const st = cut(6), wp = at('polite', 6);
    add('S08', st, 'the stranger in the pink cap, unsure, waves back too; a small polite bow on "polite"', (lt, d, t) => {
      camLerp([SX - 40, SY - 340, 1.9], [SX - 40, SY - 345, 2.05], eio(clamp(lt / d)));
      scene(t, { age: 0, sLean: t > wp ? 12 : 0 }); flashback(1);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wp, 'pop', { gain: 0.5 }); }

  // ───── L7 "That was 47 years ago." both waving while calendar pages fly and they age ─────
  { const st = cut(7);
    add('S09', st, '47 YEARS: calendar pages fly up; Grandpa ages from young to old mid-wave', (lt, d, t) => {
      const k = clamp(lt / d);
      camLerp([280, 60, 0.92], [280, 60, 0.96], eio(k));
      scene(t, { age: eio(k), gArm: wave(t, 6, 10) });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const yr = 1979 + Math.floor(k * 47);
      for (let i = 0; i < 8; i++) { const ph = (lt * 1.6 + i / 8) % 1, x = 120 + hash(i, 3) * 840, y = 1900 - ph * 1900; ctx.save(); ctx.translate(x, y); ctx.rotate((hash(i, 4) - 0.5) * 1.2 + ph * 2); rect(-70, -80, 140, 160, { fill: { paper: 1 }, line: 5, seed: 800 + i }); rect(-70, -80, 140, 40, { fill: { pink: 1 }, line: 5, seed: 810 + i }); text(String(Math.max(1979, yr - i * 3)), 0, 30, 40, { col: 'line' }); ctx.restore(); }
      S.stamp('47 YEARS', 540, 1250, 110, eo(clamp(lt / 0.2)), -0.08, 'blue');
      flashback(1 - k);
    });
    cue(st, 'slide', { dur: 1.6, gain: 0.4 }); cue(st + 0.1, 'stamp'); }

  // ───── L8 "Neither of them has lowered their hand since." split screen ─────
  { const st = cut(8);
    add('S10', st, 'split screen: old Grandpa / old stranger, arms up, a cobweb between each hand and its hat', (lt, d, t) => {
      const k = eio(clamp(lt / d));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 540, H); ctx.clip();
      S.camera(GX + 20, -330, 1.7 + k * 0.08); S.CAM.sx = -270; S.layer(1);
      S.sky(); S.street(-800, 900, { t }); grandpa(GX, 0, 0.75, { f: 1, age: 1, mood: 'tired', armR: [165, 8] }); S.cobweb(GX + 60, -560, 0.5);
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(540, 0, 540, H); ctx.clip();
      S.camera(SX - 20, SY - 330, 1.7 + k * 0.08); S.CAM.sx = 270; S.layer(1);
      S.sky(); S.street(-200, 1500, { t }); ghost(SX, SY, 0.95, { f: -1, armR: [165, 8], ...STR }); S.cobweb(SX - 80, SY - 520, -0.5);
      ctx.restore();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = INK.line; ctx.fillRect(534, 0, 12, H);
    });
    cue(st, 'whoosh', { gain: 0.4 }); }

  // ───── L9 "They've never spoken. Christmas cards. Left-handed." ─────
  { const st = cut(9), wc = at('christmas', 9), wl = at('left-handed', 9);
    add('S11', st, 'Grandpa at the kitchen table writing a Christmas card with his LEFT hand; right hand still up, waving', (lt, d, t) => {
      camLerp([GX + 40, -330, 1.55], [GX + 40, -330, 1.65], eio(clamp(lt / d)));
      S.sky(); S.street(-1200, 1600, { t });
      grandpa(GX, 0, 0.75, { f: 1, age: 1, mood: 'neutral', armR: wave(t, 6, 8), armL: [70, -40], look: [0.6, 0.6] });
      rect(GX - 260, -230, 520, 30, { fill: { yellow: 0.6, pink: 0.4 }, line: 5, seed: 2300 });
      ctx.save(); ctx.translate(GX - 90, -280); ctx.rotate(-0.08);
      rect(-80, -60, 160, 100, { fill: { paper: 1 }, line: 5, seed: 2301 }); shape([[-30, 30], [0, -40], [30, 30]], { fill: { blue: 0.4, yellow: 0.6 }, line: 3, seed: 2302 }); ellipse(0, -44, 6, 6, { fill: { yellow: 1 }, line: 2, seed: 2303 });
      ctx.restore();
      if (t > wc - 0.3) { ctx.setTransform(1, 0, 0, 1, 0, 0); rect(130, 1460, 820, 160, { fill: { paper: 1 }, line: 6, seed: 2304 }); text('TO: THE MAN ACROSS', 540, 1515, 52, { col: 'line' }); text('THE STREET', 540, 1580, 52, { col: 'pink' }); }
      if (t > wl) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('LEFT-HANDED', 540, 1720, 80, eo(clamp((t - wl) / 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wc, 'sparkle', { gain: 0.4 }); cue(wl, 'stamp'); }

  // ───── L10 "Last week, Grandpa's arm got tired." ─────
  { const st = cut(10), wt = at('tired', 10);
    add('S12', st, 'old Grandpa, the waving arm sagging lower and lower, sweating', (lt, d, t) => {
      camLerp([GX + 30, -340, 2.0], [GX + 30, -345, 2.15], eio(clamp(lt / d)));
      const sag = eo(clamp(lt / d));
      scene(t, { gArm: [lerp(160, 110, sag) + Math.sin(q(t) * 6) * 6, lerp(10, 60, sag)], gm: t > wt ? 'tired' : 'worried', gs: 1 });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wt, 'slide', { dur: 0.5, gain: 0.3 }); }

  // ───── L11 "So Grandma took over." ─────
  { const st = cut(11);
    add('S13', st, 'Grandma steps in, proud, waving for the family; Grandpa rubs his arm', (lt, d, t) => {
      camLerp([GX - 110, -340, 1.45], [GX - 110, -345, 1.55], eio(clamp(lt / d)));
      scene(t, { gma: true, gArm: [30, 60], gm: 'tired' });
    });
    cue(st, 'ding', { gain: 0.7 }); }

  // ───── L12 "Then his wife did." ─────
  { const st = cut(12);
    add('S14', st, 'across the road, the stranger’s wife (pink, yellow bun) joins in', (lt, d, t) => {
      camLerp([SX + 120, SY - 330, 1.35], [SX + 120, SY - 335, 1.45], eio(clamp(lt / d)));
      scene(t, { gma: true, wife: true });
    });
    cue(st, 'pop', { gain: 0.6 }); }

  // ───── L13 "It's the whole street now." ─────
  { const st = cut(13), ww = at('whole', 13);
    add('S15', st, 'zoom out: the whole street, both pavements, everyone waving at everyone', (lt, d, t) => {
      const k = eio(clamp(lt / Math.max(0.6, d)));
      S.camera(lerp(300, 300, k), lerp(-150, -60, k), lerp(0.7, 0.36, k));
      S.sky(); S.street(-2600, 3200, { t });
      for (let i = -6; i <= 7; i++) { if (i === 0) continue; ghost(i * 330, -4, 0.7, { f: i < 0 ? 1 : -1, armR: wave(t + i, 8, 16), fill: [{ blue: 0.5 }, { pink: 0.5 }, { yellow: 0.7 }][((i % 3) + 3) % 3] }); }
      scene(t, { gma: true, wife: true });
      for (let i = -5; i <= 6; i++) { if (Math.abs(i * 300 - SX) < 400) continue; ghost(i * 300 + 80, SY + 40, 0.9, { f: -1, armR: wave(t + i * 0.7, 8, 16), fill: [{ pink: 0.5 }, { blue: 0.5 }, { yellow: 0.7 }][((i % 3) + 3) % 3] }); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(ww, 'sparkle', { gain: 0.6 }); }

  return { shots, cues: CUES };
}
