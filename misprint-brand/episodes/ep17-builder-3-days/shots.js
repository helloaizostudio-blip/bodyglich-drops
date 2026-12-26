// MISPRINT Ep 17: "Builder said 3 days". Shot 1 is a full-bleed AI-gen image; shots 2-6 are canvas.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK, shape, ellipse, rect, curve, text } from './core/riso.js';
import * as S from './core/sets.js';

const HERO = new Image();
HERO.src = 'data/hero.png';
const heroReady = new Promise((res) => { HERO.onload = () => res(); HERO.onerror = () => res(); });
window.__heroReady = heroReady;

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

// Shot 2: calendar page with "MONDAY — install cabinets" circled in red
function cabinetCalendar(x, y, s, seed = 9100) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-360, -260, 720, 520, { fill: { paper: 1 }, line: 8, seed });
  rect(-360, -260, 720, 110, { fill: { pink: 1 }, line: 5, seed: seed + 1 });
  text('MAY', 0, -205, 110, { col: 'paper' });
  // grid
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    rect(-280 + c * 120, -100 + r * 120, 110, 110, { fill: { paper: 1, yellow: 0.03 }, line: 2, seed: seed + 100 + r * 5 + c });
    ctx.font = '600 32px Inter'; ctx.fillStyle = '#555'; ctx.textAlign = 'left';
    ctx.fillText(String(1 + r * 5 + c), -270 + c * 120, -70 + r * 120);
  }
  // highlight Monday
  ctx.save();
  ctx.translate(-220, 20);
  ctx.strokeStyle = '#d02020'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 0, 70, 50, -0.1, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 75, 55, 0.05, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 80, 60, -0.15, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  text('INSTALL CABINETS', 0, 220, 48, { col: 'line' });
  ctx.restore();
}

// Shot 3: dripping bucket overflowing, mushrooms growing
function mushroomBucket(x, y, s, t, seed = 7400) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // ceiling edge
  rect(-500, -520, 1000, 60, { fill: { line: 0.4 }, line: 4, seed });
  // drip stream
  const drips = 6;
  for (let i = 0; i < drips; i++) {
    const off = (t * 300 + i * 90) % 480;
    ellipse(0, -460 + off, 10, 18, { fill: { blue: 0.9 }, line: 3, seed: seed + 10 + i });
  }
  // bucket
  shape([[-180, 0], [180, 0], [210, 250], [-210, 250]], { fill: { line: 0.15, paper: 0.7 }, line: 7, seed: seed + 20 });
  // overflowing water
  shape([[-180, -10], [180, -10], [200, 30], [230, 20], [240, 80], [-240, 80], [-230, 20], [-200, 30]],
    { fill: { blue: 0.7, paper: 0.3 }, line: 5, seed: seed + 30 });
  // floor puddle
  ellipse(0, 320, 420, 90, { fill: { blue: 0.6, paper: 0.3 }, line: 4, seed: seed + 40 });
  // six mushrooms in the puddle
  const positions = [[-260, 280], [-140, 320], [-20, 300], [100, 320], [220, 290], [310, 320]];
  positions.forEach((p, i) => {
    ctx.save(); ctx.translate(p[0], p[1]);
    // stem
    rect(-18, -10, 36, 50, { fill: { paper: 1, yellow: 0.1 }, line: 3, seed: seed + 60 + i });
    // cap
    shape([[-50, -10], [50, -10], [40, -45], [-40, -45]], { fill: { pink: 1, line: 0.1 }, line: 4, seed: seed + 70 + i });
    // spots
    ellipse(-20, -30, 7, 5, { fill: { paper: 1 }, line: 0, seed: seed + 80 + i });
    ellipse(15, -35, 7, 5, { fill: { paper: 1 }, line: 0, seed: seed + 82 + i });
    ctx.restore();
  });
  ctx.restore();
}

