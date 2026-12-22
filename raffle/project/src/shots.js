// MISPRINT Ep 13: "My grandma has won the village raffle for 43 years".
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

/** a raffle ticket */
function ticket(x, y, s, label = '', glow = false, seed = 8000) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (glow) {
    for (let i = 0; i < 6; i++) ellipse(0, 0, 220 + i * 18, 110 + i * 10, { fill: { yellow: 0.08 }, line: 0, seed: seed + 50 + i });
  }
  rect(-180, -70, 360, 140, { fill: { yellow: glow ? 1 : 0.85, pink: glow ? 0.25 : 0.15 }, line: 6, seed });
  // perforation
  for (let i = -170; i < 180; i += 24) ellipse(i, 0, 6, 6, { fill: { line: 0.9 }, line: 0, seed: seed + 60 + i });
  text(label || 'RAFFLE', 0, 8, 54, { col: 'line' });
  ctx.restore();
}
/** losing ticket with X */
function losing(x, y, s, seed = 8100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-120, -50, 240, 100, { fill: { paper: 0.85 }, line: 5, seed });
  curve([[-90, -30], [90, 30]], 8, { seed: seed + 1 });
  curve([[-90, 30], [90, -30]], 8, { seed: seed + 2 });
  ctx.restore();
}
/** a trophy */
function trophy(x, y, s, seed = 8200) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-80, 80, 160, 40, { fill: { line: 0.7 }, line: 4, seed });
  rect(-30, 40, 60, 40, { fill: { yellow: 1 }, line: 4, seed: seed + 1 });
  shape([[-100, -120], [100, -120], [80, 40], [-80, 40]], { fill: { yellow: 1, pink: 0.25 }, line: 5, seed: seed + 2 });
  shape([[-130, -120], [-180, -70], [-120, -40], [-100, -80]], { fill: { yellow: 0.85 }, line: 4, seed: seed + 3 });
  shape([[130, -120], [180, -70], [120, -40], [100, -80]], { fill: { yellow: 0.85 }, line: 4, seed: seed + 4 });
  ctx.restore();
}
/** a toaster */
function toaster(x, y, s, boom = 0, seed = 8300) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-120, -60, 240, 140, { fill: { pink: 0.85 }, line: 6, seed });
  rect(-80, -70, 50, 16, { fill: { line: 0.9 }, line: 3, seed: seed + 1 });
  rect(30, -70, 50, 16, { fill: { line: 0.9 }, line: 3, seed: seed + 2 });
  if (boom > 0) {
    for (let i = 0; i < 2; i++) {
      const tx = (i === 0 ? -55 : 55);
      rect(tx - 20, -70 - boom * 120, 40, 60, { fill: { yellow: 1, line: 0.3 }, line: 4, seed: seed + 10 + i });
    }
  }
  curve([[-20, 80], [-20, 160]], 5, { seed: seed + 20 });
  ctx.restore();
}
/** confetti burst */
function confetti(x, y, t, seed = 8400) {
  ctx.save(); ctx.translate(x, y);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + seed * 0.013;
    const r = 100 + ((i * 37) % 300) + t * 220;
    const px = Math.cos(a) * r, py = Math.sin(a) * r - t * 60;
    const col = (i % 3 === 0) ? 'yellow' : (i % 3 === 1 ? 'pink' : 'blue');
    rect(px, py, 18, 10, { fill: { [col]: 1 }, line: 2, seed: seed + i });
  }
  ctx.restore();
}
/** a goat head */
function goat(x, y, s, seed = 8500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 70, 90, { fill: { paper: 1 }, line: 5, seed });
  shape([[-40, -80], [-60, -140], [-20, -90]], { fill: { line: 0.6 }, line: 4, seed: seed + 1 });
  shape([[40, -80], [60, -140], [20, -90]], { fill: { line: 0.6 }, line: 4, seed: seed + 2 });
  ellipse(-25, -10, 10, 14, { fill: { line: 0.9 }, line: 2, seed: seed + 3 });
  ellipse(25, -10, 10, 14, { fill: { line: 0.9 }, line: 2, seed: seed + 4 });
  ellipse(0, 50, 30, 20, { fill: { pink: 0.3 }, line: 3, seed: seed + 5 });
  ctx.restore();
}
/** no-grandma sign (circle + diagonal) */
function banSign(x, y, s, seed = 8600) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 0, 180, 180, { fill: { paper: 1 }, line: 10, seed });
  ellipse(0, 0, 160, 160, { fill: {}, line: 8, seed: seed + 1 });
  text('GRANDMA', 0, 10, 42, { col: 'line' });
  ctx.save(); ctx.rotate(-Math.PI / 4);
  rect(-180, -16, 360, 32, { fill: { pink: 1 }, line: 5, seed: seed + 2 });
  ctx.restore();
  ctx.restore();
}
/** boarded up door / X */
function boarded(x, y, s, seed = 8700) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-220, -340, 440, 680, { fill: { blue: 0.5, line: 0.2 }, line: 7, seed });
  for (let i = -3; i <= 3; i++) {
    const r = (i % 2 === 0) ? -0.15 : 0.18;
    ctx.save(); ctx.rotate(r);
    rect(-250, i * 90, 500, 40, { fill: { yellow: 0.9 }, line: 4, seed: seed + 10 + i });
    ctx.restore();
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

  // L0 hook: grandma in village hall, trophy pile, glowing ticket, losing tickets everywhere
  { const st = cut(0), w43 = at('43', 0);
    add('S01', st, 'hook: payoff frame. Grandma centre w/ glowing ticket, trophy pile, losing tickets', (lt, d, t) => {
      camLerp([0, -300, 1.0], [0, -305, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.15 }, { yellow: 0.1 });
      // trophy pile behind
      for (let i = 0; i < 9; i++) {
        const tx = -300 + (i % 3) * 300;
        const ty = -500 + Math.floor(i / 3) * 180;
        trophy(tx, ty, 0.6 + (i % 2) * 0.12, 9000 + i * 7);
      }
      // losing tickets floor
      for (let i = 0; i < 12; i++) {
        const lx = -520 + (i * 93) % 1040;
        const ly = 200 + Math.floor(i / 4) * 50;
        const rot = ((i * 31) % 40 - 20) * 0.01;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
        losing(0, 0, 0.5, 9100 + i);
        ctx.restore();
      }
      grandma(0, 60, 1.05, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      ticket(140, -140, 0.9, 'WINNER', true, 9200);
      if (t > w43) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('43 YEARS. 43 WINS.', 540, 1760, 92, eo(pop(t, w43, 0.2)), 'yellow', -0.06); }
    });
    cue(0.05, 'pop', { gain: 0.7 }); cue(w43, 'stamp'); }

  // L1 big tally counter
  { const st = cut(1), w43a = at('43', 1);
    add('S02', st, 'split tally counter: 43 raffles | 43 wins', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.1 });
      rect(-520, -300, 1040, 10, { fill: { line: 0.8 }, line: 0, seed: 9300 });
      rect(-6, -600, 12, 900, { fill: { line: 0.8 }, line: 0, seed: 9301 });
      text('RAFFLES', -260, -420, 56, { col: 'line' });
      text('WINS', 260, -420, 56, { col: 'line' });
      const k = eob(pop(t, w43a, 0.3));
      text('43', -260, -200, 200 * k, { col: 'pink' });
      text('43', 260, -200, 200 * k, { col: 'yellow' });
      if (t > w43a + 0.3) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('ALL WINS', 540, 1760, 90, eo(pop(t, w43a + 0.3, 0.2)), 'pink', -0.05); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(w43a, 'stamp'); cue(at('wins.', 1), 'stamp'); }

  // L2 flashback 1983: young grandma, toaster, raffle ticket
  { const st = cut(2), w83 = at('1983', 2), wto = at('toaster.', 2);
    add('S03', st, 'flashback 1983: grandma w/ ticket, toaster on table', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.14 }, { blue: 0.1 });
      // table
      rect(-320, 240, 640, 20, { fill: { line: 0.8 }, line: 4, seed: 9400 });
      toaster(140, 170, 0.9, 0, 9410);
      grandma(-180, 60, 0.9, { f: 1, age: 0, mood: 'sly', blink: blink(t) });
      ticket(-180, -90, 0.6, '1983', false, 9420);
      if (t > w83) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('1983', 540, 1700, 110, eo(pop(t, w83, 0.18)), -0.07, 'pink'); }
      if (t > wto) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('TOASTER', 540, 1820, 80, eo(pop(t, wto, 0.18)), 'yellow'); }
    });
    cue(st, 'tock', { gain: 0.6 }); cue(w83, 'stamp'); cue(wto, 'pop'); }

  // L3 "She won." toaster held up like trophy, confetti
  { const st = cut(3), ww = at('won.', 3);
    add('S04', st, 'grandma hoists toaster overhead, confetti everywhere', (lt, d, t) => {
      camLerp([0, -380, 1.2], [0, -385, 1.3], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.18 }, { pink: 0.14 });
      confetti(0, -200, Math.max(0, t - st), 9500);
      grandma(0, 120, 1.15, { f: 1, age: 0, mood: 'happy', blink: blink(t) });
      toaster(0, -260, 0.85, 0.3 + Math.sin(t * 6) * 0.2, 9510);
      if (t > ww) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('SHE WON!', 540, 1740, 112, eo(pop(t, ww, 0.18)), 'yellow', -0.09); }
    });
    cue(st, 'whoosh'); cue(ww, 'ding', { gain: 0.8 }); cue(ww + 0.1, 'pop', { gain: 0.7 }); }

  // L4 everything: montage of random prizes
  { const st = cut(4), we = at('everything.', 4);
    add('S05', st, 'grandma surrounded by random prizes: goat, keys, jet ski, goldfish', (lt, d, t) => {
      camLerp([0, -340, 1.08], [0, -345, 1.16], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.12 }, { yellow: 0.08 });
      grandma(0, 80, 1.0, { f: 1, age: 1, mood: 'sly', blink: blink(t) });
      goat(-320, -60, 0.8, 9600);
      // car key
      rect(300, -140, 60, 18, { fill: { line: 0.9 }, line: 4, seed: 9610 });
      ellipse(350, -131, 38, 28, { fill: { yellow: 1 }, line: 4, seed: 9611 });
      // goldfish bowl
      ellipse(320, 160, 70, 80, { fill: { blue: 0.4 }, line: 4, seed: 9620 });
      shape([[300, 150], [340, 140], [360, 160], [340, 180], [300, 170]], { fill: { pink: 1 }, line: 3, seed: 9621 });
      // jet ski silhouette
      shape([[-380, 180], [-200, 160], [-180, 220], [-380, 230]], { fill: { blue: 0.8 }, line: 4, seed: 9630 });
      // holiday ticket
      ticket(-120, -280, 0.4, 'TRIP', false, 9640);
      if (t > we) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('EVERYTHING', 540, 1760, 100, eo(pop(t, we, 0.18)), 'pink', -0.06); }
    });
    cue(st, 'whoosh'); cue(we, 'stamp'); }

  // L5 2001 she won the raffle organiser
  { const st = cut(5), w01 = at('2001,', 5), wo = at('organiser.', 5);
    add('S06', st, '2001: grandma + bewildered organiser, pink heart sfx', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.15 }, { pink: 0.12 });
      grandma(-180, 100, 1.0, { f: 1, age: 1, mood: 'sly', blink: blink(t) });
      grandpa(200, 100, 1.0, { f: 1, age: 1, mood: 'shock', blink: blink(t, 0.5) });
      // label above organiser
      rect(80, -20, 240, 56, { fill: { paper: 1 }, line: 5, seed: 9700 });
      text('RAFFLE ORGANISER', 200, 10, 22, { col: 'line' });
      // heart
      shape([[0, -200], [-40, -240], [-80, -200], [-40, -140], [0, -100], [40, -140], [80, -200], [40, -240]], { fill: { pink: 1 }, line: 5, seed: 9710 });
      if (t > w01) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('2001', 540, 1700, 110, eo(pop(t, w01, 0.18)), -0.07, 'blue'); }
      if (t > wo) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('WON HIM TOO', 540, 1840, 74, eo(pop(t, wo, 0.18)), 'pink'); }
    });
    cue(st, 'whoosh'); cue(w01, 'stamp'); cue(wo, 'pop'); }

  // L6 married
  { const st = cut(6), wm = at('married.', 6);
    add('S07', st, 'wedding photo frame: grandma + organiser, confetti', (lt, d, t) => {
      camLerp([0, -340, 1.15], [0, -345, 1.22], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.12 }, { yellow: 0.08 });
      // frame
      rect(-380, -420, 760, 760, { fill: { yellow: 1 }, line: 10, seed: 9800 });
      rect(-340, -380, 680, 680, { fill: { paper: 1 }, line: 6, seed: 9801 });
      grandma(-120, 60, 0.95, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      grandpa(140, 60, 0.95, { f: 1, age: 1, mood: 'happy', blink: blink(t, 0.4) });
      // veil swoosh
      shape([[-180, -140], [-220, -340], [-80, -340], [-60, -180]], { fill: { paper: 1 }, line: 4, seed: 9810 });
      confetti(0, -40, Math.max(0, (t - st) * 0.5), 9820);
      if (t > wm) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('MARRIED', 540, 1760, 110, eo(pop(t, wm, 0.18)), 'pink', -0.06); }
    });
    cue(st, 'ding'); cue(wm, 'stamp'); }

  // L7 banned twice
  { const st = cut(7), wb = at('ban', 7), wt = at('twice.', 7);
    add('S08', st, 'village sign NO GRANDMA x2', (lt, d, t) => {
      camLerp([0, -340, 1.1], [0, -345, 1.18], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.14 }, { blue: 0.1 });
      // village sign post
      rect(-300, -420, 600, 150, { fill: { paper: 1 }, line: 8, seed: 9900 });
      text('VILLAGE OF HENBRIDGE', 0, -340, 36, { col: 'line' });
      rect(-16, -270, 32, 500, { fill: { line: 0.8 }, line: 0, seed: 9901 });
      banSign(-240, 140, 1.0, 9910);
      banSign(240, 140, 1.0, 9920);
      if (t > wb) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('BANNED x2', 540, 1760, 110, eo(pop(t, wb, 0.18)), 'pink', -0.07); }
    });
    cue(st, 'whoosh'); cue(wb, 'tock', { gain: 0.8 }); cue(wt, 'tock', { gain: 0.8 }); }

  // L8 two winning tickets with LIFT BAN
  { const st = cut(8), ww = at('won.', 8);
    add('S09', st, 'grandma holding two LIFT BAN tickets', (lt, d, t) => {
      camLerp([0, -380, 1.2], [0, -385, 1.28], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.08 });
      grandma(0, 160, 1.05, { f: 1, age: 1, mood: 'sly', blink: blink(t) });
      ticket(-220, -120, 0.75, 'LIFT BAN', true, 9950);
      ticket(220, -120, 0.75, 'LIFT BAN', true, 9960);
      if (t > ww) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('SHE WON. AGAIN.', 540, 1800, 86, eo(pop(t, ww, 0.18)), 'yellow', -0.06); }
    });
    cue(st, 'tock'); cue(ww, 'ding', { gain: 0.8 }); }

  // L9 lottery
  { const st = cut(9), wl = at('lottery.', 9);
    add('S10', st, 'close up lottery ticket big numbers, grandma smug', (lt, d, t) => {
      camLerp([0, -340, 1.15], [0, -345, 1.22], eio(clamp(lt / d)));
      wall({ paper: 0.85, yellow: 0.16 }, { yellow: 0.12 });
      // giant ticket
      rect(-420, -280, 840, 420, { fill: { yellow: 1, pink: 0.2 }, line: 8, seed: 11000 });
      text('LOTTERY', 0, -200, 72, { col: 'line' });
      text('07 14 21 28 35 43', 0, -40, 90, { col: 'pink' });
      grandma(0, 260, 0.85, { f: 1, age: 1, mood: 'sly', blink: blink(t) });
      if (t > wl) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('LOTTERY TOO', 540, 1780, 92, eo(pop(t, wl, 0.18)), 'pink', -0.05); }
    });
    cue(st, 'whoosh'); cue(wl, 'stamp'); }

  // L10 disbanded village
  { const st = cut(10), wd = at('disbanding.', 10);
    add('S11', st, 'village boarded up, grandma walking off with another trophy', (lt, d, t) => {
      camLerp([0, -340, 1.08], [0, -345, 1.15], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.18 }, { blue: 0.15 });
      // hall silhouette
      shape([[-520, 100], [-520, -200], [-440, -300], [440, -300], [520, -200], [520, 100]], { fill: { line: 0.4 }, line: 7, seed: 11100 });
      boarded(0, -60, 1.0, 11110);
      // sign
      rect(-240, 180, 480, 80, { fill: { paper: 1 }, line: 6, seed: 11120 });
      text('DISBANDED', 0, 220, 60, { col: 'pink' });
      grandma(380, 200, 0.75, { f: -1, age: 1, mood: 'happy', blink: blink(t) });
      trophy(460, 100, 0.5, 11130);
      if (t > wd) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('VILLAGE: DISBANDED', 540, 1780, 86, eo(pop(t, wd, 0.18)), 'yellow', -0.06); }
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wd, 'stamp'); }

  return { shots, cues: CUES };
}
