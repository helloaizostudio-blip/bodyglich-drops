// 100 KIDS. 1 DOOR HOME. · PART 2 — "I want to know who is lying." One shot per line (some get two).
import { ctx, W, H, TAU, clamp, lerp, seg, eo, eio, eob, rnd, rr, circle, ell, line } from './core/lib.js';
import { L, Le, T } from './core/timing.js';
import * as C from './core/cast.js';
import { LOOKS, extra, person, keeper } from './core/people.js';
import { toon, INK } from './core/toon.js';
import { hourglass } from './core/toon2d.js';

const GOLD = '#F2B23E', NAVY = '#1F2A55';
const fill = (c) => { ctx.fillStyle = c; ctx.fillRect(-400, -400, W + 800, H + 800); };
const blink = (t, k = 0) => (((t + k * 1.37) % 3.3) < 0.12 ? 1 : 0);
/** mouth-open amount while line i is being spoken */
const say = (i, t) => (T.words.some((w) => w.line === i && t >= w.s - 0.03 && t <= w.e + 0.02) ? 0.3 + 0.7 * Math.abs(Math.sin(t * 19)) : 0);
/** start time of the n-th word in line i that starts with `word` */
function Wn(word, i, n = 0) { const k = word.toLowerCase().replace(/[^a-z0-9']+/g, ''); const hits = T.words.filter((w) => w.line === i && w.w.toLowerCase().replace(/[^a-z0-9']+/g, '').startsWith(k)); if (!hits[n]) throw new Error(`word ${word}#${n} not in line ${i}`); return hits[n].s; }

// ───────── drawing helpers ─────────
function txt(s, x, y, size, col = '#FFFFFF', sc = 1, stroke = 0.22) {
  if (sc <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = size * stroke; ctx.strokeStyle = '#15131F'; ctx.strokeText(s, 0, size * 0.05); ctx.strokeText(s, 0, 0); } ctx.fillStyle = col; ctx.fillText(s, 0, 0); ctx.restore();
}
function pill(s, x, y, size, bg, fg, sc = 1) {
  if (sc <= 0) return 0; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.font = `900 ${size}px Inter`; const w = ctx.measureText(s).width + size * 1.3;
  rr(-w / 2, -size * 0.85, w, size * 1.7, size * 0.85); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#15131F'; ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, size * 0.06); ctx.restore(); return w;
}
/** the stakes counter (outside the camera move) */
function hud(days, players, pop = 1, warn = 0) {
  if (pop <= 0) return; ctx.save(); ctx.translate(540, 250); ctx.scale(pop, pop); ctx.font = '900 44px Inter';
  const a = days != null ? `${days} DAYS LEFT` : null, b = `${players} PLAYERS`;
  const wa = a ? ctx.measureText(a).width + 76 : 0, wb = ctx.measureText(b).width + 76, gap = a ? 16 : 0; let x = -(wa + wb + gap) / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 6; ctx.strokeStyle = '#15131F';
  if (a) { rr(x, -42, wa, 84, 42); ctx.fillStyle = warn > 0 ? `rgb(${Math.round(lerp(31, 226, warn))},${Math.round(lerp(42, 60, warn))},${Math.round(lerp(85, 60, warn))})` : NAVY; ctx.fill(); ctx.stroke(); ctx.fillStyle = warn > 0.5 ? '#FFFFFF' : GOLD; ctx.fillText(a, x + wa / 2, 3); x += wa + gap; }
  rr(x, -42, wb, 84, 42); ctx.fillStyle = NAVY; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.fillText(b, x + wb / 2, 3);
  ctx.restore();
}
function bars(a) { if (a <= 0) return; const h = 150 * a; ctx.fillStyle = '#0B0A14'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); }
function vignette(a = 0.5) { const g = ctx.createRadialGradient(540, 900, 380, 540, 900, 1250); g.addColorStop(0, 'rgba(8,6,24,0)'); g.addColorStop(1, `rgba(8,6,24,${a})`); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800); }
function spark(x, y, r, col = '#FFE3A1') { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.32 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
function shadow(x, y, w) { ctx.save(); ctx.globalAlpha = 0.28; ell(x, y, w, w * 0.16, '#0B0A14'); ctx.restore(); }

/** a main character with a soft light rim so the ink limbs read on any background */
function P(look, st, x, y, s, glow = "rgba(255,238,205,0.9)", blur = 18) {
  shadow(x, y + 6 * s, 150 * s);
  ctx.save(); if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = blur; } person(look, st, x, y, s); if (blur > 30) person(look, st, x, y, s); ctx.restore();
}
function KP(st, x, y, s) { ctx.save(); ctx.shadowColor = 'rgba(255,214,120,0.9)'; ctx.shadowBlur = 26; keeper(st, x, y + Math.sin((st.t || 0) * 2.2) * 14, s); ctx.restore(); }
/** head close-up: place the HEAD centre at (cx, cy) with radius r */
function CU(look, st, cx, cy, r, glow, blur) { const s = r / 138, off = look.kid ? 634 : 822; P(look, st, cx, cy + off * s, s, glow, blur); }

