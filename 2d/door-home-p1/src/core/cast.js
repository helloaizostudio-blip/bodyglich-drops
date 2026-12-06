// "100 KIDS. 1 DOOR HOME." cast + set pieces, drawn in the Stick Story look (ink people, colour in the world).
import { ctx, W, H, TAU, lerp, clamp, rnd, rr, circle, ell, line } from './lib.js';
import * as K from './kit.js';
const { P } = K;

export const CAST = {
  leoCap: '#3F7FB5',          // Leo: blue cap, the younger one (shorter)
  zaraBand: '#8E5BD6',        // Zara: purple hair band + ponytail, the older one (taller)
  purple: '#8E5BD6', purpleLight: '#C9A8F5',
  ice: '#7FD6F0', iceLight: '#D4F3FC',
  sand: '#F2B23E', sandLight: '#FFE3A1', glass: 'rgba(214,236,250,0.22)', glassEdge: 'rgba(230,244,255,0.75)',
  rock: '#4A4560', rockDark: '#36324A', grass: '#5E9E6A', grassDark: '#4A8256',
  skyTop: '#0E1426', skyBot: '#2A3358',
};

// head geometry of K.person (kept in sync with kit.js) so we can add hair / accessories
function headOf(o) { const h = o.h || 520, d = o.dir || 1, r = h * 0.105, shY = o.y - h * 0.77; return { hx: o.x + d * r * 0.08, hy: shY - r * 1.12, r, d }; }

/** Leo: the hero. Shorter, blue cap. */
export function leo(o) {
  const q = { h: 720, ...o }; K.person({ ...q, cap: null }); const { hx, hy, r, d } = headOf(q);
  // a real cap: dome over the top of the head + brim pointing forward
  ctx.beginPath(); ctx.arc(hx, hy, r * 1.04, Math.PI * 1.08, Math.PI * 1.92); ctx.quadraticCurveTo(hx, hy - r * 0.2, hx - r * 1.0, hy - r * 0.26); ctx.closePath(); ctx.fillStyle = CAST.leoCap; ctx.fill();
  rr(d > 0 ? hx + r * 0.35 : hx - r * 1.45, hy - r * 0.42, r * 1.1, r * 0.24, r * 0.12); ctx.fill();
  circle(hx, hy - r * 1.02, r * 0.1, '#2E6596');
}

/** Zara: older sister. Taller, ponytail with a purple band. */
export function zara(o) {
  const q = { h: 860, ...o }, { hx, hy, r, d } = headOf(q);
  // ponytail behind the head, swinging a little
  const sw = (o.swing || 0) * 0.3;
  ctx.save(); ctx.translate(hx - d * r * 0.88, hy - r * 0.45); ctx.rotate(d * (0.38 + sw));
  ell(0, r * 0.95, r * 0.36, r * 1.0, P.ink); ctx.restore();
  K.person({ ...q, cap: null });
  // hair band across the top of the head
  // purple bow where the ponytail ties on
  const bx = hx - d * r * 0.95, by = hy - r * 0.55;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + s * r * 0.42, by - r * 0.26); ctx.lineTo(bx + s * r * 0.42, by + r * 0.26); ctx.closePath(); ctx.fillStyle = CAST.zaraBand; ctx.fill(); }
  circle(bx, by, r * 0.13, CAST.zaraBand);
}

/** close-ups (head fills the frame) with each character's accessory */
export function leoHead(x, y, r, o = {}) {
  const d = o.dir || 1; K.bigHead(x, y, r, o);
  ctx.beginPath(); ctx.arc(x, y, r * 1.04, Math.PI * 1.08, Math.PI * 1.92); ctx.quadraticCurveTo(x, y - r * 0.2, x - r * 1.0, y - r * 0.26); ctx.closePath(); ctx.fillStyle = CAST.leoCap; ctx.fill();
  rr(d > 0 ? x + r * 0.35 : x - r * 1.45, y - r * 0.42, r * 1.1, r * 0.24, r * 0.12); ctx.fill(); circle(x, y - r * 1.02, r * 0.1, '#2E6596');
}
export function zaraHead(x, y, r, o = {}) {
  const d = o.dir || 1; ctx.save(); ctx.translate(x - d * r * 0.88, y - r * 0.45); ctx.rotate(d * 0.38); ell(0, r * 0.95, r * 0.36, r * 1.0, P.ink); ctx.restore();
  K.bigHead(x, y, r, o); const bx = x - d * r * 0.95, by = y - r * 0.55;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + s * r * 0.42, by - r * 0.26); ctx.lineTo(bx + s * r * 0.42, by + r * 0.26); ctx.closePath(); ctx.fillStyle = CAST.zaraBand; ctx.fill(); }
  circle(bx, by, r * 0.13, CAST.zaraBand);
}

