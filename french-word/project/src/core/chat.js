// Stylit ep 2: a riso "messages" phone (generic chat, no real-app branding) with photo bubbles made in Stylit.
import { ctx, clamp, lerp, eob } from './lib.js';
import { INK, shape, ellipse, rect, curve, inks, text, BOIL } from './riso.js';
import { grandpa, grandma } from './chars.js';

/** photo bubble contents: a portrait in an outfit, with a small "Stylit" tag */
function photo(cx, cy, w, h, who, outfit) {
  const p = new Path2D(); p.rect(cx - w / 2, cy - h / 2, w, h);
  ctx.save(); ctx.clip(p);
  inks(p, { paper: 1 }); inks(p, who === 'grandma' ? { blue: 0.25, yellow: 0.15 } : { yellow: 0.6, pink: 0.12 });
  const s = h / 520;
  if (who === 'grandma') grandma(cx, cy + h / 2 + 200 * s, s, { f: 1, age: 1, mood: 'happy', armR: [150, -30], bag: false, outfit });
  else grandpa(cx, cy + h / 2 + 260 * s, s, { f: 1, age: 1, mood: outfit === 'leather' ? 'sly' : 'proud', armR: [12, 10], outfit });
  ctx.restore();
  ctx.strokeStyle = INK.line; ctx.lineWidth = 5; ctx.stroke(p);
  rect(cx - w / 2 + 8, cy - h / 2 + 8, 86, 30, { fill: { pink: 1 }, line: 3, seed: 4010 });
  text('Stylit', cx - w / 2 + 51, cy - h / 2 + 24, 20, { col: 'paper', normal: true });
}

/** msgs: [{ me, kind: 'photo'|'text'|'typing', who, outfit, str, k }]  k = appear progress 0..1 (newest last) */
export function chatPhone(x, y, s = 1, msgs = [], o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0);
  shape([[-170, -330], [170, -330], [180, -310], [180, 320], [160, 340], [-160, 340], [-180, 320], [-180, -310]], { fill: { line: 1 }, line: 6, seed: 4100 });
  const scr = new Path2D(); scr.rect(-150, -290, 300, 600);
  ctx.save(); ctx.clip(scr);
  inks(scr, { paper: 1 });
  // messages stack upward from the bottom
  let yb = 270;
  const shown = msgs.filter((m) => (m.k ?? 1) > 0);
  for (let i = shown.length - 1; i >= 0; i--) {
    const m = shown[i], k = eob(clamp(m.k ?? 1)), sc = lerp(0.3, 1, k);
    const h = m.kind === 'photo' ? 230 : m.kind === 'typing' ? 50 : (m.str.length > 14 ? 92 : 56);
    const w = m.kind === 'photo' ? 180 : m.kind === 'typing' ? 90 : Math.min(250, (m.str.length > 14 ? 14 : m.str.length) * 15 + 46);
    const cx = m.me ? 140 - w / 2 : -140 + w / 2, cy = yb - h / 2;
    ctx.save(); ctx.translate(cx + (m.me ? w / 2 : -w / 2), cy + h / 2); ctx.scale(sc, sc); ctx.translate(-(cx + (m.me ? w / 2 : -w / 2)), -(cy + h / 2));
    if (m.kind === 'photo') { rect(cx - w / 2 - 6, cy - h / 2 - 6, w + 12, h + 12, { fill: m.me ? { blue: 1 } : { line: 0.15, blue: 0.15 }, line: 4, seed: 4110 + i }); photo(cx, cy, w, h, m.who, m.outfit); }
    else {
      rect(cx - w / 2, cy - h / 2, w, h, { fill: m.me ? { blue: 1 } : { blue: 0.18, yellow: 0.1 }, line: 4, seed: 4120 + i });
      if (m.kind === 'typing') for (let d = 0; d < 3; d++) ellipse(cx - 22 + d * 22, cy - ((Math.floor(BOIL) + d) % 3 === 0 ? 6 : 0), 7, 7, { fill: { line: 0.7 }, line: 0, seed: 4130 + d });
      else if (m.str.length > 14) { const sp = m.str.lastIndexOf(' ', 14); text(m.str.slice(0, sp), cx, cy - 18, 26, { col: m.me ? 'paper' : 'line', normal: true }); text(m.str.slice(sp + 1), cx, cy + 18, 26, { col: m.me ? 'paper' : 'line', normal: true }); }
      else text(m.str, cx, cy, 26, { col: m.me ? 'paper' : 'line', normal: true });
    }
    ctx.restore();
    yb -= h * sc + 22;
  }
  // header: contact name
  rect(-160, -300, 320, 86, { fill: { paper: 1, yellow: 0.25 }, line: 4, seed: 4140 });
  ellipse(-100, -254, 24, 24, { fill: { pink: 1 }, line: 4, seed: 4141 });
  text('G', -100, -253, 26, { col: 'paper', normal: true });
  text(o.name || 'Grandma', 14, -256, 32, { col: 'line', normal: true });
  if (o.status) text(o.status, 0, 296, 18, { col: 'line', normal: true, weight: 700 });
  ctx.restore();
  ellipse(0, 316, 40, 6, { fill: { paper: 0.6 }, line: 0, seed: 4150 });
  ctx.restore();
}
/** a small phone held in a hand (world coords), screen glowing */
export function miniPhone(x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rect(-36, -64, 72, 128, { fill: { line: 1 }, line: 4, seed: 4160 });
  rect(-28, -54, 56, 104, { fill: { blue: 0.5, paper: 0.5 }, line: 0, seed: 4161 });
  ctx.restore();
}