// background kids are drawn once into sprites (fast, and they keep the same rim light)
const sprites = new Map();
const MOODS = ['worried', 'shock', 'sad', 'neutral', 'worried', 'angry', 'shock'];
function sprite(seed, mood) {
  const key = seed + mood; if (sprites.has(key)) return sprites.get(key);
  const k = 0.6, cv = document.createElement('canvas'); cv.width = 512 * k + 60; cv.height = 1024 * k + 40; const g = cv.getContext('2d');
  g.shadowColor = 'rgba(255,238,205,0.85)'; g.shadowBlur = 12; g.translate(30, 30);
  toon(g, extra(seed), { mood, look: [rnd(seed) * 1.6 - 0.8, -0.5], sweat: 0, armL: [8, 6], armR: [8, 6] }, 256 * k, 1000 * k, k);
  sprites.set(key, cv); return cv;
}
function kidSprite(seed, x, y, s, mood) { const cv = sprite(seed, mood || MOODS[seed % MOODS.length]), k = 0.6, q = s / k; ctx.drawImage(cv, x - (256 * k + 30) * q, y - (1000 * k + 30) * q, cv.width * q, cv.height * q); }
function crowdRow(y, s, n, seed0, x0, dx, t, mood) { for (let i = 0; i < n; i++) { const sd = seed0 + i; kidSprite(sd, x0 + i * dx, y + Math.sin(t * 2.2 + sd) * 4 * s, s * (0.92 + 0.16 * rnd(sd + 5)), mood); } }