/** a background kid: simple variety (cap colour / ponytail / height) from a seed */
export function crowdKid(x, y, h, seed, o = {}) {
  const v = Math.floor(rnd(seed) * 4), caps = ['#D9824A', '#6DB36A', '#E2574C', null];
  const look = o.look || [rnd(seed + 3) * 2 - 1, 0];
  const base = { x, y, h: h * (0.85 + rnd(seed + 1) * 0.3), dir: rnd(seed + 2) > 0.5 ? 1 : -1, mood: o.mood || 'worried', look, glow: o.glow, arms: o.arms, blink: o.blink };
  if (v === 3) {               // ponytail kid
    const { hx, hy, r, d } = headOf(base);
    ctx.save(); ctx.translate(hx - d * r * 0.85, hy - r * 0.35); ctx.rotate(-d * 0.5); ell(0, r * 0.7, r * 0.3, r * 0.75, P.ink); ctx.restore();
    K.person(base);
  } else K.person({ ...base, cap: caps[v] });
}

// ═════════════════════════ THE KEEPER ═════════════════════════
/**
 * The Keeper: a giant floating hourglass with ONE eye in the top bulb. Gold caps, glowing sand, thin ink arms.
 * (x, y) = centre. s = scale (1 = ~620 px tall). o = { eye: 'open'|'bored'|'wide'|'sly', look: [x,y], sand: 0..1 (top bulb
 * fill), t (seconds, for the floating sparkles), arms: 'open'|'point'|'down', bob }
 */
export function keeper(x, y, s = 1, o = {}) {
  const t = o.t || 0, eye = o.eye || 'open', lk = o.look || [0, 0.2], fill = o.sand ?? 0.6;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 10 * (o.bob ?? 1)); ctx.scale(s, s);
  // glow behind
  const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 460); g.addColorStop(0, 'rgba(255,214,120,0.38)'); g.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = g; ctx.fillRect(-480, -480, 960, 960);
  // arms (behind frame)
  const arm = (side, pose) => {
    const sx = side * 150, sy = -10;
    const pts = pose === 'open' ? [[sx, sy], [sx + side * 120, sy - 60], [sx + side * 200, sy - 150]]
      : pose === 'point' && side > 0 ? [[sx, sy], [sx + 120, sy + 40], [sx + 230, sy + 90]]
      : [[sx, sy], [sx + side * 70, sy + 110], [sx + side * 80, sy + 220]];
    line(pts, P.ink, 16); const e = pts[2]; circle(e[0], e[1], 26, P.white); ctx.lineWidth = 6; ctx.strokeStyle = P.ink; ctx.stroke();
  };
  arm(-1, o.arms || 'open'); arm(1, o.arms || 'open');
  // glass bulbs (path = two teardrops meeting at the waist)
  const bulb = (dir) => { ctx.beginPath(); ctx.moveTo(-150, dir * -250); ctx.bezierCurveTo(-170, dir * -110, -40, dir * -40, -16, 0); ctx.lineTo(16, 0); ctx.bezierCurveTo(40, dir * -40, 170, dir * -110, 150, dir * -250); ctx.closePath(); };
  // sand: top bulb (fill from bottom of bulb up), bottom pile
  ctx.save(); bulb(1); ctx.clip();
  const topY = lerp(-20, -250, fill); ctx.fillStyle = CAST.sand; ctx.fillRect(-200, topY, 400, 260);
  ctx.restore();
  ctx.save(); bulb(-1); ctx.clip();
  const pile = lerp(60, 230, 1 - fill); ctx.beginPath(); ctx.moveTo(-200, 260); ctx.lineTo(-200, 250); ctx.quadraticCurveTo(0, 250 - pile * 1.5, 200, 250); ctx.lineTo(200, 260); ctx.closePath(); ctx.fillStyle = CAST.sand; ctx.fill();
  ctx.restore();
  // falling stream
  ctx.fillStyle = CAST.sandLight; ctx.fillRect(-4, -10, 8, 240 - lerp(60, 230, 1 - fill) * 0.9);
  // glass
  bulb(1); ctx.fillStyle = CAST.glass; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = CAST.glassEdge; ctx.stroke();
  bulb(-1); ctx.fillStyle = CAST.glass; ctx.fill(); ctx.stroke();
  // pillars + caps
  for (const sx of [-170, 170]) { rr(sx - 12, -260, 24, 520, 10); ctx.fillStyle = P.goldDark; ctx.fill(); }
  for (const sy of [-1, 1]) { rr(-210, sy * 270 - 26, 420, 52, 22); ctx.fillStyle = P.gold; ctx.fill(); rr(-180, sy * 270 + (sy > 0 ? 18 : -34), 360, 16, 8); ctx.fillStyle = P.goldDark; ctx.fill(); }
  // THE EYE (in the top bulb, over the sand)
  const ex = 0, ey = -150, er = 70;
  ell(ex, ey, er * 1.25, er, P.white);
  const lid = eye === 'bored' ? 0.5 : eye === 'sly' ? 0.35 : 0;
  const big = eye === 'wide' ? 1.25 : 1;
  ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, er * 1.25, er, 0, 0, TAU); ctx.clip();
  circle(ex + lk[0] * er * 0.45, ey + lk[1] * er * 0.4, er * 0.55 * (eye === 'wide' ? 0.8 : 1), P.ink);
  circle(ex + lk[0] * er * 0.45 + er * 0.18, ey + lk[1] * er * 0.4 - er * 0.18, er * 0.14, P.white);
  if (lid) { ctx.fillStyle = P.gold; ctx.fillRect(ex - er * 1.4, ey - er * 1.1, er * 2.8, er * 2 * lid + er * 0.1); }
  if (eye === 'sly') { ctx.fillStyle = P.gold; ctx.fillRect(ex - er * 1.4, ey + er * 0.7, er * 2.8, er * 0.5); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(ex, ey, er * 1.25 * big, er * big, 0, 0, TAU); ctx.lineWidth = 10; ctx.strokeStyle = P.ink; ctx.stroke();
  if (eye === 'wide') { ctx.beginPath(); ctx.ellipse(ex, ey, er * 1.25, er, 0, 0, TAU); ctx.lineWidth = 10; ctx.stroke(); }
  // brow
  ctx.beginPath(); const bt = eye === 'wide' ? -30 : eye === 'sly' ? 12 : 0;
  ctx.moveTo(ex - er * 1.1, ey - er * 1.25 + bt); ctx.quadraticCurveTo(ex, ey - er * 1.6 + bt - (eye === 'sly' ? -20 : 0), ex + er * 1.1, ey - er * 1.25 + bt + (eye === 'sly' ? -24 : 0));
  ctx.lineWidth = 14; ctx.strokeStyle = P.ink; ctx.lineCap = 'round'; ctx.stroke();
  // orbiting sand sparkles
  for (let i = 0; i < 9; i++) { const a = t * 0.9 + i * TAU / 9, rx = 270, ry = 90; spark(Math.cos(a) * rx, -330 + Math.sin(a) * ry * 0.4 + 20, 10 + 6 * rnd(i)); }
  ctx.restore();
}
function spark(x, y, r) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fillStyle = CAST.sandLight; ctx.fill(); ctx.restore(); }

