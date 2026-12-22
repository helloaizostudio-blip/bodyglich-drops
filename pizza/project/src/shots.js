// MISPRINT Ep 14: "Grandpa ordered one pizza. The restaurant renamed itself after him."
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

function storefront(x, y, s, name, strike = false, seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-500, -520, 1000, 720, { fill: { paper: 0.95, yellow: 0.1 }, line: 6, seed });
  for (let i = -5; i <= 4; i++) {
    rect(i * 100 - 50, -560, 100, 60, { fill: { [i % 2 === 0 ? 'pink' : 'paper']: 1 }, line: 4, seed: seed + 100 + i });
  }
  rect(-100, -40, 200, 240, { fill: { blue: 0.6 }, line: 5, seed: seed + 20 });
  ellipse(60, 80, 10, 10, { fill: { yellow: 1 }, line: 2, seed: seed + 21 });
  rect(-460, -80, 320, 180, { fill: { blue: 0.3, paper: 0.6 }, line: 5, seed: seed + 22 });
  rect(140, -80, 320, 180, { fill: { blue: 0.3, paper: 0.6 }, line: 5, seed: seed + 23 });
  rect(-380, -420, 760, 140, { fill: { yellow: 1 }, line: 6, seed: seed + 30 });
  text(name, 0, -340, 100, { col: 'line' });
  if (strike) {
    curve([[-320, -400], [320, -300]], 20, { seed: seed + 40 });
    curve([[320, -400], [-320, -300]], 20, { seed: seed + 41 });
    for (const [dx, dy] of [[-260, -330], [-120, -310], [40, -320], [200, -325], [280, -315]]) {
      shape([[dx - 6, dy], [dx + 6, dy], [dx, dy + 32]], { fill: { pink: 1 }, line: 2, seed: seed + 50 + Math.abs(dx) });
    }
  }
  ctx.restore();
}

function pizzaSlice(x, y, s, tilt = 0, seed = 8100) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  shape([[-130, -140], [130, -140], [0, 160]], { fill: { yellow: 1, pink: 0.2 }, line: 6, seed });
  shape([[-100, -108], [100, -108], [0, 120]], { fill: { yellow: 0.7, paper: 0.3 }, line: 3, seed: seed + 1 });
  for (const [dx, dy] of [[-40, -60], [30, -70], [-10, 0], [40, -10], [-20, 50], [30, 30]]) {
    ellipse(dx, dy, 14, 14, { fill: { pink: 1 }, line: 2, seed: seed + 10 + Math.abs(dx) });
  }
  ctx.restore();
}

function wholePizza(x, y, s, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 230, 230, { fill: { yellow: 1, pink: 0.2 }, line: 6, seed });
  ellipse(0, 0, 185, 185, { fill: { yellow: 0.6, paper: 0.3 }, line: 3, seed: seed + 1 });
  const chunks = [[-80, -40], [50, -70], [-30, 30], [80, 40], [0, -100], [-100, 50], [60, 90]];
  for (const [dx, dy] of chunks) {
    shape([[dx - 16, dy - 12], [dx + 16, dy - 12], [dx + 14, dy + 14], [dx - 14, dy + 14]], { fill: { yellow: 1, pink: 0.1 }, line: 2, seed: seed + 20 + Math.abs(dx) });
  }
  ctx.restore();
}

function ticket(x, y, s, lines, seed = 8300) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const h = 120 + lines.length * 80;
  rect(-260, -h / 2, 520, h, { fill: { paper: 1 }, line: 6, seed });
  for (let i = -5; i <= 5; i++) ellipse(i * 48, -h / 2, 12, 6, { fill: {}, line: 2, seed: seed + 10 + Math.abs(i) });
  rect(-240, -h / 2 + 30, 480, 24, { fill: { pink: 1 }, line: 4, seed: seed + 50 });
  lines.forEach((ln, i) => {
    text(ln, 0, -h / 2 + 110 + i * 80, 52, { col: 'line' });
  });
  ctx.restore();
}

