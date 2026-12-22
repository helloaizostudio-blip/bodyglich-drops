// MISPRINT Ep 12: "Grandpa has been in a post office queue for 11 years".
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

/** envelope */
function envelope(x, y, s = 1, seed = 8000, open = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-220, -140, 440, 280, { fill: { paper: 1 }, line: 5, seed });
  if (open <= 0) {
    curve([[-220, -140], [0, 20], [220, -140]], 5, { seed: seed + 1 });
  } else {
    const k = eob(clamp(open));
    shape([[-220, -140], [0, lerp(20, -260, k)], [220, -140]], { fill: { yellow: 0.35 }, line: 4, seed: seed + 1 });
  }
  ctx.restore();
}
/** a long queue of ghost people stretching into distance */
function queueLine(t, count = 18) {
  for (let i = 0; i < count; i++) {
    const f = i / count;
    const s = lerp(1.0, 0.18, f);
    const px = lerp(-120, 760, f) + Math.sin(i * 1.3) * 18;
    const py = lerp(220, -520, f);
    ctx.save(); ctx.translate(px, py); ctx.scale(s, s);
    ghost(0, 0, 1.0, { f: (i % 2 === 0) ? 1 : -1 });
    ctx.restore();
  }
}
/** post office facade */
function postOffice(x, y, s, seed = 8200, label = 'POST OFFICE') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-600, -480, 1200, 580, { fill: { pink: 0.85, paper: 0.2 }, line: 7, seed });
  rect(-600, -550, 1200, 90, { fill: { yellow: 1 }, line: 6, seed: seed + 1 });
  text(label, 0, -505, 56, { col: 'line', normal: true });
  rect(-480, -360, 220, 240, { fill: { blue: 0.5 }, line: 5, seed: seed + 2 });
  rect(-200, -360, 220, 240, { fill: { blue: 0.5 }, line: 5, seed: seed + 3 });
  rect(80, -360, 220, 240, { fill: { blue: 0.5 }, line: 5, seed: seed + 4 });
  rect(-140, -80, 280, 180, { fill: { line: 0.85 }, line: 5, seed: seed + 5 });
  ctx.restore();
}
/** tour guide with raised arm */
function tourGuide(x, y, s, seed = 8300) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, -140, 60, 70, { fill: { paper: 1, yellow: 0.3 }, line: 5, seed });
  rect(-14, -150, 28, 14, { fill: { blue: 1 }, line: 3, seed: seed + 1 });
  rect(-50, -82, 100, 150, { fill: { yellow: 1 }, line: 4, seed: seed + 2 });
  curve([[40, -40], [160, -220]], 10, { seed: seed + 3 });
  ctx.restore();
}
/** camera / phone silhouette (tourist) */
function tourist(x, y, s, seed = 8400, col = 'blue') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, -110, 48, 56, { fill: { paper: 1 }, line: 4, seed });
  rect(-40, -62, 80, 120, { fill: { [col]: 1 }, line: 4, seed: seed + 1 });
  rect(-26, -140, 52, 34, { fill: { line: 0.85 }, line: 3, seed: seed + 2 });
  ellipse(0, -126, 14, 14, { fill: { blue: 1 }, line: 2, seed: seed + 3 });
  ctx.restore();
}
/** ticket (with big number) */
function ticket(x, y, s, num = '4782', seed = 8500) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-260, -170, 520, 340, { fill: { paper: 1 }, line: 7, seed });
  rect(-260, -170, 520, 60, { fill: { pink: 1 }, line: 5, seed: seed + 1 });
  text('NOW SERVING', 0, -130, 36, { col: 'paper' });
  text(num, 0, 70, 240, { col: 'line' });
  for (let i = -220; i <= 220; i += 40) ellipse(i, 170, 10, 10, { fill: { paper: 1 }, line: 2, seed: seed + 10 + i });
  ctx.restore();
}
/** overhead display (red LED look) */
function display(x, y, s, label, num, seed = 8600) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-440, -160, 880, 300, { fill: { line: 0.88 }, line: 6, seed });
  rect(-420, -140, 860, 260, { fill: { pink: 0.85 }, line: 0, seed: seed + 1 });
  text(label, 0, -70, 44, { col: 'paper' });
  text(num, 0, 70, 180, { col: 'yellow' });
  ctx.restore();
}
/** plaque */
function plaque(x, y, s, line1, line2, seed = 8700) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-340, -180, 680, 360, { fill: { yellow: 1, pink: 0.2 }, line: 8, seed });
  rect(-320, -160, 640, 320, { fill: {}, line: 4, seed: seed + 1 });
  text(line1, 0, -50, 60, { col: 'line', normal: true });
  text(line2, 0, 60, 48, { col: 'line', normal: true });
  for (let i = 0; i < 4; i++) {
    const cx = i < 2 ? -300 : 300, cy = i % 2 === 0 ? -140 : 140;
    ellipse(cx, cy, 14, 14, { fill: { line: 0.85 }, line: 2, seed: seed + 10 + i });
  }
  ctx.restore();
}
/** rubble pile */
function rubble(x, y, s, seed = 8800) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 10; i++) {
    const rx = (i - 5) * 60 + Math.sin(i * 1.7) * 20;
    const ry = -Math.abs((i - 5)) * 18 + 20;
    const sz = 40 + (i % 3) * 20;
    rect(rx - sz / 2, ry - sz / 2, sz, sz, { fill: { line: 0.4, paper: 0.3 }, line: 3, seed: seed + i });
  }
  ctx.restore();
}
/** stool */
function stool(x, y, s, seed = 8900) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-50, -16, 100, 20, { fill: { pink: 1 }, line: 3, seed });
  rect(-46, 4, 10, 56, { fill: { line: 0.85 }, line: 2, seed: seed + 1 });
  rect(36, 4, 10, 56, { fill: { line: 0.85 }, line: 2, seed: seed + 2 });
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));

  // L0 HOOK — grandpa in a massive queue, tourists, tour guide, "11 YEARS" slam
  { const st = cut(0), w11 = at('11', 0);
    add('S01', st, 'HOOK: grandpa on stool in a huge queue; tourists; 11 YEARS slam', (lt, d, t) => {
      camLerp([0, -360, 1.05], [-20, -360, 1.12], eio(clamp(lt / d)));
      wall({ paper: 0.85, pink: 0.12 }, { pink: 0.1 });
      postOffice(-420, -120, 0.9, 9000, 'POST OFFICE');
      queueLine(t, 18);
      stool(-320, 240, 1.4, 9050);
      grandpa(-320, 120, 1.1, { f: 1, age: 1, mood: 'patient', blink: blink(t) });
      tourGuide(80, 200, 1.0, 9060);
      tourist(220, 220, 0.8, 9070, 'blue');
      tourist(340, 220, 0.75, 9080, 'yellow');
      tourist(460, 220, 0.7, 9090, 'pink');
      if (t > w11) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('11 YEARS', 540, 240, 190, pop(t, w11, 0.15), 'yellow', -0.09); }
    });
    cue(0.02, 'whoosh', { gain: 0.6 }); cue(w11, 'stamp', { gain: 1.0 }); }

  // L1 — tourist attraction (through a bus window)
  { const st = cut(1), wt = at('tourist', 1);
    add('S02', st, 'tour bus window; tourists wave; grandpa framed like a statue', (lt, d, t) => {
      camLerp([0, -340, 1.0], [10, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.85, blue: 0.1 }, { blue: 0.1 });
      rect(-620, -220, 1240, 60, { fill: { yellow: 1 }, line: 5, seed: 9100 });
      text('TOUR BUS', 0, -185, 36, { col: 'line', normal: true });
      rect(-620, -160, 1240, 500, { fill: { blue: 0.18 }, line: 6, seed: 9101 });
      for (let i = 0; i < 4; i++) {
        rect(-560 + i * 300, -140, 240, 260, { fill: { paper: 0.8 }, line: 5, seed: 9110 + i });
      }
      tourist(-440, 10, 0.9, 9120, 'pink');
      tourist(-140, 10, 0.9, 9121, 'yellow');
      tourist(160, 10, 0.9, 9122, 'blue');
      tourist(460, 10, 0.9, 9123, 'pink');
      grandpa(-100, 220, 0.9, { f: 1, age: 1, mood: 'patient', blink: blink(t) });
      stool(-100, 320, 1.1, 9130);
      if (t > wt) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('TOURIST ATTRACTION', 540, 1700, 72, eo(pop(t, wt, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wt, 'stamp'); }

  // L2 — 2015 flashback, younger grandpa with one letter
  { const st = cut(2), w15 = at('2015', 2);
    add('S03', st, 'flashback: younger grandpa walks up with one envelope; 2015 stamp', (lt, d, t) => {
      camLerp([0, -340, 1.0], [-10, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.1 }, { yellow: 0.1 });
      postOffice(80, -80, 0.85, 9200);
      grandpa(-320, 180, 1.0, { f: 1, age: 1, mood: 'happy', blink: blink(t) });
      envelope(-200, 140, 0.45, 9220);
      if (t > w15) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('2015', 540, 1700, 160, eo(pop(t, w15, 0.15)), -0.1, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(w15, 'stamp'); }

  // L3 — ticket 4,782
  { const st = cut(3), wn = at('4,782.', 3);
    add('S04', st, 'close-up: ticket spits out 4782; pink stamp', (lt, d, t) => {
      camLerp([0, -400, 1.25], [0, -400, 1.35], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.08 }, { blue: 0.08 });
      rect(-60, -520, 120, 220, { fill: { line: 0.85 }, line: 5, seed: 9300 });
      rect(-80, -320, 160, 20, { fill: { yellow: 1 }, line: 4, seed: 9301 });
      const k = clamp((t - st) / 0.5);
      ctx.save(); ctx.translate(0, lerp(-280, 60, eob(k))); ticket(0, 0, 1.0, '4782', 9310); ctx.restore();
      if (t > wn) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('#4,782', 540, 1700, 150, pop(t, wn, 0.15), 'pink', -0.08); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(st + 0.2, 'tock', { gain: 0.6 }); cue(wn, 'stamp'); }

  // L4 — display NOW SERVING 4780
  { const st = cut(4), w80 = at('4,780.', 4);
    add('S05', st, 'overhead display NOW SERVING 4780; grandpa staring up', (lt, d, t) => {
      camLerp([0, -360, 1.0], [0, -358, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.1 }, { pink: 0.1 });
      display(0, -300, 1.0, 'NOW SERVING', '4780', 9400);
      grandpa(0, 220, 1.0, { f: 1, age: 1, mood: 'patient', blink: blink(t) });
      if (t > w80) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('STILL #4,780', 540, 1700, 110, pop(t, w80, 0.15), 'yellow', -0.08); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(w80, 'ding', { gain: 0.8 }); }

  // L5 — building moved twice (split frame)
  { const st = cut(5), wt = at('twice.', 5);
    add('S06', st, 'split: old building demolished | new building built; MOVED TWICE', (lt, d, t) => {
      camLerp([0, -340, 1.0], [0, -342, 1.06], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.1 }, { blue: 0.1 });
      curve([[0, -500], [0, 360]], 4, { seed: 9500 });
      ctx.save(); ctx.translate(-300, 0); ctx.scale(0.55, 0.55);
      postOffice(0, -80, 1.0, 9510, 'OLD POST');
      rubble(0, 260, 1.4, 9520);
      ctx.restore();
      ctx.save(); ctx.translate(300, 0); ctx.scale(0.55, 0.55);
      postOffice(0, -80, 1.0, 9530, 'NEW POST');
      ctx.restore();
      shape([[-70, -200], [70, -200], [70, -240], [150, -160], [70, -80], [70, -120], [-70, -120]], { fill: { yellow: 1 }, line: 5, seed: 9540 });
      if (t > wt) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('MOVED TWICE', 540, 1700, 120, eo(pop(t, wt, 0.15)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wt, 'stamp'); }

  // L6 — he moved with it
  { const st = cut(6), wm = at('moved', 6);
    add('S07', st, 'grandpa shuffles through rubble into new building, stool + letter', (lt, d, t) => {
      camLerp([-40, -340, 1.0], [40, -342, 1.08], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.1 }, { yellow: 0.1 });
      postOffice(260, -100, 0.8, 9600, 'NEW POST');
      rubble(-260, 260, 1.2, 9610);
      const walk = clamp((t - st) / (d - 0.05));
      const gx = lerp(-460, 60, eo(walk));
      grandpa(gx, 180, 1.0, { f: 1, age: 1, mood: 'patient', walk: walk, blink: blink(t) });
      envelope(gx + 90, 150, 0.35, 9620);
      stool(gx - 20, 280, 1.0, 9630);
      if (t > wm) sfx('STILL IN LINE', 540, 1700, 100, pop(t, wm, 0.18), 'pink', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wm, 'pop', { gain: 0.6 }); }

  // L7 — there's a plaque
  { const st = cut(7), wp = at('plaque.', 7);
    add('S08', st, 'close-up: shiny bronze plaque on wall', (lt, d, t) => {
      camLerp([0, -400, 1.2], [0, -398, 1.3], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.1 }, { pink: 0.1 });
      const k = clamp((t - st) / 0.35);
      ctx.save(); ctx.translate(0, lerp(-120, -40, eob(k))); ctx.scale(eob(k) * 0.9 + 0.1, eob(k) * 0.9 + 0.1);
      plaque(0, 0, 1.1, 'A PLAQUE', '— city of ──', 9700);
      ctx.restore();
      if (t > wp) sfx('PLAQUE', 540, 1700, 140, pop(t, wp, 0.18), 'yellow', -0.08);
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wp, 'ding', { gain: 0.8 }); }

  // L8 — plaque text: "he was here first"
  { const st = cut(8), wf = at('first."', 8);
    add('S09', st, 'plaque zoom: "HE WAS HERE FIRST — 2015"', (lt, d, t) => {
      camLerp([0, -400, 1.5], [0, -398, 1.6], eio(clamp(lt / d)));
      wall({ paper: 0.9, blue: 0.1 }, { blue: 0.1 });
      plaque(0, -40, 1.25, '"HE WAS HERE', 'FIRST — 2015"', 9800);
      if (t > wf) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('HERE FIRST', 540, 1700, 110, eo(pop(t, wf, 0.18)), -0.08, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wf, 'stamp'); }

  // L9 — envelope addressed TO: THE COUNCIL
  { const st = cut(9), wc = at('council.', 9);
    add('S10', st, 'close-up envelope: TO: THE COUNCIL', (lt, d, t) => {
      camLerp([0, -400, 1.3], [0, -398, 1.4], eio(clamp(lt / d)));
      wall({ paper: 0.9, yellow: 0.1 }, { yellow: 0.1 });
      envelope(0, -20, 1.6, 9900);
      text('TO:', -220, -40, 44, { col: 'line', normal: true });
      text('THE COUNCIL', 0, 40, 60, { col: 'line' });
      if (t > wc) sfx('TO: THE COUNCIL', 540, 1700, 90, pop(t, wc, 0.18), 'pink', -0.06);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wc, 'tock', { gain: 0.6 }); }

  // L10 — punchline: letter unfolds "COMPLAINT ABOUT THE QUEUE"
  { const st = cut(10), wq = at('queue.', 10);
    add('S11', st, 'letter unfolds: I AM WRITING TO COMPLAIN ABOUT THE QUEUE', (lt, d, t) => {
      camLerp([0, -380, 1.15], [0, -380, 1.25], eio(clamp(lt / d)));
      wall({ paper: 0.9, pink: 0.12 }, { pink: 0.12 });
      const k = clamp((t - st) / 0.4);
      ctx.save(); ctx.translate(0, lerp(260, -40, eob(k))); ctx.scale(eob(k) * 0.7 + 0.3, eob(k) * 0.7 + 0.3);
      rect(-320, -220, 640, 460, { fill: { paper: 1 }, line: 7, seed: 9950 });
      rect(-320, -220, 640, 60, { fill: { pink: 1 }, line: 5, seed: 9951 });
      text('OFFICIAL COMPLAINT', 0, -180, 34, { col: 'paper' });
      text('"I AM WRITING', 0, -80, 46, { col: 'line', normal: true });
      text('TO COMPLAIN', 0, -10, 46, { col: 'line', normal: true });
      text('ABOUT', 0, 60, 46, { col: 'line', normal: true });
      text('THE QUEUE."', 0, 140, 56, { col: 'pink' });
      ctx.restore();
      if (t > wq) { ctx.setTransform(1, 0, 0, 1, 0, 0); sfx('!!', 540, 1700, 190, pop(t, wq, 0.14), 'yellow', -0.1); }
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(wq, 'stamp', { gain: 1.0 }); cue(wq + 0.25, 'ding', { gain: 0.5 }); }

  return { shots, cues: CUES };
}
