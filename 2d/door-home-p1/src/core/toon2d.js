// Cartoon kids for "100 KIDS. 1 DOOR HOME." — flat 2D, thick ink outlines, solid bodies, real clothes and hair,
// big expressive eyes. Units: a kid is ~1000 units tall, feet at (0,0). draw at (x, y) with scale s (0.9 ≈ 900 px).
import { ctx, TAU, lerp, clamp, rnd } from './lib.js';

export const INK = '#1B1A22';
const OL = 10;                                   // outline width (units)
const rad = (d) => d * Math.PI / 180;

// ───────────── primitives with outlines ─────────────
function fillStroke(fill, w = OL) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
function poly(pts, close = true) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (close) ctx.closePath(); }
function tube(pts, w, col) {                      // an outlined round-capped limb
  for (const [c, lw] of [[INK, w + OL * 2], [col, w]]) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function oval(x, y, rx, ry, fill, rot = 0, w = OL) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); fillStroke(fill, w); }
function dot(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
function stroke(fn, col = INK, w = OL) { ctx.beginPath(); fn(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
function shade(clipPath, fn) { ctx.save(); clipPath(); ctx.clip(); fn(); ctx.restore(); }
const darker = (hex, k = 0.82) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(clamp(v * k, 0, 255)).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };

// ───────────── geometry ─────────────
const HEAD = { y: -775, rx: 150, ry: 146 };
const SH = { y: -600, x: 108 };                   // shoulders
const HIP = { y: -350, x: 52 };
function limb(x, y, l1, a1, l2, a2, side) {       // angles from straight down; + = outward (away from body)
  const k = [x + side * Math.sin(rad(a1)) * l1, y + Math.cos(rad(a1)) * l1];
  const e = [k[0] + side * Math.sin(rad(a1 + a2)) * l2, k[1] + Math.cos(rad(a1 + a2)) * l2];
  return [[x, y], k, e];
}

// ───────────── faces ─────────────
/**
 * mood: neutral | happy | laugh | worried | scared | shock | determined | smug | sad | bored | talk
 * look: [-1..1, -1..1], blink 0..1, talk 0..1 (mouth open amount while speaking), sweat, blush
 */
function face(L, st) {
  const m = st.mood || 'neutral', lk = st.look || [0, 0], blink = st.blink || 0, talk = st.talk || 0;
  const ey = HEAD.y + 12, ex = 60;
  const eyeScale = m === 'shock' || m === 'scared' ? 1.12 : m === 'bored' ? 1 : 1;
  const lidTop = m === 'bored' ? 0.45 : m === 'smug' ? 0.32 : m === 'determined' ? 0.18 : 0;
  // blush
  if (st.blush || m === 'happy' || m === 'laugh') { ctx.globalAlpha = 0.45; oval(-96, HEAD.y + 70, 26, 14, '#F0857A', 0, 0); oval(96, HEAD.y + 70, 26, 14, '#F0857A', 0, 0); ctx.globalAlpha = 1; }
  for (const s of [-1, 1]) {
    const cx = s * ex, cy = ey;
    if (m === 'laugh' || (m === 'happy' && !st.eyesOpen)) {           // ^ ^ eyes
      stroke(() => { ctx.arc(cx, cy + 10, 26, Math.PI * 1.15, Math.PI * 1.85); }, INK, 11); continue;
    }
    const rx = 31 * eyeScale, ry = 39 * eyeScale * (1 - blink * 0.95);
    oval(cx, cy, rx, Math.max(2, ry), '#FFFFFF', 0, 7);
    if (blink < 0.7) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, Math.max(2, ry), 0, 0, TAU); ctx.clip();
      const ir = m === 'scared' || m === 'shock' ? 15 : 21, px = cx + lk[0] * 11, py = cy + lk[1] * 12 + 4;
      dot(px, py, ir, L.iris || '#6B4226'); dot(px, py, ir * 0.55, INK);
      dot(px + ir * 0.35, py - ir * 0.4, ir * 0.32, '#FFFFFF'); dot(px - ir * 0.35, py + ir * 0.35, ir * 0.14, '#FFFFFF');
      if (lidTop) { ctx.fillStyle = L.skin; ctx.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 * lidTop + 2); stroke(() => { ctx.moveTo(cx - rx, cy - ry + ry * 2 * lidTop); ctx.lineTo(cx + rx, cy - ry + ry * 2 * lidTop); }, INK, 7); }
      ctx.restore();
    }
    // lashes for characters that have them
    if (L.lashes) stroke(() => { ctx.moveTo(cx + s * rx * 0.75, cy - ry * 0.75); ctx.lineTo(cx + s * (rx + 10), cy - ry - 6); }, INK, 7);
  }
  // brows
  const bc = L.brow || INK, by = ey - 62;
  for (const s of [-1, 1]) stroke(() => {
    const ix = s * 30, ox = s * 92;                       // inner / outer ends
    let iy = by, oy = by;
    if (m === 'worried' || m === 'scared' || m === 'sad') { iy = by - 16; oy = by + 6; }
    else if (m === 'determined' || m === 'angry') { iy = by + 14; oy = by - 10; }
    else if (m === 'shock') { iy = by - 22; oy = by - 18; }
    else if (m === 'smug') { if (s > 0) { iy = by - 14; oy = by - 20; } else { iy = by + 6; oy = by + 2; } }
    else if (m === 'bored') { iy = by + 4; oy = by + 6; }
    ctx.moveTo(ix, iy); ctx.quadraticCurveTo((ix + ox) / 2, Math.min(iy, oy) - 9, ox, oy);
  }, bc, 14);
  // nose
  stroke(() => { ctx.moveTo(-6, HEAD.y + 50); ctx.quadraticCurveTo(6, HEAD.y + 62, -4, HEAD.y + 68); }, darker(L.skin, 0.7), 6);
  // mouth
  const my = HEAD.y + 100;
  const open = Math.max(talk, m === 'laugh' ? 0.9 : m === 'shock' ? 0.8 : m === 'scared' ? 0.5 : 0);
  if (open > 0.05 && m !== 'smug') {
    const w = m === 'shock' || m === 'scared' ? 18 + open * 6 : 30 + open * 6, h = 8 + open * 26;
    ctx.beginPath();
    if (m === 'laugh' || m === 'happy') { ctx.moveTo(-w, my - 4); ctx.quadraticCurveTo(0, my - 8, w, my - 4); ctx.quadraticCurveTo(w * 0.8, my + h * 1.3, 0, my + h * 1.3); ctx.quadraticCurveTo(-w * 0.8, my + h * 1.3, -w, my - 4); }
    else ctx.ellipse(0, my + h * 0.3, w, h, 0, 0, TAU);
    fillStroke('#5A1E24', 7);
    ctx.save(); ctx.clip(); dot(0, my + h * 1.2, w * 0.7, '#E5656A'); ctx.restore();
  } else if (m === 'happy' || m === 'determined' && st.grin) stroke(() => { ctx.arc(0, my - 18, 34, 0.2 * Math.PI, 0.8 * Math.PI); }, INK, 9);
  else if (m === 'smug') stroke(() => { ctx.moveTo(-26, my + 4); ctx.quadraticCurveTo(10, my + 10, 34, my - 10); }, INK, 9);
  else if (m === 'worried' || m === 'sad') stroke(() => { ctx.moveTo(-26, my + 8); ctx.quadraticCurveTo(0, my - 8, 26, my + 8); }, INK, 9);
  else if (m === 'determined') stroke(() => { ctx.moveTo(-24, my + 2); ctx.lineTo(24, my - 2); }, INK, 9);
  else if (m === 'bored') stroke(() => { ctx.moveTo(-20, my + 4); ctx.lineTo(20, my + 4); }, INK, 8);
  else stroke(() => { ctx.moveTo(-22, my); ctx.quadraticCurveTo(0, my + 10, 22, my); }, INK, 9);
  // sweat drop
  if (st.sweat) { ctx.beginPath(); const sx = 128, sy = HEAD.y - 50; ctx.moveTo(sx, sy - 30); ctx.quadraticCurveTo(sx + 20, sy, sx + 14, sy + 10); ctx.arc(sx, sy + 8, 15, 0, Math.PI); ctx.quadraticCurveTo(sx - 18, sy, sx, sy - 30); fillStroke('#9ED8F2', 6); }
}

