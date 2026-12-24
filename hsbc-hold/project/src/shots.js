// MISPRINT Ep 15: "On hold since 2009". Shot 1 is a full-bleed AI-gen image; shots 2-6 are canvas.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text } from './core/riso.js';
import * as S from './core/sets.js';

// preload hero image at module load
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

/** paint hero image full-bleed (screen space), fading in */
function heroFrame(fade = 1) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = clamp(fade);
  if (HERO.complete && HERO.naturalWidth > 0) {
    ctx.drawImage(HERO, 0, 0, W, H);
  } else {
    ctx.fillStyle = INK.yellow; ctx.fillRect(0, 0, W, H);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function wall(fill, stripe) {
  rect(-2600, -1700, 5200, 1700, { fill, line: 0, seed: 7300 });
  if (stripe) for (let x = -2600; x < 2600; x += 140) rect(x, -1700, 46, 1700, { fill: stripe, line: 0, knock: false, seed: 7301 + ((x / 140) | 0) % 5 });
  rect(-2600, 0, 5200, 900, { fill: { blue: 0.3, paper: 0.5 }, line: 6, seed: 7310, n: 6 });
}

/** torn calendar page with a big year, slightly rotated */
function calPage(x, y, s, year, seed, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rect(-260, -200, 520, 400, { fill: { paper: 1 }, line: 7, seed });
  rect(-260, -200, 520, 90, { fill: { pink: 1 }, line: 5, seed: seed + 1 });
  // binder holes
  ellipse(-180, -170, 18, 18, { fill: { blue: 0.9 }, line: 3, seed: seed + 2 });
  ellipse(0, -170, 18, 18, { fill: { blue: 0.9 }, line: 3, seed: seed + 3 });
  ellipse(180, -170, 18, 18, { fill: { blue: 0.9 }, line: 3, seed: seed + 4 });
  text(String(year), 0, 80, 240, { col: 'line' });
  // grid dots
  for (let i = -200; i <= 200; i += 60) for (let j = 160; j <= 180; j += 30) ellipse(i, j, 5, 5, { fill: { line: 0.6 }, line: 0, seed: seed + 20 + i + j });
  ctx.restore();
}

/** dusty rotary phone close-up */
function rotaryPhone(x, y, s, seed = 9000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // base
  shape([[-380, 60], [380, 60], [340, 220], [-340, 220]], { fill: { line: 0.8 }, line: 7, seed });
  // dial
  ellipse(0, 130, 160, 160, { fill: { paper: 1, yellow: 0.3 }, line: 6, seed: seed + 1 });
  ellipse(0, 130, 40, 40, { fill: { pink: 0.8 }, line: 4, seed: seed + 2 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    ellipse(Math.cos(a) * 110, 130 + Math.sin(a) * 110, 18, 18, { fill: {}, line: 3, seed: seed + 10 + i });
  }
  // receiver on top, slightly askew
  ctx.save(); ctx.translate(0, -80); ctx.rotate(-0.08);
  shape([[-380, -30], [380, -30], [340, 50], [-340, 50]], { fill: { pink: 0.85 }, line: 6, seed: seed + 30 });
  ellipse(-320, 10, 60, 50, { fill: { line: 0.8 }, line: 5, seed: seed + 31 });
  ellipse(320, 10, 60, 50, { fill: { line: 0.8 }, line: 5, seed: seed + 32 });
  ctx.restore();
  ctx.restore();
}

/** a cobweb corner (angled) */
function cobweb(x, y, s, seed, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI / 2;
    curve([[0, 0], [Math.cos(a) * 180, Math.sin(a) * 180]], 2, { seed: seed + i });
  }
  for (let r = 40; r <= 160; r += 40) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI / 2;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    curve(pts, 2, { seed: seed + 10 + r });
  }
  ctx.restore();
}

/** dust bunny / fluff */
function dustBunny(x, y, s, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 36, 22, { fill: { paper: 1, line: 0.2 }, line: 3, seed });
  ellipse(-20, -8, 14, 10, { fill: { paper: 1, line: 0.2 }, line: 2, seed: seed + 1 });
  ellipse(22, -6, 12, 9, { fill: { paper: 1, line: 0.2 }, line: 2, seed: seed + 2 });
  ctx.restore();
}

