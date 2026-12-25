// MISPRINT Ep 16: "Out for delivery since June". Shot 1 is a full-bleed AI-gen image; shots 2-6 are canvas.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text } from './core/riso.js';
import * as S from './core/sets.js';

const HERO = new Image();
HERO.src = 'data/hero.png';
const heroReady = new Promise((res) => { HERO.onload = () => res(); HERO.onerror = () => res(); });
window.__heroReady = heroReady;

const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
const pop = (t, t0, d = 0.22) => clamp((t - t0) / d);

function sfx(str, x, y, size, k, col = 'yellow', rot = -0.08) {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sc = lerp(0.4, 1, eob(clamp(k)));
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.pink; ctx.fillText(str, 12, 12);
  ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK.line; ctx.strokeText(str, 0, 0); ctx.fillStyle = INK[col] || col; ctx.fillText(str, 0, 0);
  ctx.restore();
}

function heroFrame(fade = 1) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = clamp(fade);
  if (HERO.complete && HERO.naturalWidth > 0) ctx.drawImage(HERO, 0, 0, W, H);
  else { ctx.fillStyle = INK.yellow; ctx.fillRect(0, 0, W, H); }
  ctx.globalAlpha = 1; ctx.restore();
}

function wall(fill, stripe) {
  rect(-2600, -1700, 5200, 1700, { fill, line: 0, seed: 7300 });
  if (stripe) for (let x = -2600; x < 2600; x += 140) rect(x, -1700, 46, 1700, { fill: stripe, line: 0, knock: false, seed: 7301 + ((x / 140) | 0) % 5 });
  rect(-2600, 0, 5200, 900, { fill: { blue: 0.3, paper: 0.5 }, line: 6, seed: 7310, n: 6 });
}

function phoneScreen(x, y, s, notifTxt, timestamp, seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-280, -500, 560, 1000, { fill: { line: 0.95 }, line: 8, seed });
  rect(-240, -460, 480, 920, { fill: { blue: 0.35, paper: 0.3 }, line: 0, seed: seed + 1 });
  ctx.font = '600 32px Inter'; ctx.fillStyle = '#eef';
  ctx.textAlign = 'center'; ctx.fillText('14 June', 0, -390);
  rect(-210, -300, 420, 240, { fill: { paper: 1 }, line: 4, seed: seed + 2 });
  rect(-180, -280, 70, 70, { fill: { pink: 1 }, line: 3, seed: seed + 3 });
  ctx.font = '900 44px Inter'; ctx.fillStyle = '#333'; ctx.textAlign = 'left';
  ctx.fillText('ParcelApp', -90, -230);
  ctx.font = '600 28px Inter'; ctx.fillStyle = '#777';
  ctx.fillText(timestamp, -90, -195);
  ctx.font = '700 40px Inter'; ctx.fillStyle = '#111'; ctx.textAlign = 'center';
  ctx.fillText(notifTxt, 0, -130);
  ctx.fillText('today! \ud83d\ude9a', 0, -80);
  ctx.restore();
}

function calPage(x, y, s, label, seed, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rect(-260, -200, 520, 400, { fill: { paper: 1 }, line: 7, seed });
  rect(-260, -200, 520, 90, { fill: { pink: 1 }, line: 5, seed: seed + 1 });
  ellipse(-180, -170, 18, 18, { fill: { blue: 0.9 }, line: 3, seed: seed + 2 });
  ellipse(0, -170, 18, 18, { fill: { blue: 0.9 }, line: 3, seed: seed + 3 });
  ellipse(180, -170, 18, 18, { fill: { blue: 0.9 }, line: 3, seed: seed + 4 });
  text(label, 0, 80, 180, { col: 'line' });
  for (let i = -200; i <= 200; i += 60) for (let j = 160; j <= 180; j += 30) ellipse(i, j, 5, 5, { fill: { line: 0.6 }, line: 0, seed: seed + 20 + i + j });
  ctx.restore();
}