// ───────────── hair ─────────────
// back layer (behind head) and front layer (over forehead), per style
function hairBack(L, st) {
  const c = L.hair, sw = Math.sin((st.t || 0) * 3) * 0.06 + (st.swing || 0);
  if (L.hairStyle === 'ponytail') {
    ctx.save(); ctx.translate(40, HEAD.y - 125); ctx.rotate(-0.25 + sw);
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.bezierCurveTo(140, -40, 210, 120, 150, 330); ctx.bezierCurveTo(130, 380, 110, 300, 100, 260); ctx.bezierCurveTo(90, 160, 40, 80, -10, 40); ctx.closePath(); fillStroke(c);
    shade(() => { ctx.beginPath(); ctx.moveTo(-20, 0); ctx.bezierCurveTo(140, -40, 210, 120, 150, 330); ctx.bezierCurveTo(130, 380, 110, 300, 100, 260); ctx.bezierCurveTo(90, 160, 40, 80, -10, 40); ctx.closePath(); }, () => { stroke(() => { ctx.moveTo(40, 20); ctx.bezierCurveTo(120, 40, 150, 140, 135, 260); }, darker(c, 1.35), 10); });
    ctx.restore();
    // hair mass behind head (fuller silhouette)
    ctx.beginPath(); ctx.ellipse(0, HEAD.y - 6, HEAD.rx + 14, HEAD.ry + 12, 0, Math.PI * 0.95, Math.PI * 2.05); fillStroke(c);
  } else if (L.hairStyle === 'bob') {
    ctx.beginPath(); ctx.moveTo(-HEAD.rx - 22, HEAD.y + 70); ctx.ellipse(0, HEAD.y - 10, HEAD.rx + 26, HEAD.ry + 22, 0, Math.PI * 0.92, Math.PI * 2.08); ctx.lineTo(HEAD.rx + 22, HEAD.y + 80); ctx.quadraticCurveTo(HEAD.rx, HEAD.y + 110, HEAD.rx - 20, HEAD.y + 70); ctx.lineTo(-HEAD.rx + 20, HEAD.y + 70); ctx.quadraticCurveTo(-HEAD.rx, HEAD.y + 110, -HEAD.rx - 22, HEAD.y + 70); fillStroke(c);
  } else if (L.hairStyle === 'buns') {
    oval(-120, HEAD.y - 120, 52, 50, c); oval(120, HEAD.y - 120, 52, 50, c);
  } else if (L.hairStyle === 'curly') {
    for (let i = 0; i < 11; i++) { const a = Math.PI * (0.95 + i * 0.11); oval(Math.cos(a) * (HEAD.rx + 10), HEAD.y - 10 + Math.sin(a) * (HEAD.ry + 6), 46, 46, c, 0, OL); }
  }
}
function hairFront(L, st) {
  const c = L.hair, hi = darker(c, 1.5);
  const top = HEAD.y - HEAD.ry, R = HEAD.rx;
  if (L.hairStyle === 'spiky') {
    ctx.beginPath(); ctx.moveTo(-R - 8, HEAD.y + 10);
    const spikes = [[-R - 30, HEAD.y - 70], [-R + 10, HEAD.y - 95], [-R - 10, top + 10], [-70, top - 10], [-60, top - 55], [-10, top - 10], [20, top - 60], [60, top - 8], [110, top - 40], [R - 10, top + 30], [R + 30, HEAD.y - 80], [R + 6, HEAD.y - 60], [R + 10, HEAD.y + 10]];
    for (const p of spikes) ctx.lineTo(p[0], p[1]);
    // fringe (jagged, over the forehead)
    const fy = HEAD.y - 70;
    ctx.lineTo(R - 10, fy + 10); ctx.lineTo(R - 40, fy - 6); ctx.lineTo(80, fy + 30); ctx.lineTo(55, fy - 4); ctx.lineTo(20, fy + 36); ctx.lineTo(-10, fy - 2); ctx.lineTo(-45, fy + 30); ctx.lineTo(-70, fy - 4); ctx.lineTo(-105, fy + 22); ctx.lineTo(-R + 18, fy - 2);
    ctx.lineTo(-R + 4, HEAD.y + 8); ctx.closePath(); fillStroke(c);
    stroke(() => { ctx.moveTo(-60, top + 30); ctx.quadraticCurveTo(-20, top + 10, 20, top + 20); }, hi, 9);
    stroke(() => { ctx.moveTo(60, top + 34); ctx.quadraticCurveTo(80, top + 26, 100, top + 34); }, hi, 7);
  } else if (L.hairStyle === 'ponytail') {
    ctx.beginPath(); ctx.moveTo(-R - 6, HEAD.y + 30);
    ctx.ellipse(0, HEAD.y - 4, R + 8, HEAD.ry + 8, 0, Math.PI, Math.PI * 2, false);
    ctx.lineTo(R + 4, HEAD.y + 20); ctx.quadraticCurveTo(R - 10, HEAD.y - 40, R - 40, HEAD.y - 68);
    // side-swept bang: big curve from right to the left eye
    ctx.quadraticCurveTo(40, HEAD.y - 40, -50, HEAD.y - 20); ctx.quadraticCurveTo(-100, HEAD.y - 30, -R + 20, HEAD.y - 10); ctx.lineTo(-R + 6, HEAD.y + 40); ctx.closePath(); fillStroke(c);
    stroke(() => { ctx.moveTo(-90, top + 34); ctx.quadraticCurveTo(-30, top + 4, 40, top + 22); }, hi, 9);
    // scrunchie on top-right
    oval(70, top + 8, 34, 24, L.accent, -0.4);
    stroke(() => { ctx.moveTo(52, top + 4); ctx.lineTo(88, top + 14); }, darker(L.accent, 0.75), 6);
  } else if (L.hairStyle === 'bob' || L.hairStyle === 'short' || L.hairStyle === 'buns' || L.hairStyle === 'curly') {
    ctx.beginPath(); ctx.moveTo(-R - 4, HEAD.y + 6); ctx.ellipse(0, HEAD.y - 4, R + 6, HEAD.ry + 6, 0, Math.PI, Math.PI * 2, false); ctx.lineTo(R + 2, HEAD.y + 6);
    ctx.quadraticCurveTo(R - 10, HEAD.y - 60, 60, HEAD.y - 66); ctx.quadraticCurveTo(0, HEAD.y - 50, -40, HEAD.y - 72); ctx.quadraticCurveTo(-R + 10, HEAD.y - 60, -R - 4, HEAD.y + 6); ctx.closePath(); fillStroke(c);
    stroke(() => { ctx.moveTo(-60, top + 30); ctx.quadraticCurveTo(-10, top + 12, 40, top + 26); }, hi, 8);
  } else if (L.hairStyle === 'buzz') {
    ctx.beginPath(); ctx.ellipse(0, HEAD.y - 4, R + 2, HEAD.ry + 2, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(0, HEAD.y - 60, -R, HEAD.y - 30); ctx.closePath(); fillStroke(c);
  }
  if (L.cap) {                                     // a cap worn forwards
    ctx.beginPath(); ctx.ellipse(0, HEAD.y - 40, R + 16, HEAD.ry - 6, 0, Math.PI, Math.PI * 2); ctx.closePath(); fillStroke(L.cap);
    ctx.beginPath(); ctx.ellipse(40, HEAD.y - 40, R + 40, 26, 0.05, 0, Math.PI); fillStroke(darker(L.cap, 0.8));
    dot(0, top - 20, 12, darker(L.cap, 0.75));
  }
}

// ───────────── clothes ─────────────
function torsoPath(L) {
  const w0 = SH.x + 14, w1 = 104, top = SH.y - 30, bot = HIP.y + 20;
  ctx.beginPath(); ctx.moveTo(-w0 + 30, top); ctx.quadraticCurveTo(-w0, top + 4, -w0, top + 60); ctx.lineTo(-w1, bot); ctx.quadraticCurveTo(0, bot + 14, w1, bot); ctx.lineTo(w0, top + 60); ctx.quadraticCurveTo(w0, top + 4, w0 - 30, top); ctx.closePath();
}
function top(L, st) {
  const c = L.top, d = darker(c, 0.82);
  if (L.topStyle === 'hoodie') {                   // hood behind the neck
    ctx.beginPath(); ctx.ellipse(0, SH.y - 30, 112, 52, 0, Math.PI, Math.PI * 2); ctx.closePath(); fillStroke(d);
  }
  torsoPath(L); fillStroke(c);
  shade(() => torsoPath(L), () => { ctx.fillStyle = d; ctx.fillRect(40, SH.y - 60, 120, 320); });
  if (L.topStyle === 'hoodie') {
    // pocket + drawstrings + hem band
    ctx.beginPath(); ctx.moveTo(-60, HIP.y - 20); ctx.lineTo(-44, HIP.y - 110); ctx.lineTo(44, HIP.y - 110); ctx.lineTo(60, HIP.y - 20); fillStroke(d, 8);
    for (const s of [-1, 1]) { stroke(() => { ctx.moveTo(s * 26, SH.y - 18); ctx.lineTo(s * 30, SH.y + 70); }, '#FFFFFF', 7); dot(s * 30, SH.y + 74, 7, '#FFFFFF'); }
    stroke(() => { ctx.moveTo(-100, HIP.y - 2); ctx.quadraticCurveTo(0, HIP.y + 12, 100, HIP.y - 2); }, d, 12);
    if (L.logo) { ctx.save(); ctx.font = '900 46px Inter'; ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.fillText(L.logo, 0, SH.y + 100); ctx.restore(); }
  } else if (L.topStyle === 'jacket') {            // open jacket over a tee
    ctx.beginPath(); ctx.moveTo(-36, SH.y - 28); ctx.lineTo(36, SH.y - 28); ctx.lineTo(30, HIP.y + 24); ctx.lineTo(-30, HIP.y + 24); ctx.closePath(); fillStroke(L.tee || '#FFFFFF', 8);
    stroke(() => { ctx.moveTo(-30, SH.y - 26); ctx.quadraticCurveTo(0, SH.y + 4, 30, SH.y - 26); }, INK, 7);
    if (L.teeMark) { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU * 2 / 5; ctx.lineTo(Math.cos(a) * 22, SH.y + 80 + Math.sin(a) * 22); } ctx.closePath(); fillStroke(L.teeMark, 5); }
    for (const s of [-1, 1]) { stroke(() => { ctx.moveTo(s * 38, SH.y - 30); ctx.lineTo(s * 48, SH.y + 40); ctx.lineTo(s * 34, HIP.y + 22); }, INK, 8); }
    stroke(() => { ctx.moveTo(-104, HIP.y + 8); ctx.quadraticCurveTo(0, HIP.y + 26, 104, HIP.y + 8); }, darker(c, 0.7), 14);   // ribbed hem
    stroke(() => { ctx.moveTo(-52, SH.y - 30); ctx.quadraticCurveTo(0, SH.y - 10, 52, SH.y - 30); }, darker(c, 0.7), 14);       // collar
  } else {                                          // plain tee with collar
    stroke(() => { ctx.moveTo(-34, SH.y - 28); ctx.quadraticCurveTo(0, SH.y + 4, 34, SH.y - 28); }, INK, 8);
    if (L.stripe) { shade(() => torsoPath(L), () => { ctx.fillStyle = L.stripe; ctx.fillRect(-200, SH.y + 60, 400, 34); }); torsoPath(L); ctx.lineWidth = OL; ctx.strokeStyle = INK; ctx.stroke(); }
  }
}
function legs(L, st) {
  const p = L.pants, sh = L.shoes || '#FFFFFF', ph = st.phase || 0;
  const pose = st.legs || 'stand';
  for (const s of [-1, 1]) {
    let a1 = 4, a2 = -4, lift = 0;
    if (pose === 'walk') { const v = Math.sin(ph + (s > 0 ? Math.PI : 0)); lift = Math.max(0, v) * 40; a1 = 4 + v * 6; a2 = -4 - Math.max(0, v) * 14; }
    if (pose === 'wide') { a1 = 14; a2 = -10; }
    if (pose === 'crouch') { a1 = 28; a2 = -50; }
    const pts = limb(s * HIP.x, HIP.y - 10, 190, a1, 180, a2, s); pts[1][1] -= lift * 0.5; pts[2][1] -= lift;
    tube(pts, 74, p);
    // shoe
    const f = pts[2];
    ctx.beginPath(); ctx.ellipse(f[0] + s * 18, f[1] + 18, 52, 30, 0, Math.PI, TAU); ctx.lineTo(f[0] + s * 18 + 52, f[1] + 30); ctx.lineTo(f[0] + s * 18 - 52, f[1] + 30); ctx.closePath(); fillStroke(sh);
    stroke(() => { ctx.moveTo(f[0] + s * 18 - 50, f[1] + 24); ctx.lineTo(f[0] + s * 18 + 50, f[1] + 24); }, L.shoeStripe || darker(sh, 0.75), 8);
  }
  // waist block so the legs meet the top cleanly
  ctx.beginPath(); ctx.roundRect(-96, HIP.y - 40, 192, 70, 20); fillStroke(p);
}
function arms(L, st, front) {
  const sleeve = L.sleeve || L.top, skin = L.skin;
  const A = { L: st.armL || [10, 10], R: st.armR || [10, 10] };
  for (const s of [-1, 1]) {
    const a = s < 0 ? A.L : A.R, pts = limb(s * SH.x, SH.y - 6, 150, a[0], 140, a[1], s);
    if (L.shortSleeve) { const mid = [lerp(pts[0][0], pts[1][0], 0.55), lerp(pts[0][1], pts[1][1], 0.55)]; tube([pts[0], pts[1], pts[2]], 46, skin); tube([pts[0], mid], 64, sleeve); }
    else { tube(pts, 62, sleeve); const cuff = [lerp(pts[1][0], pts[2][0], 0.86), lerp(pts[1][1], pts[2][1], 0.86)]; tube([cuff, pts[2]], 62, L.cuff || darker(sleeve, 0.8)); }
    // hand (mitten + thumb)
    const h = pts[2], ang = Math.atan2(h[1] - pts[1][1], h[0] - pts[1][0]);
    const hx = h[0] + Math.cos(ang) * 22, hy = h[1] + Math.sin(ang) * 22;
    if (s < 0 ? st.holdL : st.holdR) { (s < 0 ? st.holdL : st.holdR)(hx, hy, ang); }
    oval(hx, hy, 32, 36, L.glove || skin, ang - Math.PI / 2);
    oval(hx - s * 26 * Math.sin(ang + Math.PI / 2) * 0, hy, 0, 0, skin);
    const tx = hx + Math.cos(ang - s * 1.6) * 30, ty = hy + Math.sin(ang - s * 1.6) * 30; oval(tx, ty, 13, 17, L.glove || skin, ang);
  }
}