/** stylised grandma on armchair for late shots. age 0..1 = greyer + more wrinkles */
function grandmaOnChair(x, y, s, seed = 7000, age = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // armchair
  shape([[-340, 60], [-380, 240], [380, 240], [340, 60]], { fill: { pink: 1 }, line: 7, seed });
  rect(-400, 0, 90, 220, { fill: { pink: 0.9 }, line: 6, seed: seed + 1 });
  rect(310, 0, 90, 220, { fill: { pink: 0.9 }, line: 6, seed: seed + 2 });
  // body (floral dress, hot pink)
  shape([[-130, -140], [130, -140], [160, 60], [-160, 60]], { fill: { pink: 0.85, yellow: 0.1 }, line: 6, seed: seed + 3 });
  // flowers on dress
  for (let i = 0; i < 6; i++) {
    const fx = (i % 3 - 1) * 70, fy = Math.floor(i / 3) * 80 - 60;
    ellipse(fx, fy, 14, 14, { fill: { yellow: 1 }, line: 2, seed: seed + 10 + i });
  }
  // head
  ellipse(0, -220, 90, 100, { fill: { paper: 1, yellow: 0.25 }, line: 5, seed: seed + 20 });
  // hair — greys more as age climbs
  const hairFill = age > 0.5 ? { paper: 1, line: 0.08 } : { line: 0.55, paper: 0.3 };
  shape([[-95, -265], [-70, -305], [0, -320], [70, -305], [95, -265], [90, -220], [-90, -220]], { fill: hairFill, line: 5, seed: seed + 21 });
  // eyes (defeated)
  ellipse(-25, -225, 7, 5, { fill: { line: 1 }, line: 0, seed: seed + 22 });
  ellipse(25, -225, 7, 5, { fill: { line: 1 }, line: 0, seed: seed + 23 });
  // mouth
  curve([[-18, -195], [0, -188], [18, -195]], 3, { seed: seed + 24 });
  // wrinkles if aged
  if (age > 0.3) {
    curve([[-45, -215], [-30, -210]], 2, { seed: seed + 25 });
    curve([[45, -215], [30, -210]], 2, { seed: seed + 26 });
    curve([[-50, -250], [-35, -248]], 2, { seed: seed + 27 });
    curve([[50, -250], [35, -248]], 2, { seed: seed + 28 });
  }
  if (age > 0.6) {
    curve([[-55, -200], [-35, -195]], 2, { seed: seed + 29 });
    curve([[55, -200], [35, -195]], 2, { seed: seed + 30 });
  }
  // receiver at ear
  ctx.save(); ctx.translate(-70, -210); ctx.rotate(-0.3);
  shape([[-50, -20], [50, -20], [40, 40], [-40, 40]], { fill: { pink: 1 }, line: 4, seed: seed + 40 });
  ctx.restore();
  // coiled cord going down out of frame
  const coils = [];
  for (let i = 0; i < 10; i++) coils.push([-90 + Math.sin(i * 1.6) * 25, -170 + i * 50]);
  curve(coils, 5, { seed: seed + 50 });
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.06);
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // S1 — HERO FRAME (L0+L1): "Grandma called her bank to close her account. In 2009."
  // Starts at 0, ends at L2 start (~4.5s). Hero image full-bleed with slow zoom.
  { const st = 0;
    add('S01', st, 'HERO: approved AI opening frame full-bleed', (lt, d, t) => {
      heroFrame(1);
      // gentle zoom via screen-space scale: draw again scaled around centre
      // (we re-render by drawImage with slight scale)
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      const k = clamp(lt / d), z = lerp(1.0, 1.06, eio(k));
      // overlay a subtle re-paint to simulate push-in
      if (HERO.complete && HERO.naturalWidth > 0) {
        const dw = W * z, dh = H * z;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(HERO, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
      ctx.restore();
    });
    cue(st, 'whoosh', { gain: 0.6 });
    cue(Wd('2009.', 1), 'stamp', { gain: 1.0 }); }

  // S2 — Calendar pages flying (L2): "Seventeen years later, she's still on hold."
  { const st = cut(2); const wSev = Wd('Seventeen', 2);
    add('S02', st, 'calendar pages tearing off at speed: 2009..2026', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.1 }, { pink: 0.08 });
      const years = [2009, 2012, 2015, 2018, 2021, 2024, 2026];
      const dt = d / years.length;
      years.forEach((y, i) => {
        const localStart = i * dt - 0.05;
        const localEnd = (i + 1) * dt;
        const k = clamp((lt - localStart) / 0.25);
        const outK = clamp((lt - localEnd + 0.1) / 0.18);
        if (k <= 0 || outK >= 1) return;
        const rise = lerp(300, 0, eob(k));
        const fall = lerp(0, -520, eob(outK));
        const rot = lerp(0, -0.35, outK);
        const sc = lerp(1.0, 0.7, outK);
        calPage(0, rise + fall, 1.1 * sc, y, 9100 + i * 10, rot);
      });
      if (lt > 0.1) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('17 YEARS', 540, 1700, 160, pop(lt, 0.1, 0.18), 'yellow', -0.08); }
    });
    cue(st, 'whoosh', { gain: 0.5 });
    const years = [2009, 2012, 2015, 2018, 2021, 2024, 2026];
    for (let i = 0; i < years.length; i++) cue(st + (i + 0.3) * (Le(2) - L(2)) / years.length, 'tock', { gain: 0.5 });
    cue(Wd('hold.', 2), 'stamp', { gain: 0.9 }); }

  // S3 — Dusty phone close-up (L3): "The hold music outlived three prime ministers."
  { const st = cut(3); const wOut = Wd('outlived', 3);
    add('S03', st, 'close-up rotary phone, cobwebs on receiver, dust', (lt, d, t) => {
      camLerp([0, -400, 1.15], [0, -402, 1.22], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.08 }, { blue: 0.08 });
      rotaryPhone(0, -40, 1.3, 9200);
      cobweb(-460, -520, 1.8, 9230, 1);
      cobweb(460, -520, 1.8, 9240, -1);
      // cobweb right on the receiver
      ctx.save(); ctx.translate(260, -200); ctx.scale(0.8, 0.8); cobweb(0, 0, 1, 9250, 1); ctx.restore();
      dustBunny(-320, 240, 1.2, 9260);
      dustBunny(280, 240, 1.0, 9261);
      dustBunny(80, 250, 0.9, 9262);
      if (lt > 0.1) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('STILL PLAYING', 540, 1700, 110, pop(lt, 0.1, 0.18), 'pink', -0.06); }
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('ministers.', 3), 'stamp', { gain: 0.9 }); }

  // S4 — grandma ages, dust piles (L4+L5): "She missed Christmas. Two funerals. Her own 80th birthday."
  { const st = cut(4);
    add('S04', st, 'grandma ages: grey to white, wrinkles deepen, dust piles up', (lt, d, t) => {
      camLerp([0, -360, 1.0], [0, -358, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.12 }, { yellow: 0.08 });
      const age = clamp(lt / (d - 0.3));
      grandmaOnChair(0, 160, 0.95, 7000, age);
      // dust piles — more as age grows
      const nDust = Math.floor(2 + age * 10);
      for (let i = 0; i < nDust; i++) {
        const dx = -420 + (i * 67) % 840;
        const dy = 320 + ((i * 29) % 60);
        dustBunny(dx, dy, 0.7 + (i % 3) * 0.15, 9300 + i);
      }
      // caption flickers for each missed event
      const wChr = Wd('Christmas.', 4), wFun = Wd('funerals.', 4), wB = Wd('80th', 5);
      if (t > wChr && t < wChr + 1.1) sfx('MISSED XMAS', 540, 400, 100, pop(t, wChr, 0.15), 'yellow', -0.08);
      if (t > wFun && t < wFun + 1.1) sfx('TWO FUNERALS', 540, 540, 100, pop(t, wFun, 0.15), 'pink', 0.06);
      if (t > wB && t < wB + 1.3) sfx('80TH BIRTHDAY', 540, 680, 110, pop(t, wB, 0.15), 'blue', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('Christmas.', 4), 'tock');
    cue(Wd('funerals.', 4), 'tock');
    cue(Wd('80th', 5), 'ding', { gain: 0.8 }); }

  // S5 — zoom on 2026 calendar + grandma (L6): "All because she wanted to cancel a two-pound overdraft fee."
  { const st = cut(6);
    add('S05', st, 'close on 2026 calendar + grandma phone at ear; 2 POUND stamp', (lt, d, t) => {
      camLerp([0, -400, 1.1], [0, -402, 1.2], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.12 }, { pink: 0.08 });
      calPage(-300, -260, 0.9, 2026, 9500, -0.08);
      grandmaOnChair(180, 160, 0.9, 7000, 1);
      const wTwo = Wd('two-pound', 6);
      if (t > wTwo) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('£2 FEE', 540, 1700, 180, pop(t, wTwo, 0.15), 'yellow', -0.1); }
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('two-pound', 6), 'stamp', { gain: 1.0 }); }

  // S6 — final slam (L7): "Did your bank ever do this to you?"
  { const st = cut(7);
    add('S06', st, 'title slam over frozen opening frame: DID YOUR BANK DO THIS?', (lt, d, t) => {
      // frozen hero as backdrop, slightly desaturated via multiply
      heroFrame(1);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 0.5; ctx.fillStyle = INK.line; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      // big mustard block with slam text
      const k = clamp(lt / 0.25);
      ctx.translate(540, 960); ctx.scale(eob(k), eob(k));
      ctx.fillStyle = INK.pink; ctx.fillRect(-470 + 14, -320 + 14, 940, 640);
      ctx.fillStyle = INK.yellow; ctx.fillRect(-470, -320, 940, 640);
      ctx.strokeStyle = INK.line; ctx.lineWidth = 10; ctx.strokeRect(-470, -320, 940, 640);
      ctx.restore();
      // text on top
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.translate(540, 960);
      ctx.font = `900 ${140}px Inter`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = INK.line;
      ctx.fillStyle = INK.paper;
      const scK = eob(k);
      ctx.scale(scK, scK);
      ctx.strokeText('DID YOUR', 0, -170);
      ctx.fillText('DID YOUR', 0, -170);
      ctx.strokeText('BANK', 0, -20);
      ctx.fillText('BANK', 0, -20);
      ctx.strokeText('DO THIS?', 0, 170);
      ctx.fillText('DO THIS?', 0, 170);
      ctx.restore();
    });
    cue(st, 'stamp', { gain: 1.0 });
    cue(Wd('you?', 7), 'ding', { gain: 0.9 }); }

  return { shots, cues: CUES };
}