function chef(x, y, s, sweat = 0, seed = 8400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ghost(0, 0, 1.0, { f: 1 });
  shape([[-70, -170], [70, -170], [80, -240], [-80, -240]], { fill: { paper: 1 }, line: 5, seed });
  ellipse(0, -250, 90, 40, { fill: { paper: 1 }, line: 5, seed: seed + 1 });
  rect(-70, 20, 140, 160, { fill: { paper: 0.9, yellow: 0.1 }, line: 5, seed: seed + 2 });
  if (sweat > 0) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + sweat * 2;
      const r = 140 + Math.sin(sweat * 4 + i) * 30;
      const tx = Math.cos(a) * r, ty = Math.sin(a) * r - 120;
      shape([[tx - 10, ty], [tx + 10, ty], [tx, ty + 24]], { fill: { blue: 0.9 }, line: 2, seed: seed + 10 + i });
    }
  }
  ctx.restore();
}

function menuBoard(x, y, s, seed = 8500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-420, -400, 840, 800, { fill: { blue: 0.85, line: 0.2 }, line: 7, seed });
  rect(-440, -420, 880, 30, { fill: { yellow: 0.8, pink: 0.3 }, line: 5, seed: seed + 1 });
  text('MENU', 0, -300, 90, { col: 'paper' });
  rect(-340, -200, 680, 8, { fill: { paper: 1 }, line: 0, seed: seed + 2 });
  text("GRANDPA'S", 0, -80, 80, { col: 'paper' });
  text('HAWAIIAN - NO HAM', 0, 20, 44, { col: 'paper' });
  text('EXTRA PINEAPPLE', 0, 80, 44, { col: 'paper' });
  shape([[200, 180], [370, 180], [400, 220], [370, 260], [200, 260]], { fill: { pink: 1 }, line: 5, seed: seed + 3 });
  text('$12', 290, 230, 44, { col: 'paper' });
  ctx.restore();
}

function closedSign(x, y, s, swing = 0, seed = 8600) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(swing); ctx.scale(s, s);
  rect(-150, -80, 300, 160, { fill: { pink: 1 }, line: 6, seed });
  rect(-170, -100, 340, 24, { fill: { line: 0.85 }, line: 3, seed: seed + 1 });
  text('CLOSED', 0, 10, 72, { col: 'paper' });
  ctx.restore();
}