/** draw a kid. L = look (see CAST), st = state. */
export function kid(L, st = {}, x = 0, y = 0, s = 1) {
  ctx.save(); ctx.translate(x, y + (st.bob || 0)); ctx.scale(s * (st.flip ? -1 : 1), s);
  if (st.lean) ctx.rotate(rad(st.lean));
  if (st.glow) { ctx.shadowColor = st.glow; ctx.shadowBlur = 60 * s; }
  // ground shadow
  ctx.save(); ctx.shadowBlur = 0; ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.ellipse(0, 30, 170, 24, 0, 0, TAU); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
  hairBack(L, st);
  legs(L, st);
  top(L, st);
  // neck
  ctx.beginPath(); ctx.roundRect(-30, HEAD.y + 110, 60, 70, 14); fillStroke(darker(L.skin, 0.9), 8);
  arms(L, st);
  ctx.shadowBlur = 0;
  // ears + head
  for (const sd of [-1, 1]) { oval(sd * (HEAD.rx - 4), HEAD.y + 22, 26, 34, L.skin); stroke(() => { ctx.arc(sd * (HEAD.rx - 4), HEAD.y + 22, 12, sd > 0 ? -1.2 : Math.PI - 1.9, sd > 0 ? 1.2 : Math.PI + 1.9); }, darker(L.skin, 0.75), 5); }
  if (L.earring) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * (HEAD.rx + 2), HEAD.y + 62, 11, 0, TAU); ctx.lineWidth = 5; ctx.strokeStyle = L.earring; ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, HEAD.y, HEAD.rx, HEAD.ry, 0, 0, TAU); fillStroke(L.skin);
  shade(() => { ctx.beginPath(); ctx.ellipse(0, HEAD.y, HEAD.rx, HEAD.ry, 0, 0, TAU); }, () => { ctx.globalAlpha = 0.12; ctx.beginPath(); ctx.ellipse(0, HEAD.y + 250, 220, 130, 0, 0, TAU); ctx.fillStyle = darker(L.skin, 0.6); ctx.fill(); ctx.globalAlpha = 1; });
  face(L, st);
  hairFront(L, st);
  if (L.glasses) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.roundRect(sd * 60 - 44, HEAD.y - 28, 88, 78, 26); ctx.lineWidth = 8; ctx.strokeStyle = L.glasses; ctx.stroke(); }
  ctx.restore();
}