// Shot 4: builder receives parcel, delivery label shows his name at Steve's address
function builderParcel(x, y, s, seed = 7500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // doorframe
  shape([[-350, -500], [350, -500], [340, 350], [-340, 350]], { fill: { paper: 0.9, yellow: 0.1 }, line: 7, seed });
  // builder head
  ellipse(0, -200, 110, 125, { fill: { paper: 1, yellow: 0.25 }, line: 6, seed: seed + 10 });
  ellipse(-35, -210, 9, 7, { fill: { line: 1 }, line: 0, seed: seed + 11 });
  ellipse(35, -210, 9, 7, { fill: { line: 1 }, line: 0, seed: seed + 12 });
  curve([[-25, -170], [0, -155], [25, -170]], 4, { seed: seed + 13 });
  // flat cap
  shape([[-120, -275], [120, -275], [140, -240], [-140, -240]], { fill: { line: 0.7, blue: 0.2 }, line: 5, seed: seed + 20 });
  rect(-170, -250, 340, 22, { fill: { line: 0.7, blue: 0.2 }, line: 4, seed: seed + 21 });
  // flannel body
  shape([[-170, -80], [170, -80], [200, 180], [-200, 180]], { fill: { pink: 0.5, yellow: 0.2 }, line: 6, seed: seed + 30 });
  // flannel plaid
  for (let i = -170; i < 200; i += 40) rect(i, -80, 4, 260, { fill: { line: 0.3 }, line: 0, seed: seed + 40 });
  for (let j = -60; j < 160; j += 40) rect(-200, j, 400, 4, { fill: { line: 0.3 }, line: 0, seed: seed + 50 });
  // arms holding parcel
  shape([[-80, -20], [80, -20], [90, 30], [-90, 30]], { fill: { pink: 0.5, yellow: 0.2 }, line: 6, seed: seed + 60 });
  // parcel
  rect(-150, 20, 300, 180, { fill: { paper: 0.9, yellow: 0.3 }, line: 7, seed: seed + 70 });
  // label on parcel
  rect(-120, 50, 240, 120, { fill: { paper: 1 }, line: 5, seed: seed + 80 });
  ctx.save(); ctx.translate(0, 110);
  ctx.font = '700 36px Inter'; ctx.fillStyle = '#111'; ctx.textAlign = 'center';
  ctx.fillText('DAVE THE BUILDER', 0, -30);
  ctx.font = '600 24px Inter'; ctx.fillStyle = '#555';
  ctx.fillText("c/o STEVE'S KITCHEN", 0, 5);
  ctx.fillText('14 Oak Lane', 0, 35);
  ctx.restore();
  ctx.restore();
}