function confetti(x, y, k, seed = 8700) {
  if (k <= 0) return;
  const kk = eob(clamp(k));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + seed * 0.01;
    const r = 200 * kk;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    const col = i % 3 === 0 ? 'pink' : i % 3 === 1 ? 'yellow' : 'blue';
    rect(px - 8, py - 4, 16, 8, { fill: { [col]: 1 }, line: 2, seed: seed + i });
  }
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  { const st = cut(0), wp = at('pizza.', 0), wr = at('renamed', 0);
    add('S01', st, 'hook: TONYS crossed out + HAROLDS new + grandpa with slice', (lt, d, t) => {
      camLerp([0, -340, 0.95], [0, -345, 1.02], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.1 }, { pink: 0.1 });
      storefront(-320, -140, 0.55, "TONY'S", true, 9000);
      storefront(300, -140, 0.55, "HAROLD'S", false, 9020);
      grandpa(0, 240, 0.85, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      pizzaSlice(130, 180, 0.5, 0.2, 9040);
      if (t > wr) sfx('RENAMED', 540, 1680, 140, pop(t, wr, 0.18), 'yellow', -0.06);
      if (t > wp) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('AFTER HIM', 540, 1800, 90, eo(pop(t, wp, 0.18)), -0.04, 'pink'); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(wr, 'ding', { gain: 0.8 }); cue(wp, 'stamp'); }

  { const st = cut(1), wt = at("Tony's.", 1);
    add('S02', st, "flashback TONY'S + Tony in doorway", (lt, d, t) => {
      camLerp([0, -300, 1.0], [0, -305, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.12 }, { yellow: 0.1 });
      storefront(0, -120, 0.95, "TONY'S", false, 9100);
      chef(0, 220, 0.85, 0, 9110);
      if (t > wt) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp("TONY'S", 540, 1680, 110, eo(pop(t, wt, 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wt, 'stamp'); }

  { const st = cut(2), wh = at("Harold's.", 2), wH = at('Harold.', 2);
    add('S03', st, "same storefront now HAROLD'S + grandpa centre", (lt, d, t) => {
      camLerp([0, -300, 1.0], [0, -305, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.12 }, { blue: 0.1 });
      storefront(0, -120, 0.95, "HAROLD'S", false, 9200);
      grandpa(0, 230, 0.9, { f: 1, age: 1, mood: 'sly', blink: blink(t) });
      if (t > wh) sfx("HAROLD'S", 540, 1680, 130, pop(t, wh, 0.18), 'yellow', -0.06);
      if (t > wH) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('= GRANDPA', 540, 1800, 90, eo(pop(t, wH, 0.18)), -0.04, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wh, 'ding', { gain: 0.8 }); cue(wH, 'stamp'); }

  { const st = cut(3), wH = at('Hawaiian,', 3), wN = at('ham,', 3), wP = at('pineapple.', 3);
    add('S04', st, 'order ticket HAWAIIAN NO HAM EXTRA PINEAPPLE', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ paper: 0.92, pink: 0.1 }, { pink: 0.1 });
      ticket(0, -80, 1.1, ['HAWAIIAN', 'NO HAM', 'EXTRA PINEAPPLE'], 9300);
      if (t > wP) sfx('*', 320, 180, 160, pop(t, wP, 0.18), 'pink', -0.2);
      if (t > wH) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('ONE ORDER', 540, 1680, 110, eo(pop(t, wH, 0.18)), -0.06, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wH, 'stamp'); cue(wN, 'tock', { gain: 0.4 }); cue(wP, 'ding', { gain: 0.7 }); }

  { const st = cut(4), wt = at('this.', 4);
    add('S05', st, 'Tony behind counter with ??? bubble', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -345, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.1 }, { yellow: 0.1 });
      rect(-520, 100, 1040, 200, { fill: { paper: 1 }, line: 6, seed: 9400 });
      rect(-520, 80, 1040, 30, { fill: { yellow: 1 }, line: 5, seed: 9401 });
      chef(0, 20, 1.0, 0, 9410);
      bubble('???', 540, 1680, 110, pop(t, wt - 0.3, 0.2), 0, 20);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wt, 'pop', { gain: 0.6 }); }

  { const st = cut(5), wm = at('made', 5);
    add('S06', st, 'Tony making pizza, sweat flying, chaos', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -345, 1.1], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.1 });
      rect(-520, 160, 1040, 200, { fill: { paper: 1 }, line: 6, seed: 9500 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + t * 3;
        const px = Math.cos(a) * 320, py = Math.sin(a) * 140 - 40;
        rect(px - 24, py - 6, 48, 12, { fill: { blue: 0.9 }, line: 3, seed: 9510 + i });
      }
      chef(0, 60, 1.0, t - st, 9520);
      wholePizza(220, 60, 0.6, 9530);
      if (t > wm) sfx('CHAOS', 540, 1680, 120, pop(t, wm, 0.18), 'yellow', -0.08);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wm, 'ding', { gain: 0.6 }); }

  { const st = cut(6), wf = at('fine.', 6);
    add('S07', st, 'grandpa tasting, flat face, fine bubble', (lt, d, t) => {
      camLerp([0, -380, 1.1], [0, -385, 1.2], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      grandpa(-40, 120, 1.1, { f: 1, age: 1, mood: 'neutral', blink: blink(t) });
      pizzaSlice(180, 60, 0.55, -0.3, 9600);
      bubble('fine.', 540, 1680, 80, pop(t, wf - 0.3, 0.2), -40, 60);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wf, 'tock', { gain: 0.5 }); }

  { const st = cut(7), wc = at('closed', 7), ww = at('weeks.', 7);
    add('S08', st, 'CLOSED sign slamming, 2 WEEKS stamp, calendar pages flying', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -345, 1.1], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.14 }, { pink: 0.1 });
      rect(-180, -300, 360, 540, { fill: { blue: 0.6 }, line: 7, seed: 9700 });
      const sw = Math.sin((t - wc) * 10) * 0.2 * Math.max(0, 1 - (t - wc));
      closedSign(0, -100, 1.0, sw, 9710);
      for (let i = 0; i < 6; i++) {
        const kp = clamp((t - ww) / 0.4);
        if (kp <= 0) break;
        const a = (i / 6) * Math.PI * 2 + t * 2;
        const r = 260 * kp;
        rect(Math.cos(a) * r - 30, Math.sin(a) * r + 100, 60, 80, { fill: { paper: 1 }, line: 4, seed: 9720 + i });
      }
      if (t > ww) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('2 WEEKS', 540, 1680, 120, eo(pop(t, ww, 0.18)), -0.08, 'yellow'); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wc, 'slam', { gain: 0.9 }); cue(ww, 'stamp'); }

  { const st = cut(8), wh = at("Harold's.", 8);
    add('S09', st, "reopen; HAROLD'S banner unfurls + confetti", (lt, d, t) => {
      camLerp([0, -300, 1.0], [0, -305, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.14 }, { yellow: 0.1 });
      storefront(0, -140, 0.95, "HAROLD'S", false, 9800);
      const k = clamp((t - st) / 0.5);
      rect(-320 * k, 60, 640 * k, 80, { fill: { pink: 1 }, line: 5, seed: 9810 });
      if (k > 0.5) text('GRAND REOPENING', 0, 110, 48, { col: 'paper' });
      confetti(0, 100, (t - wh) * 1.2, 9820);
      if (t > wh) sfx("HAROLD'S", 540, 1680, 120, pop(t, wh, 0.18), 'yellow', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wh, 'ding', { gain: 0.8 }); }

  { const st = cut(9), wo = at('one', 9), wg = at("Grandpa's.", 9);
    add('S10', st, 'menu board with ONE pizza, GRANDPAS tag', (lt, d, t) => {
      camLerp([0, -340, 1.05], [0, -345, 1.14], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      menuBoard(0, -40, 1.0, 9900);
      wholePizza(-250, 280, 0.45, 9910);
      if (t > wo) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('ONE PIZZA', 540, 1680, 120, eo(pop(t, wo, 0.18)), -0.06, 'pink'); }
      if (t > wg) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp("GRANDPA'S", 540, 1800, 90, eo(pop(t, wg, 0.18)), -0.04, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wo, 'stamp'); cue(wg, 'stamp'); }

  { const st = cut(10), wb = at('back.', 10);
    add('S11', st, 'empty storefront at dusk, grandpa walking away', (lt, d, t) => {
      camLerp([0, -300, 1.0], [-40, -305, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.7, blue: 0.3 }, { blue: 0.15 });
      storefront(80, -120, 0.9, "HAROLD'S", false, 10000);
      const k = clamp((t - st) / Math.max(0.1, L(10) + Le(10) - st));
      const gs = lerp(0.9, 0.35, k), gx = lerp(-300, -520, k), gy = lerp(220, 180, k);
      grandpa(gx, gy, gs, { f: -1, age: 1, mood: 'neutral', blink: blink(t) });
      if (t > wb) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('NEVER BACK', 540, 1680, 120, eo(pop(t, wb, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wb, 'stamp'); }

  return { shots, cues: CUES };
}