/** head-and-shoulders close-up: same kid, cropped by the caller (draw at big scale) */
export const HEAD_Y = HEAD.y;

// ───────────── the cast ─────────────
export const SKIN = ['#F2C9A5', '#E3AC82', '#C98C62', '#A86D46', '#7E4E31', '#F6D7BC'];
export const CAST = {
  leo: { name: 'Leo', skin: '#D9A07A', iris: '#6B4226', hair: '#2B1D16', hairStyle: 'spiky', top: '#F07A3A', topStyle: 'hoodie', pants: '#33507E', shoes: '#FFFFFF', shoeStripe: '#E2574C', brow: '#2B1D16' },
  zara: { name: 'Zara', skin: '#D9A07A', iris: '#5A3A22', hair: '#1E1512', hairStyle: 'ponytail', accent: '#C9A8F5', top: '#8E5BD6', topStyle: 'jacket', tee: '#FFFFFF', teeMark: '#F2B23E', pants: '#2C2C38', shoes: '#C9A8F5', shoeStripe: '#FFFFFF', lashes: true, earring: '#F2B23E', brow: '#1E1512' },
};
const HAIRS = ['#2B1D16', '#5A3A22', '#9A5B2E', '#E0B060', '#1E1512', '#B0442E'];
const TOPS = ['#E2574C', '#4FA36B', '#3F7FB5', '#F2B23E', '#D9648F', '#2EA7A0', '#7C6BD6', '#E88A3A'];
const PANTS = ['#33507E', '#2C2C38', '#6B5A48', '#3E6B4A', '#4A4560'];
const STYLES = ['short', 'bob', 'buzz', 'curly', 'buns', 'spiky', 'short'];
/** a random background kid from a seed */
export function extra(seed) {
  const r = (k) => rnd(seed * 7.13 + k);
  const L = { skin: SKIN[Math.floor(r(1) * SKIN.length)], hair: HAIRS[Math.floor(r(2) * HAIRS.length)], hairStyle: STYLES[Math.floor(r(3) * STYLES.length)],
    top: TOPS[Math.floor(r(4) * TOPS.length)], topStyle: r(5) > 0.6 ? 'hoodie' : 'tee', shortSleeve: r(6) > 0.5, pants: PANTS[Math.floor(r(7) * PANTS.length)], shoes: r(8) > 0.5 ? '#FFFFFF' : '#2C2C38',
    iris: r(9) > 0.7 ? '#3F7FB5' : '#5A3A22', glasses: r(10) > 0.82 ? INK : null, cap: r(11) > 0.85 ? TOPS[Math.floor(r(12) * TOPS.length)] : null };
  if (L.topStyle === 'tee' && r(13) > 0.5) L.stripe = '#FFFFFF';
  if (L.hairStyle === 'bob' || L.hairStyle === 'buns') L.lashes = true;
  return L;
}