function driverOnStep(x, y, s, seed = 7000, age = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-400, 200, 800, 120, { fill: { paper: 0.9, line: 0.1 }, line: 6, seed });
  shape([[-160, -40], [160, -40], [200, 180], [-200, 180]], { fill: { yellow: 0.6, pink: 0.1 }, line: 6, seed: seed + 3 });
  ellipse(0, -130, 90, 100, { fill: { paper: 1, yellow: 0.25 }, line: 5, seed: seed + 20 });
  ellipse(-25, -135, 7, 5, { fill: { line: 1 }, line: 0, seed: seed + 22 });
  ellipse(25, -135, 7, 5, { fill: { line: 1 }, line: 0, seed: seed + 23 });
  curve([[-18, -100], [0, -95], [18, -100]], 3, { seed: seed + 24 });
  shape([[-100, -195], [100, -195], [120, -160], [-120, -160]], { fill: { yellow: 1 }, line: 5, seed: seed + 25 });
  rect(-140, -170, 280, 20, { fill: { yellow: 1 }, line: 4, seed: seed + 26 });
  const beardLen = lerp(10, 180, age);
  if (age > 0.05) {
    shape([[-60, -100], [60, -100], [50, -100 + beardLen], [-50, -100 + beardLen]], { fill: { line: 0.5, paper: 0.4 }, line: 4, seed: seed + 27 });
  }
  rect(-110, 60, 220, 150, { fill: { pink: 0.5, yellow: 0.3 }, line: 6, seed: seed + 30 });
  rect(-110, 100, 220, 10, { fill: { line: 0.4 }, line: 0, seed: seed + 31 });
  text('FRAGILE', 0, 150, 50, { col: 'line' });
  if (age > 0.4) {
    ctx.save(); ctx.translate(-180, 40); ctx.rotate(-0.2);
    shape([[-50, -20], [50, -20], [60, 20], [-60, 20]], { fill: { yellow: 0.8, line: 0.1 }, line: 4, seed: seed + 40 });
    shape([[-50, -20], [50, -20], [40, -5], [-40, -5]], { fill: { blue: 0.3, paper: 0.3 }, line: 2, seed: seed + 41 });
    ctx.restore();
  }
  if (age > 0.3) {
    for (let i = 0; i < 6; i++) {
      const vy = -40 + i * 40;
      curve([[-200, vy], [-150, vy - 10], [-100, vy + 10], [-50, vy], [0, vy + 10]], 4, { seed: seed + 50 + i });
    }
  }
  ctx.restore();
}