// ───────── sets ─────────
function phoneProp(on, gold) { return (g, x, y) => { g.save(); g.translate(x, y - 34); g.rotate(-0.12); g.fillStyle = INK; g.beginPath(); g.roundRect(-34, -58, 68, 116, 12); g.fill(); g.fillStyle = gold ? '#FFE08A' : on ? '#BFE2FF' : '#3B4A63'; g.beginPath(); g.roundRect(-27, -50, 54, 100, 7); g.fill(); g.restore(); }; }
function bedroom(t, flash = 0) {
  fill('#5A5F9A');
  for (let i = 0; i < 9; i++) { ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(-60 + i * 150, -400, 70, 1700); }
  // window + storm
  const wx = 610, wy = 280, ww = 360, wh = 470;
  rr(wx - 22, wy - 22, ww + 44, wh + 44, 18); ctx.fillStyle = '#2E2F55'; ctx.fill();
  rr(wx, wy, ww, wh, 8); ctx.fillStyle = flash > 0.05 ? `rgb(${Math.round(lerp(22, 225, flash))},${Math.round(lerp(28, 232, flash))},${Math.round(lerp(64, 255, flash))})` : '#161C40'; ctx.fill();
  ctx.save(); rr(wx, wy, ww, wh, 8); ctx.clip();
  ell(wx + 90, wy + 60, 150, 60, 'rgba(60,70,120,0.9)'); ell(wx + 290, wy + 90, 160, 55, 'rgba(50,60,110,0.9)');
  if (flash > 0.25) { ctx.beginPath(); ctx.moveTo(wx + 210, wy); ctx.lineTo(wx + 150, wy + 170); ctx.lineTo(wx + 215, wy + 170); ctx.lineTo(wx + 140, wy + 400); ctx.lineTo(wx + 290, wy + 120); ctx.lineTo(wx + 225, wy + 120); ctx.lineTo(wx + 270, wy); ctx.closePath(); ctx.fillStyle = '#FFF6C9'; ctx.fill(); }
  ctx.strokeStyle = 'rgba(190,210,255,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const px = wx + rnd(i) * (ww + 80) - 40, py = wy + ((rnd(i + 60) + t * (1.4 + rnd(i) * 0.6)) % 1) * (wh + 60) - 30; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 14, py + 44); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#2E2F55'; ctx.fillRect(wx + ww / 2 - 8, wy, 16, wh); ctx.fillRect(wx, wy + wh / 2 - 8, ww, 16);
  for (const sx of [wx - 70, wx + ww - 20]) { rr(sx, wy - 50, 90, wh + 110, 14); ctx.fillStyle = '#C9566E'; ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(sx + 28, wy - 50, 12, wh + 110); ctx.fillRect(sx + 62, wy - 50, 10, wh + 110); }
  // posters + string lights
  rr(90, 330, 230, 300, 10); ctx.fillStyle = '#F2B23E'; ctx.fill(); circle(205, 440, 62, '#E2574C'); ctx.fillStyle = '#1F2A55'; ctx.fillRect(130, 540, 150, 20); ctx.fillRect(130, 575, 100, 16);
  rr(360, 420, 170, 220, 10); ctx.fillStyle = '#2EA7A0'; ctx.fill(); spark(445, 520, 60, '#FFFFFF');
  ctx.beginPath(); ctx.moveTo(-20, 150); ctx.quadraticCurveTo(540, 300, 1100, 150); ctx.strokeStyle = '#2E2F55'; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, x = lerp(-20, 1100, u), y = 150 + 150 * 4 * u * (1 - u) * 0.5 + 16; circle(x, y, 13, ['#FFD98A', '#FF9A8A', '#9AD8FF'][i % 3]); }
  // floor, rug, bed
  ctx.fillStyle = '#3F3760'; ctx.fillRect(-400, 1250, W + 800, 1100); ctx.fillStyle = '#4A4170'; ctx.fillRect(-400, 1250, W + 800, 22);
  ell(540, 1480, 470, 110, '#7C6BD6'); ell(540, 1480, 380, 80, '#8E7EE0');
  rr(650, 1010, 560, 250, 24); ctx.fillStyle = '#2E2F55'; ctx.fill(); rr(650, 1060, 560, 210, 20); ctx.fillStyle = '#E88A3A'; ctx.fill(); rr(690, 1010, 190, 90, 30); ctx.fillStyle = '#F4EFE4'; ctx.fill();
  rr(-140, 1040, 380, 220, 24); ctx.fillStyle = '#2E2F55'; ctx.fill(); rr(-140, 1090, 380, 180, 20); ctx.fillStyle = '#8A5BD2'; ctx.fill(); rr(10, 1040, 190, 90, 30); ctx.fillStyle = '#F4EFE4'; ctx.fill();
  if (flash > 0) { ctx.fillStyle = `rgba(225,232,255,${flash * 0.5})`; ctx.fillRect(-400, -400, W + 800, H + 800); }
}
function skyBG(t, rise = 0, gy = H) {
  const g = ctx.createLinearGradient(0, 0, 0, Math.min(gy, 1500)); g.addColorStop(0, '#191C4A'); g.addColorStop(0.5, '#4A3D90'); g.addColorStop(0.85, '#C4628C'); g.addColorStop(1, '#F4A77C');
  ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
  for (let i = 0; i < 60; i++) { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i)); circle(rnd(i) * 1200 - 60, rnd(i + 99) * 760 - 40, 2 + rnd(i + 7) * 3.5, `rgba(255,244,214,${a})`); }
  const mg = ctx.createRadialGradient(830, 330, 60, 830, 330, 300); mg.addColorStop(0, 'rgba(255,240,200,0.45)'); mg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = mg; ctx.fillRect(500, 0, 700, 700);
  circle(830, 330, 96, '#FBEFC9'); circle(800, 300, 20, '#EAD9A8'); circle(860, 360, 14, '#EAD9A8'); circle(850, 290, 9, '#EAD9A8');
  for (let i = 0; i < 7; i++) { const x = ((rnd(i + 20) * 1500 + t * (10 + i * 4)) % 1600) - 260, y = 560 + rnd(i + 30) * 620 - rise * (0.6 + rnd(i) * 0.8); cloudPuff(x, y, 0.8 + rnd(i + 40) * 0.9, i % 2 ? 'rgba(255,214,226,0.5)' : 'rgba(214,204,255,0.42)'); }
}
function cloudPuff(x, y, s, col) { ctx.fillStyle = col; for (const [dx, dy, r] of [[-120, 14, 62], [-40, -18, 92], [58, -6, 78], [140, 16, 56]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fill(); } }
function rockBit(x, y, s) { ctx.beginPath(); ctx.moveTo(x - 90 * s, y); ctx.lineTo(x + 90 * s, y); ctx.lineTo(x + 30 * s, y + 120 * s); ctx.lineTo(x - 20 * s, y + 150 * s); ctx.lineTo(x - 60 * s, y + 70 * s); ctx.closePath(); ctx.fillStyle = '#3B3170'; ctx.fill(); rr(x - 96 * s, y - 14 * s, 192 * s, 28 * s, 14 * s); ctx.fillStyle = '#3E8E62'; ctx.fill(); }
/** standing ON the island: dusk sky + a lit grass plane from gy down */
function ground(t, gy = 1130, rise = 0) {
  skyBG(t, rise, gy);
  rockBit(150, gy - 330 + Math.sin(t) * 8 - rise * 0.5, 0.8); rockBit(960, gy - 210 + Math.cos(t * 0.8) * 8 - rise * 0.5, 0.55);
  const g = ctx.createLinearGradient(0, gy, 0, H + 200); g.addColorStop(0, '#6CC487'); g.addColorStop(0.25, '#4FA873'); g.addColorStop(1, '#2A6E52');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-400, gy + 26); ctx.quadraticCurveTo(540, gy - 34, 1480, gy + 26); ctx.lineTo(1480, H + 400); ctx.lineTo(-400, H + 400); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#B5F0B4'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-400, gy + 26); ctx.quadraticCurveTo(540, gy - 34, 1480, gy + 26); ctx.stroke();
  for (let i = 0; i < 16; i++) { const x = rnd(i + 3) * 1200 - 60, y = gy + 70 + rnd(i + 11) * 760; ctx.globalAlpha = 0.16; ell(x, y, 90 + rnd(i) * 80, 16, '#1F5A44'); ctx.globalAlpha = 1; }
  for (let i = 0; i < 22; i++) { const x = rnd(i + 70) * 1160 - 40, y = gy + 40 + rnd(i + 80) * 800, h = 20 + rnd(i) * 16; line([[x - 10, y], [x - 4, y - h], [x, y]], '#8BDB98', 5); line([[x + 2, y], [x + 10, y - h * 0.8], [x + 14, y]], '#8BDB98', 5); }
}
/** the island seen from far away */
function farIsland(t, y, crumble = 0, door = 0) {
  C.island(540, y, 880, { crumble });
  for (let i = 0; i < 18; i++) kidSprite(100 + i, 150 + i * 46 + (rnd(i) - 0.5) * 16, y + 4 + Math.sin(t * 2 + i) * 2, 0.095 + rnd(i + 9) * 0.02);
  if (door > 0) C.glowDoor(540, y, 0.5 * door, 0.2);
}
function beam(x, a = 0.3, w = 300) { ctx.save(); const g = ctx.createLinearGradient(0, 0, 0, 1500); g.addColorStop(0, `rgba(255,226,150,${a})`); g.addColorStop(1, 'rgba(255,226,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * 0.35, -200); ctx.lineTo(x + w * 0.35, -200); ctx.lineTo(x + w * 1.4, 1600); ctx.lineTo(x - w * 1.4, 1600); ctx.closePath(); ctx.fill(); ctx.restore(); }
function bigPhone(x, y, s, rot, msg) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (msg > 0) { const g = ctx.createRadialGradient(0, 0, 60, 0, 0, 420); g.addColorStop(0, `rgba(255,214,120,${0.55 * msg})`); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.fillRect(-440, -440, 880, 880); }
  rr(-150, -290, 300, 580, 44); ctx.fillStyle = '#15131F'; ctx.fill(); rr(-132, -268, 264, 536, 28); ctx.fillStyle = '#26315A'; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '900 64px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('11:47', 0, -190);
  if (msg > 0) { ctx.save(); ctx.scale(eob(msg), eob(msg)); rr(-118, -90, 236, 190, 24); ctx.fillStyle = GOLD; ctx.fill(); ctx.fillStyle = '#15131F'; ctx.font = '900 30px Inter'; ctx.fillText('YOU HAVE', 0, -40); ctx.fillText('BEEN', 0, 0); ctx.font = '900 44px Inter'; ctx.fillText('CHOSEN', 0, 50); ctx.restore(); }
  rr(-40, 236, 80, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
  ctx.restore();
}

const RED = 'rgba(255,48,60,0.98)', TRUTH = 'rgba(255,238,205,0.9)';
function night(a = 0.45) { ctx.fillStyle = `rgba(12,14,48,${a})`; ctx.fillRect(-400, -400, W + 800, H + 800); }
function redWash(a) { if (a <= 0) return; ctx.fillStyle = `rgba(226,40,50,${a})`; ctx.fillRect(-400, -400, W + 800, H + 800); }
function goldWash(a, x = 540, y = 800) { if (a <= 0) return; const g = ctx.createRadialGradient(x, y, 20, x, y, 900); g.addColorStop(0, `rgba(255,236,170,${0.85 * a})`); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800); }

export function buildShots() {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const LEO = LOOKS.leo, ZARA = LOOKS.zara, STRONG = extra(3), FREEZE = extra(7);
  const dropT = Wn('dropped', 7);
  const DAYS = (t) => (t > dropT + 0.15 ? 29 : 30);
  const HUDPOST = () => (lt, d, t) => hud(DAYS(t), 100, 1, 0);

  // 0 · ninety-nine kids picked weapons  (cold open: powers everywhere)
  { const wp = Wn('weapons', 0);
    add({ id: 'S00', at: 0, cam: [540, 1000], zoom: 0.1, note: 'hook: the crowd fires off 99 powers, title + PART 2', draw(lt, d, t) {
      ground(t, 1020);
      crowdRow(1170, 0.3, 15, 500, -40, 88, t, 'angry'); crowdRow(1360, 0.44, 11, 530, -20, 120, t, 'angry');
      for (let i = 0; i < 9; i++) { const ph = (t * 1.6 + i * 0.29) % 1, x = 80 + i * 115, y = 1000 + rnd(i) * 220; if (i % 3 === 0) C.iceBurst(x, y, 0.7 * ph, 1); else if (i % 3 === 1) C.puff(x, y, 0.6, ph * 2); else spark(x, y - ph * 90, 46 * (1 - ph), '#FF7A6B'); }
      if (t > wp) { const k = seg(t, wp, wp + 0.5); for (let i = 0; i < 18; i++) { const a = -Math.PI * (0.05 + 0.9 * rnd(i + 40)), r = 60 + k * 700 * (0.5 + rnd(i)); spark(540 + Math.cos(a) * r, 1150 + Math.sin(a) * r, (18 + 18 * rnd(i)) * (1 - k * 0.6), ['#FF7A6B', '#8FE3FF', '#9BE08A', '#FFD43B'][i % 4]); } }
      crowdRow(1640, 0.62, 8, 560, 10, 170, t, 'angry');
    }, post(lt) { txt('100 KIDS.', 540, 330, 116, '#FFFFFF', eob(seg(lt, 0.05, 0.3))); txt('1 DOOR HOME.', 540, 460, 116, GOLD, eob(seg(lt, 0.2, 0.45))); pill('PART 2', 540, 595, 44, '#E2574C', '#FFFFFF', eob(seg(lt, 0.4, 0.65))); } });
    cue(0.02, 'boom', { gain: 0.8 }); cue(0.1, 'ice', { gain: 0.6 }); cue(0.6, 'zip', { gain: 0.5 }); cue(wp, 'slam'); cue(wp + 0.05, 'sparkle', { dur: 0.8 }); }

  // 1 · one kid picked this.  (everything goes dark, Leo alone in a beam)
  { const st = cut(1), th = Wn('this', 1);
    add({ id: 'S01', at: st, cam: [540, 1000], zoom: 0.22, note: 'dark: Leo alone in a spotlight, gold ? pops on THIS', draw(lt, d, t) {
      ground(t, 1060); night(0.72); beam(540, 0.42, 260);
      crowdRow(1250, 0.34, 13, 600, -10, 92, t, 'neutral'); night(0.35); beam(540, 0.25, 200);
      P(LEO, { mood: 'neutral', look: [0, -0.4], blink: blink(t, 1), armL: [10, 8], armR: [10, 8] }, 540, 1660, 0.92, 'rgba(255,226,150,0.95)', 26);
    }, post(lt, d, t) { hud(30, 100); if (t > th) { const p = eob(seg(t, th, th + 0.3)); ctx.save(); ctx.translate(540, 700); ctx.scale(p, p); circle(0, 0, 120, GOLD); ctx.lineWidth = 12; ctx.strokeStyle = '#15131F'; ctx.stroke(); ctx.restore(); txt('?', 540, 712, 170, '#15131F', p, 0); } } });
    cue(st, 'whoosh'); cue(st + 0.05, 'riser', { dur: th - st, gain: 0.6 }); cue(th, 'pop'); cue(th + 0.02, 'tock'); }

  // 2 · Leo: I want to know when someone is lying.
  { const st = cut(2), ly = Wn('lying', 2);
    add({ id: 'S02', at: st, cam: [540, 800], zoom: 0.16, note: 'Leo close-up, calm, eyes narrow on LYING', draw(lt, d, t) {
      ground(t, 980); vignette(0.55); beam(540, 0.22, 260);
      CU(LEO, { mood: t > ly ? 'sly' : 'neutral', look: [0, -0.3], talk: say(2, t), blink: blink(t), armL: [10, 8], armR: [10, 8] }, 540, 800, 236);
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(ly, 'tock', { gain: 0.8 }); }

  // 3 · Keeper: Ha! Granted. Enjoy your useless little gift.
  { const st = cut(3), gr = Wn('granted', 3), us = Wn('useless', 3);
    add({ id: 'S03', at: st, cam: [540, 760], zoom: 0.1, note: 'the Keeper laughs, then flicks a gold spark at Leo', draw(lt, d, t) {
      skyBG(t); beam(540, 0.3, 380); vignette(0.45);
      const g = t > gr, u = t > us;
      KP({ eye: u ? 'sly' : g ? 'open' : 'wide', eyeLook: [g ? -0.6 : 0, 0.6], sand: 0.7, armL: g ? [60, 60] : [150, 20], armR: g ? [95, -40] : [150, 20], lean: g ? -4 : Math.sin(t * 14) * 4, t }, 540, 2440, 1.85);
      if (g) { const k = seg(t, gr, gr + 0.45); spark(lerp(330, -60, k), lerp(1050, 1400, k), 46 * (1 - k * 0.3)); }
    }, post: HUDPOST() });
    cue(st, 'boing', { gain: 0.7 }); cue(gr, 'zip'); cue(gr + 0.05, 'sparkle', { dur: 0.6 }); cue(us, 'thud', { gain: 0.5 }); }

  // 4 · Leo's eyes flashed gold
  { const st = cut(4), gd = Wn('gold', 4);
    add({ id: 'S04', at: st, cam: [540, 760], zoom: 0.22, note: 'extreme close-up: Leo eyes flash gold on GOLD', draw(lt, d, t) {
      fill('#141233'); const k = seg(t, gd - 0.1, gd + 0.25);
      goldWash(k * (0.7 + 0.3 * Math.sin(t * 8)), 540, 760);
      CU(LEO, { mood: k > 0 ? 'shock' : 'neutral', look: [0, 0], blink: k > 0 ? 0 : (lt > 0.4 && lt < 0.6 ? 1 : 0), gold: k, armL: [10, 8], armR: [10, 8] }, 540, 760, 300, k > 0 ? 'rgba(255,214,120,0.95)' : undefined, k > 0 ? 40 : 18);
      if (k > 0) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t, r = 260 + k * 320 * (0.5 + rnd(i)); spark(540 + Math.cos(a) * r, 760 + Math.sin(a) * r, 14 + 18 * rnd(i + 3)); }
    }, post(lt, d, t) { bars(eo(seg(lt, 0, 0.25))); const f = 1 - seg(t, gd, gd + 0.35); if (t > gd && f > 0) { ctx.fillStyle = `rgba(255,248,220,${f * 0.8})`; ctx.fillRect(0, 0, W, H); } hud(30, 100); } });
    cue(st, 'riser', { dur: gd - st }); cue(gd, 'boom', { gain: 0.7 }); cue(gd + 0.02, 'sparkle', { dur: 1.0 }); }

  // 5 · and from now on, every lie would glow red.
  { const st = cut(5), rd = Wn('red', 5);
    add({ id: 'S05', at: st, cam: [540, 1000], zoom: 0.1, note: 'demo: a row of kids, one of them glows red on RED', draw(lt, d, t) {
      ground(t, 1060); vignette(0.4);
      crowdRow(1240, 0.36, 12, 640, -20, 100, t, 'neutral');
      const k = seg(t, rd - 0.05, rd + 0.3);
      for (const [x, sd] of [[200, 3001], [880, 3003]]) P(extra(sd), { mood: 'neutral', look: [0, 0], blink: blink(t, sd) }, x, 1720, 0.82);
      P(extra(3002), { mood: k > 0 ? 'smug' : 'neutral', look: [-0.4, 0], blink: blink(t, 2) }, 540, 1760, 0.95, k > 0 ? RED : TRUTH, k > 0 ? 60 : 18);
    }, post(lt, d, t) { hud(30, 100); redWash(0.18 * (t > rd ? 1 - seg(t, rd, rd + 0.6) : 0)); } });
    cue(st, 'whoosh'); cue(rd, 'slam', { gain: 0.7 }); cue(rd + 0.02, 'heartbeat', { gain: 0.6 }); }

  // 6 · strength kid: He picked nothing! Easy win.
  { const st = cut(6), ez = Wn('easy', 6);
    add({ id: 'S06', at: st, cam: [540, 900], zoom: 0.08, note: 'strength kid laughs and points; Leo small, crowd laughs', draw(lt, d, t) {
      ground(t, 1040); crowdRow(1190, 0.32, 14, 660, -30, 90, t, 'smug');
      P(LEO, { mood: 'worried', sweat: 0, look: [-0.8, -0.3], blink: blink(t, 1), armL: [10, 8], armR: [10, 8] }, 820, 1700, 0.72);
      P(STRONG, { mood: t > ez ? 'smug' : 'laugh', talk: say(6, t), look: [0.8, 0], armL: [30, 40], armR: [lerp(30, 95, eo(seg(lt, 0, 0.3))), 0], lean: Math.sin(t * 12) * 3 }, 360, 1720, 1.25, 'rgba(255,170,130,0.95)');
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(st + 0.15, 'boing', { gain: 0.5 }); }

  // 7 · that night, the island dropped again.
  { const st = cut(7);
    add({ id: 'S07', at: st, cam: [540, 1000], zoom: 0.05, note: 'night: the island drops, counter flips to 29', draw(lt, d, t) {
      const dr = eio(seg(t, dropT, dropT + 0.7)), shk = (t > dropT && t < dropT + 0.9) ? Math.sin(t * 80) * 10 : 0;
      skyBG(t, dr * 160); cloudPuff(200, 1600 - dr * 120, 2.2, 'rgba(255,214,226,0.45)'); cloudPuff(900, 1740 - dr * 120, 2.4, 'rgba(214,204,255,0.4)');
      ctx.save(); ctx.translate(shk, 0); farIsland(t, 940 + dr * 110, seg(t, dropT, dropT + 1.2), 0.6); ctx.restore();
      night(0.5);
    }, post(lt, d, t) { const f = t > dropT + 0.15, p = f ? lerp(1.35, 1, seg(t, dropT + 0.15, dropT + 0.5)) : 1; hud(DAYS(t), 100, p, f ? 0.5 + 0.5 * Math.sin(t * 14) * (1 - seg(t, dropT + 0.6, dropT + 1.4)) : 0); } });
    cue(st, 'whoosh'); cue(dropT, 'rumble', { dur: 1.5 }); cue(dropT + 0.15, 'slam'); }

  // 8 · freeze girl: Hey, Leo. Let's team up. I would never hurt you.
  { const st = cut(8), nv = Wn('never', 8);
    add({ id: 'S08', at: st, cam: [540, 950], zoom: 0.1, note: 'the freeze girl offers a deal; she glows RED on NEVER', draw(lt, d, t) {
      ground(t, 1060); night(0.45);
      const k = seg(t, nv - 0.05, nv + 0.3);
      P(LEO, { mood: k > 0 ? 'worried' : 'neutral', sweat: 0, look: [-0.8, -0.3], blink: k > 0 ? 0 : blink(t, 1), gold: k, armL: [10, 8], armR: [10, 8] }, 790, 1720, 1.0);
      P(FREEZE, { mood: k > 0.5 ? 'sly' : 'happy', talk: say(8, t), look: [0.8, -0.1], armL: [10, 8], armR: [lerp(10, 80, eo(seg(lt, 0.2, 0.5))), -10], lean: 4 }, 320, 1740, 1.12, k > 0 ? RED : 'rgba(160,230,255,0.9)', k > 0 ? 60 : 18);
    }, post(lt, d, t) { hud(DAYS(t), 100); redWash(0.2 * (t > nv ? 1 - seg(t, nv, nv + 0.6) : 0)); } });
    cue(st, 'whoosh'); cue(nv, 'slam', { gain: 0.8 }); cue(nv + 0.05, 'heartbeat'); }

  // 9 · Leo: Red. She's lying.
  { const st = cut(9);
    add({ id: 'S09', at: st, cam: [540, 800], zoom: 0.16, note: 'Leo close-up, gold eyes, red light on his face', draw(lt, d, t) {
      ground(t, 980); night(0.55); redWash(0.16 + 0.06 * Math.sin(t * 6)); vignette(0.55);
      CU(LEO, { mood: 'worried', sweat: 0, look: [-0.6, 0], talk: say(9, t), gold: 1, armL: [10, 8], armR: [10, 8] }, 540, 800, 236, 'rgba(255,214,120,0.9)');
    }, post: HUDPOST() });
    cue(st, 'whoosh'); }

  // 10 · Zara: Leo, stay close. I'll get us both home.
  { const st = cut(10);
    add({ id: 'S10', at: st, cam: [540, 900], zoom: 0.1, note: 'Zara steps in, hand out to Leo, warm (no red)', draw(lt, d, t) {
      ground(t, 1040); night(0.4); C.glowDoor(540, 1060, 0.6, 0.3);
      P(LEO, { mood: 'worried', sweat: 0, look: [-0.8, -0.6], blink: blink(t, 1), gold: 1, armL: [10, 8], armR: [10, 8] }, 760, 1760, 0.95);
      P(ZARA, { mood: 'neutral', look: [0.7, 0.4], talk: say(10, t), blink: blink(t), armL: [10, 8], armR: [lerp(10, 70, eo(seg(lt, 0.2, 0.6))), -20], lean: 3 }, 330, 1820, 1.15, 'rgba(201,168,245,0.95)');
    }, post: HUDPOST() });
    cue(st, 'whoosh'); }

  // 11 · Leo: No glow. She means it.
  { const st = cut(11), mn = Wn('means', 11);
    add({ id: 'S11', at: st, cam: [540, 800], zoom: 0.14, note: 'Leo close-up, relief, a small smile', draw(lt, d, t) {
      ground(t, 980); night(0.4); vignette(0.45);
      CU(LEO, { mood: t > mn ? 'happy' : 'neutral', look: [0.5, 0.2], talk: say(11, t), gold: 0.8, armL: [10, 8], armR: [10, 8] }, 540, 800, 236);
    }, post: HUDPOST() });
    cue(st, 'whoosh', { gain: 0.6 }); cue(mn, 'sparkle', { dur: 0.6, gain: 0.5 }); }

  // 12 · Keeper: Remember, children. The door opens for one player.
  { const st = cut(12), dr = Wn('door', 12), one = Wn('one', 12);
    add({ id: 'S12', at: st, cam: [540, 900], zoom: 0.1, note: 'morning: the Keeper beside the door, a gold 1 pops', draw(lt, d, t) {
      ground(t, 1150); ell(540, 1215, 420, 110, '#5DB57C'); ell(540, 1190, 330, 80, '#74CC8E');
      C.glowDoor(540, 1190, 1.4, 0.12 + 0.2 * seg(t, dr, dr + 0.5));
      KP({ eye: 'open', eyeLook: [0.7, 0.3], armL: [20, 20], armR: [100, t > dr ? 40 : 0], lean: 4, t }, 190, 1330, 0.62);
      if (t > one) { const p = eob(seg(t, one, one + 0.25)); ctx.save(); ctx.translate(850, 720); ctx.scale(p, p); circle(0, 0, 130, GOLD); ctx.lineWidth = 12; ctx.strokeStyle = '#15131F'; ctx.stroke(); ctx.restore(); txt('1', 850, 728, 190, '#15131F', p, 0); }
      crowdRow(1640, 0.52, 9, 700, -30, 150, t, 'worried');
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(dr, 'sparkle', { dur: 1.0 }); cue(one, 'pop'); cue(one + 0.02, 'tock'); }

  // 13 · Keeper: And I never lie.
  { const st = cut(13);
    add({ id: 'S13', at: st, cam: [540, 800], zoom: 0.14, note: 'hourglass close-up, sly eye', draw(lt, d, t) {
      fill('#141233'); const g = ctx.createRadialGradient(540, 820, 80, 540, 820, 900); g.addColorStop(0, 'rgba(255,200,110,0.4)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
      ctx.save(); ctx.translate(540, 860 + Math.sin(t * 2) * 10); ctx.scale(1.55, 1.55); ctx.shadowColor = 'rgba(255,214,120,0.9)'; ctx.shadowBlur = 30; hourglass({ eye: 'sly', look: [0, 0.3], sand: 0.62 }, t); ctx.restore();
    }, post(lt, d, t) { bars(eo(seg(lt, 0, 0.25))); hud(DAYS(t), 100); } });
    cue(st, 'whoosh'); cue(st + 0.1, 'tock', { gain: 0.7 }); }

  // 14 · And the Keeper glowed red.
  { const st = cut(14), rd = Wn('red', 14);
    add({ id: 'S14', at: st, cam: [540, 800], zoom: 0.18, note: 'THE TWIST: the hourglass glows red on RED', draw(lt, d, t) {
      fill('#141233'); const k = seg(t, rd - 0.1, rd + 0.3), sh = t > rd && t < rd + 0.6 ? Math.sin(t * 70) * 10 : 0;
      const g = ctx.createRadialGradient(540, 820, 80, 540, 820, 950); g.addColorStop(0, `rgba(${Math.round(lerp(255, 255, k))},${Math.round(lerp(200, 50, k))},${Math.round(lerp(110, 60, k))},0.5)`); g.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
      ctx.save(); ctx.translate(540 + sh, 860); ctx.scale(1.7, 1.7); ctx.shadowColor = k > 0 ? RED : 'rgba(255,214,120,0.9)'; ctx.shadowBlur = k > 0 ? 70 : 30; hourglass({ eye: k > 0 ? 'wide' : 'sly', look: [0, 0.3], sand: 0.62 }, t); if (k > 0) hourglass({ eye: 'wide', look: [0, 0.3], sand: 0.62 }, t); ctx.restore();
      redWash(0.3 * k * (0.75 + 0.25 * Math.sin(t * 9)));
    }, post(lt, d, t) { bars(1); hud(DAYS(t), 100, 1, t > rd ? 1 : 0); const f = 1 - seg(t, rd, rd + 0.3); if (t > rd && f > 0) { ctx.fillStyle = `rgba(255,220,220,${f * 0.7})`; ctx.fillRect(0, 0, W, H); } } });
    cue(st, 'riser', { dur: rd - st }); cue(rd, 'boom'); cue(rd + 0.02, 'slam'); cue(rd + 0.5, 'heartbeat'); }

  // 15 · Leo: Zara. The door isn't for just one player.
  { const st = cut(15), is = Wn("isn't", 15);
    add({ id: 'S15', at: st, cam: [540, 820], zoom: 0.1, note: 'two-shot: Leo grabs Zara, gold eyes, she turns', draw(lt, d, t) {
      ground(t, 1040); C.glowDoor(540, 1060, 0.7, 0.3); vignette(0.4);
      P(ZARA, { mood: t > is ? 'shock' : 'worried', sweat: 0, look: [-0.7, 0.3], blink: blink(t) }, 790, 1900, 1.15, 'rgba(201,168,245,0.95)');
      P(LEO, { mood: 'shock', look: [0.9, -0.5], talk: say(15, t), gold: 1, armL: [10, 8], armR: [lerp(10, 75, eo(seg(lt, 0, 0.3))), 10], lean: 3 }, 300, 1800, 1.12);
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(is, 'thud', { gain: 0.5 }); }

  // 16 · Keeper: Clever boy. Now you know too much.
  { const st = cut(16), mu = Wn('much', 16);
    add({ id: 'S16', at: st, cam: [460, 950], zoom: 0.14, note: 'the Keeper looms over Leo, glowing red, light dims', draw(lt, d, t) {
      ground(t, 1100); night(0.35 + 0.3 * seg(lt, 0, d)); vignette(0.55);
      ctx.save(); ctx.shadowColor = RED; ctx.shadowBlur = 50; keeper({ eye: t > mu ? 'wide' : 'sly', eyeLook: [-0.8, 0.7], sand: 0.45, armL: [30, 30], armR: [lerp(60, 120, seg(t, mu, mu + 0.4)), 30], lean: -10 - 4 * seg(lt, 0, d), t }, 770, 1640 + Math.sin(t * 2.2) * 14, 1.18); ctx.restore();
      P(LEO, { mood: 'shock', look: [0.8, -0.9], gold: 1, armL: [20, 60], armR: [20, 60] }, 300, 1680, 0.9);
    }, post(lt, d, t) { hud(DAYS(t), 100, 1, 0.5 + 0.5 * Math.sin(t * 10)); redWash(0.25 * (t > mu ? 1 - seg(t, mu, mu + 0.7) : 0)); } });
    cue(st, 'whoosh'); for (let k = 0; k < 3; k++) cue(st + 0.3 + k * 0.55, 'tock', { gain: 1.1 }); cue(mu, 'boom', { gain: 0.8 }); cue(mu + 0.3, 'heartbeat'); }

  // 17 · end card: would you tell the others?
  { const st = cut(17);
    add({ id: 'S17', at: st, cam: [540, 1000], zoom: 0.06, note: 'end card: would you tell the others? comment YES or NO, follow for part 3', draw(lt, d, t) {
      skyBG(t); night(0.4); vignette(0.55); ell(540, 1640, 520, 120, '#4FA873'); ell(540, 1620, 420, 86, '#6CC487');
      C.glowDoor(540, 1610, 1.0, 0.3);
      P(LEO, { mood: 'sly', look: [0, -0.3], blink: blink(t), gold: 1, armL: [10, 8], armR: [10, 8] }, 320, 1660, 0.62);
      P(ZARA, { mood: 'worried', sweat: 0, look: [-0.4, 0], blink: blink(t, 1) }, 790, 1660, 0.62, 'rgba(201,168,245,0.95)');
    }, post(lt, d, t) {
      txt('WOULD YOU TELL', 540, 420, 112, '#FFFFFF', eob(seg(lt, 0.05, 0.3))); txt('THE OTHERS?', 540, 560, 124, GOLD, eob(seg(lt, 0.25, 0.5)));
      const p2 = eob(seg(lt, 1.35, 1.6)); pill('COMMENT YES OR NO', 540, 790, 58, '#FFFFFF', '#15131F', p2);
      if (p2 > 0) { const b = Math.abs(Math.sin(t * 5)) * 18; ctx.beginPath(); ctx.moveTo(500, 890 + b); ctx.lineTo(580, 890 + b); ctx.lineTo(540, 950 + b); ctx.closePath(); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#15131F'; ctx.stroke(); }
      pill('FOLLOW FOR PART 3', 540, 1090, 66, '#E2574C', '#FFFFFF', eob(seg(lt, 2.4, 2.65)) * (1 + 0.04 * Math.sin(t * 7)));
      hud(DAYS(t), 100);
    } });
    cue(st, 'whoosh'); cue(st + 0.1, 'pop'); cue(st + 0.3, 'pop'); cue(st + 1.35, 'pop'); cue(st + 2.4, 'sparkle', { dur: 1 }); cue(st + 2.4, 'thud', { gain: 0.6 }); }

  return { shots: S, cues: CUES };
}