// ───────────── THE KEEPER: a tall showman whose head is a one-eyed hourglass ─────────────
/** o = { eye: open|bored|wide|sly, look, sand 0..1, t, armL, armR (deg pairs), talk, mic } ; ~1600 units tall */
export function keeper(o = {}, x = 0, y = 0, s = 1) {
  const t = o.t || 0, NAVY = '#1F2A55', GOLD = '#F2B23E', GOLDD = '#C98A1C';
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 8 * (o.bob ?? 1)); ctx.scale(s, s);
  // aura
  const g = ctx.createRadialGradient(0, -1100, 60, 0, -1100, 760); g.addColorStop(0, 'rgba(255,214,120,0.42)'); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.fillRect(-800, -1900, 1600, 1700);
  // legs: long, thin, striped trousers + shiny shoes
  for (const sd of [-1, 1]) { tube([[sd * 50, -620], [sd * 60, -320], [sd * 66, -30]], 64, '#2A2A3A'); stroke(() => { ctx.moveTo(sd * 50, -600); ctx.lineTo(sd * 64, -60); }, '#3C3C52', 8);
    ctx.beginPath(); ctx.ellipse(sd * 86, -10, 72, 34, 0, Math.PI, TAU); ctx.lineTo(sd * 86 + 72, 14); ctx.lineTo(sd * 86 - 72, 14); ctx.closePath(); fillStroke('#141420'); dot(sd * 70, -26, 9, '#FFFFFF'); }
  // coat tails
  ctx.beginPath(); ctx.moveTo(-150, -700); ctx.lineTo(-210, -260); ctx.quadraticCurveTo(-150, -300, -90, -330); ctx.lineTo(-40, -620); ctx.lineTo(40, -620); ctx.lineTo(90, -330); ctx.quadraticCurveTo(150, -300, 210, -260); ctx.lineTo(150, -700); ctx.closePath(); fillStroke(darker(NAVY, 0.8));
  // coat body
  const coat = () => { ctx.beginPath(); ctx.moveTo(-190, -1130); ctx.quadraticCurveTo(-230, -1110, -220, -1020); ctx.lineTo(-160, -600); ctx.quadraticCurveTo(0, -560, 160, -600); ctx.lineTo(220, -1020); ctx.quadraticCurveTo(230, -1110, 190, -1130); ctx.closePath(); };
  coat(); fillStroke(NAVY);
  // shirt V + gold lapels + bow tie + buttons
  ctx.beginPath(); ctx.moveTo(-70, -1135); ctx.lineTo(0, -880); ctx.lineTo(70, -1135); ctx.closePath(); fillStroke('#FFFFFF', 8);
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 70, -1135); ctx.lineTo(sd * 140, -1110); ctx.lineTo(sd * 60, -900); ctx.lineTo(0, -880); ctx.closePath(); fillStroke(GOLD, 8); }
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -1090); ctx.lineTo(sd * 60, -1120); ctx.lineTo(sd * 60, -1060); ctx.closePath(); fillStroke('#E2574C', 7); } oval(0, -1090, 16, 16, '#E2574C', 0, 7);
  for (const by of [-840, -760, -680]) oval(0, by, 13, 13, GOLD, 0, 6);
  shade(coat, () => { ctx.fillStyle = darker(NAVY, 0.75); ctx.fillRect(110, -1200, 200, 700); });
  // arms (sleeves, gold cuffs, white gloves)
  const A = { L: o.armL || [30, 40], R: o.armR || [30, 40] };
  for (const sd of [-1, 1]) {
    const a = sd < 0 ? A.L : A.R, pts = limb(sd * 200, -1100, 230, a[0], 220, a[1], sd);
    tube(pts, 70, NAVY); const c = [lerp(pts[1][0], pts[2][0], 0.82), lerp(pts[1][1], pts[2][1], 0.82)]; tube([c, pts[2]], 74, GOLD);
    const ang = Math.atan2(pts[2][1] - pts[1][1], pts[2][0] - pts[1][0]), hx = pts[2][0] + Math.cos(ang) * 36, hy = pts[2][1] + Math.sin(ang) * 36;
    oval(hx, hy, 48, 54, '#FFFFFF', ang - Math.PI / 2);
    for (let f = -1; f <= 1; f++) stroke(() => { const fa = ang + f * 0.35; ctx.moveTo(hx + Math.cos(fa) * 20, hy + Math.sin(fa) * 20); ctx.lineTo(hx + Math.cos(fa) * 46, hy + Math.sin(fa) * 46); }, '#C9C9D6', 5);
    if (o.mic && sd > 0) { ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang - Math.PI / 2 + 2.6); ctx.beginPath(); ctx.roundRect(-14, -10, 28, 120, 12); fillStroke(GOLD, 7); oval(0, -30, 34, 38, '#3C3C52', 0, 7); ctx.restore(); }
  }
  // neck
  ctx.beginPath(); ctx.roundRect(-34, -1200, 68, 80, 12); fillStroke('#2A2A3A', 8);
  // THE HOURGLASS HEAD
  ctx.save(); ctx.translate(0, -1500); ctx.scale(0.95, 0.95);
  hourglass(o, t);
  ctx.restore();
  ctx.restore();
}
export function hourglass(o, t) {
  const GOLD = '#F2B23E', GOLDD = '#C98A1C', SAND = '#F2B23E', SANDL = '#FFE3A1', eye = o.eye || 'open', lk = o.look || [0, 0.1], fill = o.sand ?? 0.65;
  const bulb = (dir) => { ctx.beginPath(); ctx.moveTo(-160, dir * -250); ctx.bezierCurveTo(-180, dir * -110, -40, dir * -40, -16, 0); ctx.lineTo(16, 0); ctx.bezierCurveTo(40, dir * -40, 180, dir * -110, 160, dir * -250); ctx.closePath(); };
  bulb(1); ctx.fillStyle = '#2E3A66'; ctx.fill(); bulb(-1); ctx.fill();
  ctx.save(); bulb(1); ctx.clip(); ctx.fillStyle = SAND; ctx.fillRect(-220, lerp(-30, -250, fill), 440, 300); ctx.restore();
  ctx.save(); bulb(-1); ctx.clip(); const pile = lerp(50, 220, 1 - fill); ctx.beginPath(); ctx.moveTo(-220, 260); ctx.lineTo(-220, 250); ctx.quadraticCurveTo(0, 250 - pile * 1.6, 220, 250); ctx.lineTo(220, 260); ctx.closePath(); ctx.fillStyle = SAND; ctx.fill(); ctx.restore();
  ctx.fillStyle = SANDL; ctx.fillRect(-5, -6, 10, 250 - lerp(50, 220, 1 - fill));
  // glass shine + outline
  for (const d of [1, -1]) { bulb(d); ctx.fillStyle = 'rgba(214,236,250,0.18)'; ctx.fill(); ctx.lineWidth = OL; ctx.strokeStyle = INK; ctx.stroke(); }
  stroke(() => { ctx.moveTo(-120, -220); ctx.quadraticCurveTo(-130, -140, -80, -90); }, 'rgba(255,255,255,0.55)', 12);
  stroke(() => { ctx.moveTo(-120, 220); ctx.quadraticCurveTo(-130, 160, -95, 120); }, 'rgba(255,255,255,0.4)', 10);
  // pillars + caps (with little top-hat brim feel)
  for (const sx of [-180, 180]) { ctx.beginPath(); ctx.roundRect(sx - 14, -262, 28, 524, 10); fillStroke(GOLDD, 7); }
  for (const sy of [-1, 1]) { ctx.beginPath(); ctx.roundRect(-225, sy * 272 - 28, 450, 56, 24); fillStroke(GOLD); stroke(() => { ctx.moveTo(-190, sy * 272 + (sy > 0 ? 10 : -10)); ctx.lineTo(190, sy * 272 + (sy > 0 ? 10 : -10)); }, GOLDD, 8); }
  // eye
  const ex = 0, ey = -150, er = 66, big = eye === 'wide' ? 1.18 : 1;
  ctx.beginPath(); ctx.ellipse(ex, ey, er * 1.3 * big, er * big, 0, 0, TAU); fillStroke('#FFFFFF', 9);
  ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, er * 1.3 * big, er * big, 0, 0, TAU); ctx.clip();
  const px = ex + lk[0] * er * 0.5, py = ey + lk[1] * er * 0.4, ir = er * (eye === 'wide' ? 0.42 : 0.6);
  dot(px, py, ir, '#C98A1C'); dot(px, py, ir * 0.55, INK); dot(px + ir * 0.38, py - ir * 0.38, ir * 0.28, '#FFFFFF');
  const lid = eye === 'bored' ? 0.52 : eye === 'sly' ? 0.36 : 0;
  if (lid) { ctx.fillStyle = '#E8A93A'; ctx.fillRect(ex - er * 1.5, ey - er * 1.1, er * 3, er * 2 * lid + er * 0.1); stroke(() => { ctx.moveTo(ex - er * 1.4, ey - er + er * 2 * lid); ctx.lineTo(ex + er * 1.4, ey - er + er * 2 * lid); }, INK, 9); }
  if (eye === 'sly') { ctx.fillStyle = '#E8A93A'; ctx.fillRect(ex - er * 1.5, ey + er * 0.62, er * 3, er * 0.6); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(ex, ey, er * 1.3 * big, er * big, 0, 0, TAU); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  // brow
  const bt = eye === 'wide' ? -34 : eye === 'sly' ? 10 : eye === 'bored' ? 8 : 0;
  stroke(() => { ctx.moveTo(ex - er * 1.2, ey - er * 1.3 + bt); ctx.quadraticCurveTo(ex, ey - er * 1.7 + bt, ex + er * 1.2, ey - er * 1.3 + bt + (eye === 'sly' ? -28 : 0)); }, INK, 16);
  // floating sand sparkles
  for (let i = 0; i < 9; i++) { const a = t * 0.9 + i * TAU / 9; spark(Math.cos(a) * 300, -330 + Math.sin(a) * 40, 12 + 8 * rnd(i)); }
}
function spark(x, y, r) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fillStyle = '#FFE3A1'; ctx.fill(); ctx.restore(); }
