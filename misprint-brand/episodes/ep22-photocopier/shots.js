// MISPRINT Ep 22: "Photocopier jammed since 2008"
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
/** big office printer */
function printer(x, y, s = 1, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-180, -280, 360, 280, { fill: { blue: 0.4, paper: 0.5 }, line: 6, seed });
  rect(-140, -260, 280, 80, { fill: { line: 0.85 }, line: 4, seed: seed + 1 });
  rect(-120, -240, 240, 40, { fill: { pink: 0.85 }, line: 3, seed: seed + 2 });
  text("PAPER JAM", 0, -220, 26, { col: 'paper' });
  // blinking red LED
  ellipse(140, -270, 10, 10, { fill: { pink: 1 }, line: 2, seed: seed + 3 });
  rect(-160, -80, 320, 80, { fill: { yellow: 0.6 }, line: 4, seed: seed + 4 });
  ctx.restore();
}
/** crumpled paper */
function paperBall(x, y, s = 1, seed = 8400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape([[-30, -20], [-10, -30], [20, -28], [30, -8], [24, 16], [0, 26], [-22, 20], [-32, 0]], { fill: { paper: 1 }, line: 3, seed });
  curve([[-10, -8], [4, 2]], 2, { seed: seed + 1 });
  curve([[8, -4], [0, 12]], 2, { seed: seed + 2 });
  ctx.restore();
}
/** paper mountain */
function paperMountain(t, baseY = 100, seed = 9000) {
  for (let i = 0; i < 40; i++) {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const px = lerp(-300, 300, col / 7) + Math.sin(i * 1.7) * 20;
    const py = baseY - row * 60 + Math.sin(i * 0.8) * 10;
    const sz = 0.9 - row * 0.1;
    paperBall(px, py, sz, seed + i);
  }
}
/** office desk */
function desk(x, y, s = 1, seed = 8600) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-180, -20, 360, 20, { fill: { line: 0.85 }, line: 4, seed });
  rect(-170, 0, 20, 140, { fill: { line: 0.85 }, line: 3, seed: seed + 1 });
  rect(150, 0, 20, 140, { fill: { line: 0.85 }, line: 3, seed: seed + 2 });
  ctx.restore();
}
/** ticket stack */
function ticketStack(x, y, s = 1, n = 12, seed = 8800) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < n; i++) {
    const rot = Math.sin(i * 1.3) * 0.1;
    ctx.save(); ctx.translate(Math.sin(i) * 12, -i * 8); ctx.rotate(rot);
    rect(-80, -10, 160, 20, { fill: { yellow: 1 }, line: 3, seed: seed + i });
    ctx.restore();
  }
  ctx.restore();
}
function cobweb(x, y, s = 1, seed = 9100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    curve([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60]], 2, { seed: seed + i });
  }
  for (let r = 15; r <= 50; r += 15) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = i * Math.PI / 3;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    for (let i = 0; i < pts.length - 1; i++) curve([pts[i], pts[i + 1]], 1.5, { seed: seed + 10 + r + i });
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

  // L0: "Dave's office printer jammed in 2008"
  { const st = cut(0), w08 = at('2008', 0);
    add('S01', st, 'HOOK: buried printer, mountain of paper', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -320, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      paperMountain(t, 100, 9000);
      printer(0, -80, 0.8, 8200);
      if (t > w08) slam("SINCE 2008.", 540, 1600, 160, 'yellow');
    });
    cue(0.02, 'whoosh', { gain: 0.6 }); cue(w08, 'stamp', { gain: 1.0 }); }

  // L1: "The screen still says open tray three"
  { const st = cut(1), wt = at('open', 1);
    add('S02', st, 'close-up printer screen with cobwebs', (lt, d, t) => {
      camLerp([0, -400, 1.3], [0, -400, 1.4], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.08 }, { pink: 0.08 });
      rect(-220, -80, 440, 160, { fill: { pink: 0.85 }, line: 6, seed: 9300 });
      text('PAPER JAM', 0, -40, 48, { col: 'paper', normal: true });
      text('OPEN TRAY 3', 0, 30, 54, { col: 'line', normal: true });
      cobweb(-180, -60, 1.2, 9400);
      cobweb(170, -60, 1.0, 9420);
      if (t > wt) slam('"OPEN TRAY 3"', 540, 1620, 130, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wt, 'stamp'); }

  // L2: "Everyone walks around it now"
  { const st = cut(2), wa = at('around', 2);
    add('S03', st, 'workers ducking past paper mountain', (lt, d, t) => {
      camLerp([0, -320, 1.0], [10, -322, 1.05], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.1 }, { yellow: 0.1 });
      paperMountain(t, 200, 9500);
      // file of workers to the right
      const k = clamp((t - st) / d);
      for (let i = 0; i < 4; i++) {
        const walk = ((t - st) + i * 0.6) * 140;
        const px = -500 + (walk % 1000);
        grandpa(px, 260 - i * 30, 0.6 - i * 0.05, { f: 1, blink: blink(t + i * 0.3) });
      }
      // curved path arrow
      curve([[-400, 320], [-200, 380], [0, 320], [200, 380], [400, 320]], 6, { seed: 9600 });
      if (t > wa) slam("AROUND IT.", 540, 1620, 150, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wa, 'stamp'); }

  // L3: "Jammed through four prime ministers"
  { const st = cut(3), w4 = at('four', 3);
    add('S04', st, 'calendar pages tearing 2008-2027', (lt, d, t) => {
      camLerp([0, -320, 1.0], [0, -322, 1.05], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.12 });
      const years = ['2008', '2011', '2015', '2020', '2024', '2027'];
      const dur = d / years.length;
      for (let i = 0; i < years.length; i++) {
        const k0 = i * dur, k1 = k0 + dur;
        const lt2 = (t - st) - k0;
        if (lt2 < 0 || lt2 > dur) continue;
        const enter = clamp(lt2 / 0.18);
        const exit = clamp((dur - lt2) / 0.18);
        ctx.save();
        ctx.globalAlpha = Math.min(enter, exit);
        ctx.translate(0, lerp(-200, -150, enter));
        rect(-260, -200, 520, 400, { fill: { paper: 1 }, line: 8, seed: 9700 + i });
        text(years[i], 0, 60, 240, { col: 'line', normal: true });
        ctx.restore();
      }
      if (t > w4) slam("4 PMs LATER.", 540, 1620, 130, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.6 }); cue(w4, 'stamp'); }

  // L4: "I.T. has 400 open tickets"
  { const st = cut(4), w400 = at('four', 4);
    add('S05', st, '400 tickets piled', (lt, d, t) => {
      camLerp([0, -320, 1.0], [5, -322, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.1 }, { blue: 0.1 });
      desk(0, 200, 1.4, 8600);
      ticketStack(0, 180, 1.5, 24, 8800);
      if (t > w400) slam("400 TICKETS", 540, 1620, 150, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(w400, 'stamp'); }

  // L5: "All about it"
  { const st = cut(5), wa = at('about', 5);
    add('S06', st, 'close-up single ticket, printer icon', (lt, d, t) => {
      camLerp([0, -400, 1.4], [0, -400, 1.5], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.08 }, { yellow: 0.08 });
      rect(-280, -140, 560, 280, { fill: { yellow: 1 }, line: 7, seed: 9800 });
      text('TICKET #398', 0, -80, 36, { col: 'line' });
      text('PRINTER JAMMED', 0, 0, 56, { col: 'line', normal: true });
      text('TRAY 3', 0, 80, 56, { col: 'pink', normal: true });
      if (t > wa) slam("ALL ABOUT IT.", 540, 1620, 130, 'pink');
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wa, 'stamp'); }

  // L6: DEBATE
  { const st = cut(6), ww = at('nobody', 6);
    add('S07', st, 'DEBATE SLAM', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.02], eio(clamp(lt / d)));
      wall({ yellow: 0.85, pink: 0.1 }, null);
      printer(0, -100, 0.6, 8200);
      paperBall(-220, 60, 1.2, 8900);
      paperBall(240, 80, 1.1, 8902);
      slam("WHAT'S BROKEN", 540, 1100, 130, 'pink');
      slam("AT YOUR WORK?", 540, 1280, 130, 'line');
      if (t > ww) slam("NOBODY FIXES?", 540, 1500, 130, 'yellow');
    });
    cue(st, 'whoosh', { gain: 0.6 }); cue(ww, 'stamp', { gain: 1.0 }); }

  return { shots, cues: CUES };
}