// Shot 5: Steve microwaving Pot Noodle on toilet cistern in bathroom
function bathroomMicrowave(x, y, s, seed = 7700) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // tile wall
  rect(-400, -400, 800, 500, { fill: { blue: 0.15, paper: 0.7 }, line: 6, seed });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
    rect(-400 + c * 100, -400 + r * 100, 98, 98, { fill: 0, line: 2, seed: seed + 10 + r * 8 + c });
  }
  // toilet
  shape([[-180, 100], [180, 100], [200, 300], [-200, 300]], { fill: { paper: 1, line: 0.05 }, line: 7, seed: seed + 100 });
  rect(-150, 20, 300, 90, { fill: { paper: 1 }, line: 6, seed: seed + 110 }); // cistern
  // microwave on cistern
  rect(-130, -60, 260, 100, { fill: { line: 0.25, blue: 0.1 }, line: 6, seed: seed + 120 });
  rect(-115, -50, 180, 80, { fill: { blue: 0.5, paper: 0.3 }, line: 3, seed: seed + 121 });
  // Pot Noodle inside - round container
  ellipse(-25, -10, 50, 40, { fill: { pink: 0.8 }, line: 4, seed: seed + 130 });
  // microwave glow swirls
  for (let i = 0; i < 4; i++) curve([[-90, -30 + i * 10], [-50, -45 + i * 10], [-10, -30 + i * 10], [30, -40 + i * 10]], 2, { seed: seed + 140 + i });
  // control panel
  rect(75, -50, 50, 80, { fill: { paper: 0.9 }, line: 3, seed: seed + 150 });
  for (let i = 0; i < 4; i++) ellipse(100, -35 + i * 20, 6, 6, { fill: { line: 0.5 }, line: 0, seed: seed + 160 + i });
  // Steve cowering next to the toilet
  ellipse(-320, 50, 50, 60, { fill: { paper: 1, yellow: 0.2 }, line: 5, seed: seed + 200 });
  ellipse(-335, 45, 5, 4, { fill: { line: 1 }, line: 0, seed: seed + 201 });
  ellipse(-305, 45, 5, 4, { fill: { line: 1 }, line: 0, seed: seed + 202 });
  // sad mouth
  curve([[-335, 70], [-320, 60], [-305, 70]], 3, { seed: seed + 203 });
  // body
  shape([[-350, 100], [-290, 100], [-280, 220], [-360, 220]], { fill: { pink: 0.4, blue: 0.2 }, line: 5, seed: seed + 210 });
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
    cue(Wd('days.', 0), 'stamp', { gain: 1.0 }); }

  { const st = cut(1);
    add('S02', st, 'calendar page MAY with Monday circled red', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.1 }, { pink: 0.08 });
      cabinetCalendar(0, -150, 1.0);
      if (lt > 0.2) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('"MONDAY"', 540, 1700, 160, pop(lt, 0.2, 0.18), 'yellow', -0.08); }
    });
    cue(st, 'ding', { gain: 0.7 });
    cue(Wd('May.', 1), 'stamp', { gain: 0.9 }); }

  { const st = cut(2);
    add('S03', st, 'bucket overflowing, six mushrooms growing', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.08 }, { blue: 0.08 });
      mushroomBucket(0, -80, 1.1, lt);
      if (lt > 0.1) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('6 MUSHROOMS', 540, 1700, 180, pop(lt, 0.1, 0.18), 'yellow', -0.08); }
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('kitchen.', 2), 'stamp', { gain: 0.9 }); }

  { const st = cut(3);
    add('S04', st, 'builder receives parcel addressed to him at Steve\u2019s kitchen', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.12 }, { yellow: 0.08 });
      builderParcel(0, 20, 1.15);
      const wMov = Wd('in.', 3), wPos = Wd('now.', 4);
      if (t > wMov && t < wMov + 1.1) sfx('MOVED IN', 540, 540, 110, pop(t, wMov, 0.15), 'pink', 0.06);
      if (t > wPos && t < wPos + 1.3) sfx("HIS POST", 540, 680, 120, pop(t, wPos, 0.15), 'blue', -0.05);
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('in.', 3), 'tock');
    cue(Wd('now.', 4), 'ding', { gain: 0.8 }); }

  { const st = cut(5);
    add('S05', st, 'Steve microwaving Pot Noodle on the toilet cistern', (lt, d, t) => {
      camLerp([0, -400, 1.0], [0, -402, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.12 }, { pink: 0.08 });
      bathroomMicrowave(0, -50, 1.2);
      const wBath = Wd('bathroom.', 5);
      if (t > wBath) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('IN THE BATHROOM', 540, 1700, 140, pop(t, wBath, 0.15), 'yellow', -0.1); }
    });
    cue(st, 'whoosh', { gain: 0.5 });
    cue(Wd('bathroom.', 5), 'stamp', { gain: 1.0 }); }

  { const st = cut(6);
    add('S06', st, 'title slam: WHAT\u2019S YOUR BUILDER HORROR?', (lt, d, t) => {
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
      ctx.font = `900 ${110}px Inter`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = INK.line;
      ctx.fillStyle = INK.paper;
      const scK = eob(k);
      ctx.scale(scK, scK);
      ctx.strokeText("WHAT'S YOUR", 0, -210);
      ctx.fillText("WHAT'S YOUR", 0, -210);
      ctx.strokeText('BUILDER', 0, -70);
      ctx.fillText('BUILDER', 0, -70);
      ctx.strokeText('HORROR', 0, 70);
      ctx.fillText('HORROR', 0, 70);
      ctx.strokeText('STORY?', 0, 220);
      ctx.fillText('STORY?', 0, 220);
      ctx.restore();
    });
    cue(st, 'stamp', { gain: 1.0 });
    cue(Wd('story?', 6), 'ding', { gain: 0.9 }); }

  return { shots, cues: CUES };
}