// ═════════════════════════ SETTINGS ═════════════════════════
/** night sky with stars + soft clouds (full frame) */
export function sky(t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, CAST.skyTop); g.addColorStop(1, CAST.skyBot);
  ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, H + 600);
  for (let i = 0; i < 70; i++) circle(rnd(i) * W, rnd(i + 99) * H * 0.75, 2 + rnd(i + 7) * 3, `rgba(244,235,200,${0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i))})`);
  circle(840, 260, 70, '#F4EBC8'); circle(815, 245, 70, CAST.skyTop);       // crescent moon
}
export function cloud(x, y, s = 1, a = 0.16) { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s); for (const [dx, dy, r] of [[-120, 10, 70], [-40, -20, 95], [60, -5, 80], [140, 15, 60]]) circle(dx, dy, r, '#DCE4F5'); ctx.restore(); }

/** the floating island. top surface at y (where people stand); w = width. o = { crumble 0..1, t } */
export function island(x, y, w = 980, o = {}) {
  const t = o.t || 0;
  ctx.save(); ctx.translate(x, y);
  // rock body (jagged cone down)
  ctx.beginPath(); ctx.moveTo(-w / 2, 0);
  const n = 9; for (let i = 0; i <= n; i++) { const f = i / n, px = lerp(-w / 2, w / 2, f), depth = Math.sin(f * Math.PI) * (520 + 120 * rnd(i)) * (0.75 + 0.25 * rnd(i + 3)); ctx.lineTo(px * (1 - Math.sin(f * Math.PI) * 0.35), depth); }
  ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fillStyle = CAST.rock; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-w * 0.1, 40); ctx.lineTo(w * 0.05, 360); ctx.lineTo(w * 0.18, 60); ctx.closePath(); ctx.fillStyle = CAST.rockDark; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-w * 0.38, 30); ctx.lineTo(-w * 0.26, 220); ctx.lineTo(-w * 0.18, 40); ctx.closePath(); ctx.fill();
  // grass top
  rr(-w / 2 - 10, -26, w + 20, 52, 26); ctx.fillStyle = CAST.grass; ctx.fill();
  ctx.fillStyle = CAST.grassDark; ctx.fillRect(-w / 2, 6, w, 20);
  // crumbling rocks falling off the edge
  const c = o.crumble || 0; if (c > 0) for (let i = 0; i < 6; i++) { const fx = (i % 2 ? 1 : -1) * (w / 2 - 30 - 40 * rnd(i)), fy = 40 + c * (300 + 400 * rnd(i + 5)); ctx.save(); ctx.globalAlpha = 1 - c * 0.7; ctx.translate(fx, fy); ctx.rotate(c * 3 * (rnd(i) - 0.5)); rr(-22, -18, 44, 36, 8); ctx.fillStyle = CAST.rock; ctx.fill(); ctx.restore(); }
  ctx.restore();
}