function davePeeking(x, y, s, seed = 7500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-400, -300, 800, 600, { fill: { blue: 0.8, paper: 0.2 }, line: 8, seed });
  for (let i = -280; i <= 280; i += 50) {
    rect(-380, i, 760, 36, { fill: { paper: 1, yellow: 0.1 }, line: 3, seed: seed + 100 + i });
  }
  const gapY = 0;
  rect(-380, gapY, 760, 20, { fill: { line: 0.9 }, line: 0, seed: seed + 200 });
  ellipse(-80, gapY + 10, 55, 25, { fill: { paper: 1 }, line: 3, seed: seed + 201 });
  ellipse(80, gapY + 10, 55, 25, { fill: { paper: 1 }, line: 3, seed: seed + 202 });
  ellipse(-80, gapY + 10, 15, 15, { fill: { line: 1 }, line: 0, seed: seed + 203 });
  ellipse(80, gapY + 10, 15, 15, { fill: { line: 1 }, line: 0, seed: seed + 204 });
  ellipse(-75, gapY + 5, 5, 5, { fill: { paper: 1 }, line: 0, seed: seed + 205 });
  ellipse(85, gapY + 5, 5, 5, { fill: { paper: 1 }, line: 0, seed: seed + 206 });
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.06);
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  { const st = 0;
    add('S01', st, 'HERO: approved AI opening frame full-bleed', (lt, d, t) => {
      heroFrame(1);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      const k = clamp(lt / d), z = lerp(1.0, 1.06, eio(k));
      if (HERO.complete && HERO.naturalWidth > 0) {
        const dw = W * z, dh = H * z;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(HERO, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
      ctx.restore();
    });
    cue(st, 'whoosh', { gain: 0.6 });
    cue(Wd('June.', 1), 'stamp', { gain: 1.0 }); }

  { const st = cut(2);
    add('S02', st, 'phone screen notification: Out for delivery today', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.1 }, { pink: 0.08 });
      phoneScreen(0, -100, 1.1, 'Out for delivery', '14 June, 06:42', 9100);
      if (lt > 0.2) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('"TODAY"', 540, 1700, 160, pop(lt, 0.2, 0.18), 'yellow', -0.08); }
    });
    cue(st, 'ding', { gain: 0.7 });
    cue(Wd('today".', 2), 'stamp', { gain: 0.9 }); }

  { const st = cut(3);
    add('S03', st, 'calendar pages tearing: Jul..Dec', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.08 }, { blue: 0.08 });
      const months = ['JULY', 'AUG', 'SEPT', 'OCT', 'NOV', 'DEC'];
      const dt = d / months.length;
      months.forEach((m, i) => {
        const localStart = i * dt - 0.05;
        const localEnd = (i + 1) * dt;
        const k = clamp((lt - localStart) / 0.25);
        const outK = clamp((lt - localEnd + 0.1) / 0.18);
        if (k <= 0 || outK >= 1) return;
        const rise = lerp(300, 0, eob(k));
        const fall = lerp(0, -520, eob(outK));
        const rot = lerp(0, -0.35, outK);
        const sc = lerp(1.0, 0.7, outK);
        calPage(0, rise + fall, 1.1 * sc, m, 9100 + i * 10, rot);
      });
      if (lt > 0.1) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('6 MONTHS', 540, 1700, 180, pop(lt, 0.1, 0.18), 'yellow', -0.08); }
    });
    cue(st, 'whoosh', { gain: 0.5 });
    const months = 6;
    for (let i = 0; i < months; i++) cue(st + (i + 0.3) * (Le(3) - L(3)) / months, 'tock', { gain: 0.5 });
    cue(Wd('changed.', 3), 'stamp', { gain: 0.9 }); }

  { const st = cut(4);
    add('S04', st, 'driver on step, beard grows, sandwich, vines, caption flashes', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.12 }, { yellow: 0.08 });
      const age = clamp(lt / (d - 0.3));
      driverOnStep(0, 50, 1.15, 7000, age);
      const wWed = Wd('wedding.', 5), wB = Wd('birth.', 5), wX = Wd('Christmas.', 5);
      if (t > wWed && t < wWed + 1.1) sfx('MISSED WEDDING', 540, 400, 95, pop(t, wWed, 0.15), 'yellow', -0.08);
      if (t > wB && t < wB + 1.1) sfx("KID'S BIRTH", 540, 540, 110, pop(t, wB, 0.15), 'pink', 0.06);
      if (t > wX && t < wX + 1.3) sfx('CHRISTMAS', 540, 680, 120, pop(t, wX, 0.15), 'blue', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('wedding.', 5), 'tock');
    cue(Wd('birth.', 5), 'tock');
    cue(Wd('Christmas.', 5), 'ding', { gain: 0.8 }); }

  { const st = cut(6);
    add('S05', st, 'Dave peeking through venetian blinds, horrified eyes', (lt, d, t) => {
      camLerp([0, -400, 1.0], [0, -402, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.12 }, { pink: 0.08 });
      davePeeking(0, -100, 1.2, 7500);
      const wFrom = Wd('From', 6);
      if (t > wFrom) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('ORDERS AGAIN', 540, 1700, 160, pop(t, wFrom, 0.15), 'yellow', -0.1); }
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('else.', 6), 'stamp', { gain: 1.0 }); }

  { const st = cut(7);
    add('S06', st, 'title slam: WHICH COURIER DOES THIS WORST?', (lt, d, t) => {
      heroFrame(1);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 0.5; ctx.fillStyle = INK.line; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      const k = clamp(lt / 0.25);
      ctx.translate(540, 960); ctx.scale(eob(k), eob(k));
      ctx.fillStyle = INK.pink; ctx.fillRect(-470 + 14, -340 + 14, 940, 680);
      ctx.fillStyle = INK.yellow; ctx.fillRect(-470, -340, 940, 680);
      ctx.strokeStyle = INK.line; ctx.lineWidth = 10; ctx.strokeRect(-470, -340, 940, 680);
      ctx.restore();
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(540, 960);
      ctx.font = `900 ${120}px Inter`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = INK.line;
      ctx.fillStyle = INK.paper;
      const scK = eob(k);
      ctx.scale(scK, scK);
      ctx.strokeText('WHICH', 0, -220);
      ctx.fillText('WHICH', 0, -220);
      ctx.strokeText('COURIER', 0, -80);
      ctx.fillText('COURIER', 0, -80);
      ctx.strokeText('DOES THIS', 0, 60);
      ctx.fillText('DOES THIS', 0, 60);
      ctx.strokeText('WORST?', 0, 220);
      ctx.fillText('WORST?', 0, 220);
      ctx.restore();
    });
    cue(st, 'stamp', { gain: 1.0 });
    cue(Wd('most?', 7), 'ding', { gain: 0.9 }); }

  return { shots, cues: CUES };
}