/** the one door: stone frame with gold light pouring out. open 0..1 */
export function glowDoor(x, y, s = 1, open = 0.25) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createRadialGradient(0, -180, 20, 0, -180, 380); g.addColorStop(0, 'rgba(255,227,161,0.75)'); g.addColorStop(1, 'rgba(255,227,161,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -560, 800, 600);
  rr(-130, -400, 260, 400, [130, 130, 0, 0]); ctx.fillStyle = '#6F6A86'; ctx.fill();
  rr(-100, -370, 200, 370, [100, 100, 0, 0]); ctx.fillStyle = CAST.sandLight; ctx.fill();
  ctx.save(); rr(-100, -370, 200, 370, [100, 100, 0, 0]); ctx.clip(); ctx.translate(-100, 0); ctx.scale(1 - open, 1); ctx.fillStyle = '#3A3550'; ctx.fillRect(0, -380, 200, 380); circle(170, -180, 10, P.gold); ctx.restore();
  ctx.restore();
}

/** the stakes counter at the top of every island shot */
export function hud(days, players, sc = 1, warn = 0) {
  if (sc <= 0) return; ctx.save(); ctx.translate(W / 2, 150); ctx.scale(sc, sc);
  ctx.font = '900 46px Inter'; const a = `${days} DAYS LEFT`, b = `${players} PLAYERS`;
  const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width, pad = 40, gap = 18, tw = wa + wb + pad * 4 + gap;
  let x = -tw / 2;
  rr(x, -40, wa + pad * 2, 80, 40); ctx.fillStyle = warn > 0 ? `rgb(${lerp(34, 226, warn)},${lerp(48, 87, warn)},${lerp(74, 76, warn)})` : P.navy; ctx.fill();
  ctx.fillStyle = P.gold; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(a, x + pad, 3);
  x += wa + pad * 2 + gap; rr(x, -40, wb + pad * 2, 80, 40); ctx.fillStyle = P.navy; ctx.fill(); ctx.fillStyle = P.white; ctx.fillText(b, x + pad, 3);
  ctx.restore();
}

// ═════════════════════════ POWERS ═════════════════════════
export function crack(x, y, s = 1, a = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = a; for (let i = 0; i < 7; i++) { const ang = Math.PI + (i / 6) * Math.PI * -1; const L = 140 + 80 * rnd(i); line([[0, 0], [Math.cos(ang) * L * 0.5 + 15 * rnd(i + 2), -Math.abs(Math.sin(ang)) * 12 + 18], [Math.cos(ang) * L, 26 + 14 * rnd(i + 4)]], P.ink, 10); } for (let i = 0; i < 6; i++) { const ang = -Math.PI * (0.15 + 0.7 * i / 5); rr(Math.cos(ang) * 90 * a - 12, Math.sin(ang) * 120 * a - 12, 24, 24, 6); ctx.fillStyle = CAST.rock; ctx.fill(); } ctx.restore(); }
export function iceBurst(x, y, s = 1, a = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); for (let i = 0; i < 10; i++) { const ang = (i / 10) * TAU, L = (90 + 60 * rnd(i)) * a; ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(L, 0); ctx.lineTo(0, 16); ctx.closePath(); ctx.fillStyle = i % 2 ? CAST.ice : CAST.iceLight; ctx.fill(); ctx.restore(); } circle(0, 0, 36 * a, P.white); ctx.restore(); }
export function puff(x, y, s = 1, a = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = clamp(1.2 - a * 0.6); for (let i = 0; i < 9; i++) { const ang = i / 9 * TAU, d = 80 * a; circle(Math.cos(ang) * d, Math.sin(ang) * d * 1.3, 44 + 20 * rnd(i), i % 2 ? CAST.purple : CAST.purpleLight); } for (let i = 0; i < 5; i++) spark(Math.cos(i * 1.3) * 150 * a, Math.sin(i * 1.7) * 190 * a, 14); ctx.restore(); }
export function shrinkRings(x, y, s = 1, a = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); for (let i = 0; i < 3; i++) { const r = (1 - ((a + i / 3) % 1)) * 160 + 10; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.lineWidth = 8; ctx.strokeStyle = `rgba(109,179,106,${0.9 - r / 200})`; ctx.stroke(); } ctx.restore(); }
