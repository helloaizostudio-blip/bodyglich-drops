// 100 KIDS. 1 DOOR HOME. · PART 1 — the shot list. One shot per line of dialogue (some lines get two).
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
function P(look, st, x, y, s, glow = 'rgba(255,238,205,0.9)') {
  shadow(x, y + 6 * s, 150 * s);
  ctx.save(); if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; } person(look, st, x, y, s); ctx.restore();
}
function KP(st, x, y, s) { ctx.save(); ctx.shadowColor = 'rgba(255,214,120,0.9)'; ctx.shadowBlur = 26; keeper(st, x, y + Math.sin((st.t || 0) * 2.2) * 14, s); ctx.restore(); }
/** head close-up: place the HEAD centre at (cx, cy) with radius r */
function CU(look, st, cx, cy, r, glow) { const s = r / 138, off = look.kid ? 634 : 822; P(look, st, cx, cy + off * s, s, glow); }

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

export function buildShots() {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const LEO = LOOKS.leo, ZARA = LOOKS.zara;
  const HUDPOST = (days = 30) => () => hud(days, 100, 1, 0);

  // 0 · the night of the storm
  { const fs = Wn('storm', 0);
    add({ id: 'S00', at: 0, cam: [540, 950], zoom: 0.08, note: 'bedroom, storm, lightning on "storm" + title', draw(lt, d, t) {
      const f = t > fs ? Math.max(0, 1 - (t - fs) / 0.55) * (Math.floor(t * 22) % 2 ? 1 : 0.55) : 0, lit = t > fs;
      bedroom(t, f);
      P(ZARA, { mood: lit ? 'shock' : 'neutral', look: lit ? [0.9, -0.6] : [0.2, 0.7], blink: blink(t), armL: [8, 6], armR: [22, 118], holdR: phoneProp(true) }, 300, 1470, 0.66);
      P(LEO, { mood: lit ? 'shock' : 'happy', look: lit ? [0.6, -0.7] : [-0.2, 0.7], blink: blink(t, 1), armL: [22, 118], armR: [8, 6], holdL: phoneProp(true) }, 760, 1470, 0.66);
    }, post(lt) { const p = eob(seg(lt, 0.08, 0.38)); txt('100 KIDS.', 540, 330, 124, '#FFFFFF', p); txt('1 DOOR HOME.', 540, 470, 124, GOLD, eob(seg(lt, 0.3, 0.6))); pill('PART 1', 540, 610, 44, '#E2574C', '#FFFFFF', eob(seg(lt, 0.55, 0.8))); } });
    cue(0.02, 'rain', { dur: cut(4) }); cue(fs, 'thunder'); cue(0.1, 'pop'); cue(0.32, 'pop'); }

  // 1 · every phone on Earth buzzed at once
  { const st = cut(1), bz = Wn('buzzed', 1);
    add({ id: 'S01', at: st, cam: [540, 900], zoom: 0.1, note: 'two phones close-up, shake, CHOSEN message', draw(lt, d, t) {
      fill('#2B2D5C'); for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(-60 + i * 160, -400, 80, 2700); }
      const on = seg(t, bz - 0.05, bz + 0.2), sh = on > 0 ? Math.sin(t * 75) * 9 * (1 - seg(t, bz + 0.9, bz + 1.4) * 0.6) : 0;
      if (on > 0) for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(540 + sx * 250, 900, 330 + k * 46 + (t * 120) % 46, sx > 0 ? -0.5 : Math.PI - 0.5, sx > 0 ? 0.5 : Math.PI + 0.5); ctx.strokeStyle = `rgba(255,214,120,${0.5 - k * 0.14})`; ctx.lineWidth = 10; ctx.stroke(); }
      bigPhone(310 + sh, 930, 1.05, -0.1, on); bigPhone(770 - sh, 860, 1.05, 0.09, on);
    } });
    cue(st, 'whoosh'); cue(bz - 0.02, 'buzz', { dur: 1.1 }); cue(bz + 0.1, 'pop'); }

  // 2 · Zara: my phone just said I've been chosen
  { const st = cut(2);
    add({ id: 'S02', at: st, cam: [460, 800], zoom: 0.08, note: 'Zara reads her phone, Leo behind', draw(lt, d, t) {
      ctx.save(); ctx.translate(-380, -330); ctx.scale(1.5, 1.5); bedroom(t, 0); ctx.restore(); ctx.fillStyle = 'rgba(20,16,50,0.25)'; ctx.fillRect(-400, -400, W + 800, H + 800);
      P(LEO, { mood: 'worried', sweat: 0, look: [-0.8, -0.2], blink: blink(t, 1), armL: [22, 118], holdL: phoneProp(true, true) }, 860, 1760, 0.95);
      P(ZARA, { mood: 'worried', sweat: 0, look: lt < 0.5 ? [0.7, 0] : [0.3, 0.7], talk: say(2, t), blink: blink(t), armL: [8, 6], armR: [30, 128], holdR: phoneProp(true, true), swing: Math.sin(t * 3) * 0.05 }, 400, 1900, 1.18);
    } });
    cue(st, 'whoosh'); }

  // 3 · Leo: mine too. wait, why is it glowing?
  { const st = cut(3), gl = Wn('wait', 3), end = cut(4);
    add({ id: 'S03', at: st, cam: [540, 820], zoom: 0.14, note: 'Leo, phone glows gold then whites out', draw(lt, d, t) {
      ctx.save(); ctx.translate(-700, -330); ctx.scale(1.5, 1.5); bedroom(t, 0); ctx.restore(); ctx.fillStyle = 'rgba(20,16,50,0.25)'; ctx.fillRect(-400, -400, W + 800, H + 800);
      const g = seg(t, gl, end), sh = g > 0 ? Math.sin(t * 60) * 6 * g : 0;
      P(LEO, { mood: g > 0 ? 'shock' : 'neutral', look: g > 0 ? [-0.5, 0.8] : [-0.7, 0], talk: say(3, t), blink: g > 0 ? 0 : blink(t), armL: [34, 122], armR: [8, 6], holdL: phoneProp(true, true) }, 560 + sh, 1700, 1.38, g > 0 ? 'rgba(255,220,130,0.95)' : undefined);
      if (g > 0) { const rg = ctx.createRadialGradient(385, 1180, 10, 385, 1180, 200 + g * 1500); rg.addColorStop(0, `rgba(255,246,210,${0.9 * Math.min(1, g * 2.5)})`); rg.addColorStop(0.5, `rgba(255,214,120,${0.55 * g})`); rg.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = rg; ctx.fillRect(-400, -400, W + 800, H + 800);
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t, r = 120 + g * 700 * (0.5 + rnd(i)); spark(385 + Math.cos(a) * r, 1180 + Math.sin(a) * r, 16 + 20 * rnd(i + 3)); } }
    }, post(lt, d, t) { const w = seg(t, end - 0.45, end - 0.02); if (w > 0) { ctx.fillStyle = `rgba(255,252,240,${w * w})`; ctx.fillRect(0, 0, W, H); } } });
    cue(st, 'whoosh'); cue(gl, 'riser', { dur: end - gl }); cue(gl + 0.1, 'sparkle', { dur: 1.0 }); cue(end - 0.05, 'boom'); }

  // 4 · they woke up on an island, floating in the sky
  { const st = cut(4), isl = Wn('island', 4);
    add({ id: 'S04', at: st, cam: [540, 1000], zoom: 0.16, note: 'white fades to the floating island', draw(lt, d, t) {
      skyBG(t); cloudPuff(200, 1560, 2.2, 'rgba(255,214,226,0.55)'); cloudPuff(900, 1700, 2.4, 'rgba(214,204,255,0.5)');
      farIsland(t, 1010 + Math.sin(t * 1.2) * 14);
      cloudPuff(((t * 30) % 1500) - 200, 1320, 1.5, 'rgba(255,230,236,0.7)');
    }, post(lt, d, t) { const w = 1 - seg(lt, 0, 0.7); if (w > 0) { ctx.fillStyle = `rgba(255,252,240,${w})`; ctx.fillRect(0, 0, W, H); } } });
    cue(st + 0.1, 'slide', { dur: 2.4 }); cue(isl, 'sparkle', { dur: 1.2 }); }

  // 5 · with ninety-eight other kids
  { const st = cut(5);
    add({ id: 'S05', at: st, cam: [540, 1000], zoom: 0.05, note: 'pan across the crowd of kids', draw(lt, d, t) {
      const pan = -lt * 70; ground(t, 1060);
      crowdRow(1210, 0.3, 16, 200, -60 + pan * 0.5, 84, t); crowdRow(1370, 0.42, 12, 230, -40 + pan * 0.75, 118, t); crowdRow(1590, 0.6, 9, 260, 20 + pan, 168, t);
    }, post(lt) { hud(null, 100, eob(seg(lt, 0.5, 0.8))); } });
    cue(st, 'whoosh'); cue(st + 0.5, 'pop'); }

  // 6 · Leo: Zara? where are we?
  { const st = cut(6);
    add({ id: 'S06', at: st, cam: [500, 780], zoom: 0.1, note: 'Leo close-up, scared, Zara beside him', draw(lt, d, t) {
      ground(t, 1000); crowdRow(1130, 0.3, 14, 300, -20, 90, t);
      P(ZARA, { mood: 'worried', sweat: 0, look: [Math.sin(lt * 3) * 0.8, -0.4], blink: blink(t) }, 850, 1900, 1.15);
      CU(LEO, { mood: 'worried', look: [lt < 0.55 ? 0.8 : -0.8, -0.2], talk: say(6, t), armL: [30, 70], armR: [30, 70] }, 440, 800, 220);
    }, post() { hud(null, 100); } });
    cue(st, 'whoosh'); }

  // 7 · Keeper: welcome, little ones! / I am the Keeper, and this is my game
  { const st = cut(7), st2 = Wn('I', 7) - 0.1, gm = Wn('game', 7);
    add({ id: 'S07', at: st, cam: [540, 800], zoom: 0.06, note: 'the Keeper descends in a beam of light', draw(lt, d, t) {
      ground(t, 1120); const k = eo(seg(lt, 0, 0.7)); beam(540, 0.36 * k, 300);
      crowdRow(1290, 0.34, 13, 330, -10, 92, t, 'shock');
      KP({ eye: 'open', eyeLook: [0, 0.5], armL: [lerp(20, 135, k), 10], armR: [lerp(20, 135, k), 10], t }, 540, lerp(100, 1090, k), 0.95);
      for (let i = 0; i < 14; i++) { const u = (rnd(i) + t * 0.3) % 1; spark(540 + (rnd(i + 5) - 0.5) * 520, 200 + u * 900, 10 + 12 * rnd(i + 9)); }
      P(LEO, { mood: 'shock', look: [0.3, -1] }, 250, 1660, 0.6); P(ZARA, { mood: 'shock', look: [-0.3, -1] }, 830, 1680, 0.6);
    }, post() { hud(null, 100); } });
    add({ id: 'S07b', at: st2, cam: [540, 760], zoom: 0.1, note: 'low angle on the Keeper: this is my game', draw(lt, d, t) {
      skyBG(t); beam(540, 0.3, 380); vignette(0.45);
      const g = t > gm; KP({ eye: g ? 'sly' : 'open', eyeLook: [0, 0.6], sand: 0.72, armL: g ? [140, 20] : [60, 60], armR: g ? [140, 20] : [100, 40], lean: Math.sin(t * 2) * 2, t }, 540, 2440, 1.85);
    }, post() { hud(null, 100); } });
    cue(st, 'boom', { gain: 0.8 }); cue(st + 0.05, 'sparkle', { dur: 1.2 }); cue(st2, 'whoosh'); cue(gm, 'thud'); }

  // 8 · every day, my island sinks a little lower
  { const st = cut(8), sk = Wn('sinks', 8);
    add({ id: 'S08', at: st, cam: [540, 1000], zoom: 0.04, note: 'the island drops, rocks crumble, clouds rise', draw(lt, d, t) {
      const dr = eio(seg(t, sk, sk + 0.7)), shk = (t > sk && t < sk + 0.9) ? Math.sin(t * 80) * 9 : 0;
      skyBG(t, dr * 160); cloudPuff(200, 1600 - dr * 120, 2.2, 'rgba(255,214,226,0.55)'); cloudPuff(900, 1740 - dr * 120, 2.4, 'rgba(214,204,255,0.5)');
      ctx.save(); ctx.translate(shk, 0); farIsland(t, 940 + dr * 110, seg(t, sk, sk + 1.2)); ctx.restore();
      if (t > sk) for (const sx of [170, 910]) { const a = eob(seg(t, sk, sk + 0.3)); ctx.save(); ctx.translate(sx, 620 + ((t * 160) % 60)); ctx.scale(a, a); ctx.beginPath(); ctx.moveTo(-46, -40); ctx.lineTo(46, -40); ctx.lineTo(0, 46); ctx.closePath(); ctx.fillStyle = '#E2574C'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#15131F'; ctx.stroke(); ctx.restore(); }
    }, post() { hud(null, 100); } });
    cue(st, 'whoosh'); cue(sk, 'rumble', { dur: 1.5 }); cue(sk + 0.15, 'thud'); }

  // 9 · in thirty days, it's gone
  { const st = cut(9), th = Wn('thirty', 9), gn = Wn('gone', 9);
    add({ id: 'S09', at: st, cam: [540, 800], zoom: 0.14, note: 'hourglass close-up, 30 DAYS counter slams in', draw(lt, d, t) {
      fill('#141233'); const g = ctx.createRadialGradient(540, 820, 80, 540, 820, 900); g.addColorStop(0, 'rgba(255,200,110,0.4)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
      ctx.save(); ctx.translate(540, 860 + Math.sin(t * 2) * 10); ctx.scale(1.55, 1.55); ctx.shadowColor = 'rgba(255,214,120,0.9)'; ctx.shadowBlur = 30; hourglass({ eye: t > gn ? 'sly' : 'open', look: [0, 0.3], sand: lerp(0.75, 0.5, seg(lt, 0, d)) }, t); ctx.restore();
      if (t > gn) { ctx.fillStyle = `rgba(226,60,60,${0.22 * (1 - seg(t, gn, gn + 0.6))})`; ctx.fillRect(-400, -400, W + 800, H + 800); }
    }, post(lt, d, t) { bars(eo(seg(lt, 0, 0.25))); const p = t > th ? eob(seg(t, th, th + 0.25)) : 0; hud(30, 100, p * lerp(1.35, 1, seg(t, th + 0.25, th + 0.6)), t > th ? 0.5 + 0.5 * Math.sin(t * 14) : 0); } });
    cue(st, 'whoosh'); cue(th, 'slam'); cue(gn, 'boom', { gain: 0.8 }); cue(gn + 0.3, 'heartbeat'); }

  // 10 · Zara: so how do we get home?
  { const st = cut(10);
    add({ id: 'S10', at: st, cam: [560, 800], zoom: 0.1, note: 'Zara steps up, determined', draw(lt, d, t) {
      ground(t, 1040); crowdRow(1170, 0.3, 14, 360, -30, 92, t);
      P(LEO, { mood: 'worried', sweat: 0, look: [0.8, -0.6], blink: blink(t, 1) }, 250, 1800, 0.95);
      P(ZARA, { mood: 'angry', look: [0.1, -0.7], talk: say(10, t), armL: [10, 8], armR: [lerp(10, 120, eo(seg(lt, 0.1, 0.4))), -30], lean: -3, swing: Math.sin(t * 3) * 0.05 }, 640, 1900, 1.2);
    }, post: HUDPOST() });
    cue(st, 'whoosh'); }

  // 11 · Keeper: there is one door. it opens for one player.
  { const st = cut(11), dr = Wn('door', 11), one = Wn('one', 11, 1);
    add({ id: 'S11', at: st, cam: [540, 900], zoom: 0.12, note: 'the glowing door rises; a gold 1 pops', draw(lt, d, t) {
      ground(t, 1150); const a = seg(t, dr - 0.25, dr + 0.2);
      ell(540, 1215, 420, 110, '#5DB57C'); ell(540, 1190, 330, 80, '#74CC8E');
      if (a > 0) { ctx.save(); ctx.translate(540, 1190); ctx.scale(1, eob(a)); ctx.translate(-540, -1190); C.glowDoor(540, 1190, 1.55, 0.12 + 0.25 * seg(t, one, one + 0.5)); ctx.restore(); for (let i = 0; i < 12; i++) { const u = (rnd(i) + t * 0.5) % 1; spark(540 + (rnd(i + 4) - 0.5) * 460, 1150 - u * 620, (8 + 12 * rnd(i + 2)) * a); } }
      KP({ eye: 'sly', eyeLook: [0.7, 0.3], armL: [20, 20], armR: [100, t > one ? 40 : 0], lean: 4, t }, 190, 1330, 0.62);
      if (t > one) { const p = eob(seg(t, one, one + 0.25)); ctx.save(); ctx.translate(850, 720); ctx.scale(p, p); circle(0, 0, 130, GOLD); ctx.lineWidth = 12; ctx.strokeStyle = '#15131F'; ctx.stroke(); ctx.restore(); txt('1', 850, 728, 190, '#15131F', p, 0); }
      crowdRow(1640, 0.52, 9, 390, -30, 150, t, 'shock');
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(dr - 0.2, 'sparkle', { dur: 1.2 }); cue(dr - 0.2, 'thud', { gain: 0.6 }); cue(one, 'pop'); cue(one + 0.02, 'tock'); }

  // 12 · Leo: only one? Zara, that means...
  { const st = cut(12), zr = Wn('Zara', 12);
    add({ id: 'S12', at: st, cam: [540, 820], zoom: 0.1, note: 'two-shot: Leo turns to Zara', draw(lt, d, t) {
      ground(t, 1040); C.glowDoor(540, 1060, 0.7, 0.3);
      P(ZARA, { mood: 'worried', sweat: 0, look: t > zr ? [0.7, 0.5] : [-0.3, -0.5], blink: blink(t) }, 790, 1900, 1.15);
      P(LEO, { mood: t > zr ? 'worried' : 'shock', sweat: 0, look: t > zr ? [0.9, -0.6] : [0.4, -0.5], talk: say(12, t), armL: [10, 8], armR: [t > zr ? 60 : 10, 50] }, 300, 1800, 1.12);
    }, post: HUDPOST() });
    cue(st, 'whoosh'); }

  // 13 · Zara: I know, Leo.
  { const st = cut(13);
    add({ id: 'S13', at: st, cam: [540, 780], zoom: 0.12, note: 'Zara close-up, looks away', draw(lt, d, t) {
      ground(t, 980); vignette(0.4);
      CU(ZARA, { mood: 'worried', sweat: 0, look: [lerp(-0.4, 0.6, eio(seg(lt, 0.1, 0.7))), 0.6], talk: say(13, t), blink: lt > d - 0.3 ? 1 : 0, swing: 0.05 }, 540, 800, 250);
    }, post: HUDPOST() });
    cue(st, 'heartbeat', { gain: 0.8 }); }

  // 14 · Keeper: so, you each get one power. choose!
  { const st = cut(14), ch = Wn('choose', 14);
    add({ id: 'S14', at: st, cam: [540, 850], zoom: 0.08, note: 'Keeper throws his arms up: sparks rain down on CHOOSE', draw(lt, d, t) {
      ground(t, 1150); beam(540, 0.25, 320); const c = t > ch, k = seg(t, ch, ch + 0.6);
      crowdRow(1310, 0.34, 13, 420, -10, 92, t, c ? 'shock' : undefined);
      KP({ eye: c ? 'wide' : 'open', eyeLook: [0, 0.4], armL: c ? [150, 10] : [50, 70], armR: c ? [150, 10] : [95, 30], t }, 540, 1120, 1.0);
      if (c) { const cols = ['#FF7A6B', '#8FE3FF', '#9BE08A', '#C9A8F5', '#FFD43B']; for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.05 + 0.9 * rnd(i)), r = 80 + k * (500 + 500 * rnd(i + 3)); const x = 540 + Math.cos(a) * r, y = 420 + Math.sin(a) * r * 0.7 + k * k * 700; spark(x, y, 16 + 18 * rnd(i + 6), cols[i % 5]); } ctx.fillStyle = `rgba(255,246,210,${0.35 * (1 - k)})`; ctx.fillRect(-400, -400, W + 800, H + 800); }
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(ch, 'boom', { gain: 0.7 }); cue(ch + 0.02, 'sparkle', { dur: 1.0 }); }

  // 15 · super strength!
  { const st = cut(15), hit = st + 0.34, K1 = extra(3);
    add({ id: 'S15', at: st, cam: [540, 1000], zoom: 0.06, note: 'kid punches the ground: crack + shake', draw(lt, d, t) {
      const h = t > hit, sh = h ? Math.sin(t * 90) * 14 * (1 - seg(t, hit, hit + 0.5)) : 0; ctx.save(); ctx.translate(sh, sh * 0.5);
      ground(t, 1040); ctx.fillStyle = 'rgba(255,90,60,0.14)'; ctx.fillRect(-400, -400, W + 800, H + 800);
      if (h) { C.crack(640, 1640, 2.6, 1); for (let i = 0; i < 8; i++) { const k = seg(t, hit, hit + 0.5), a = -Math.PI * (0.1 + 0.8 * rnd(i)); ctx.save(); ctx.translate(640 + Math.cos(a) * k * 380, 1620 + Math.sin(a) * k * 420 + k * k * 300); ctx.rotate(k * 5 * (rnd(i) - 0.5)); rr(-26, -22, 52, 44, 10); ctx.fillStyle = '#5B4A7A'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#15131F'; ctx.stroke(); ctx.restore(); } }
      P(K1, { mood: 'angry', talk: say(15, t), look: [0.5, 0.7], armL: [30, 40], armR: h ? [35, -10] : [150, -60], lean: h ? 16 : -6 }, 430, 1640, 1.3, 'rgba(255,170,130,0.95)');
      ctx.restore();
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(hit, 'slam'); cue(hit + 0.02, 'boom', { gain: 0.6 }); }

  // 16 · freeze everything!
  { const st = cut(16), go = st + 0.25, K2 = extra(7);
    add({ id: 'S16', at: st, cam: [600, 950], zoom: 0.06, note: 'ice bursts from her hand, frost spreads', draw(lt, d, t) {
      ground(t, 1040); const k = seg(t, go, go + 0.5);
      if (k > 0) { ctx.fillStyle = `rgba(150,225,255,${0.3 * k})`; ctx.fillRect(-400, -400, W + 800, H + 800); ctx.save(); ctx.globalAlpha = 0.9; for (let i = 0; i < 9; i++) { const x = 620 + i * 60 * k * 1.2, hh = (120 + 160 * rnd(i)) * k; ctx.beginPath(); ctx.moveTo(x - 40, 1650); ctx.lineTo(x + 10 * (rnd(i) - 0.5), 1650 - hh); ctx.lineTo(x + 40, 1650); ctx.closePath(); ctx.fillStyle = i % 2 ? '#BFEFFF' : '#7FD6F0'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#15131F'; ctx.stroke(); } ctx.restore(); }
      P(K2, { mood: 'angry', talk: say(16, t), look: [0.8, 0], armL: [20, 30], armR: [lerp(30, 92, eo(seg(lt, 0, 0.25))), 0], lean: 5 }, 330, 1650, 1.3, 'rgba(160,230,255,0.95)');
      if (k > 0) C.iceBurst(640, 1050, 2.4 * eob(k), 1);
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(go, 'ice'); cue(go, 'zip', { gain: 0.6 }); }

  // 17 · shrink!
  { const st = cut(17), go = st + 0.3, K3 = extra(9);
    add({ id: 'S17', at: st, cam: [540, 1100], zoom: 0.05, note: 'kid shrinks to the size of a bug', draw(lt, d, t) {
      ground(t, 1040); const k = eio(seg(t, go, go + 0.35)), s = lerp(1.3, 0.14, k);
      ctx.fillStyle = 'rgba(120,230,130,0.12)'; ctx.fillRect(-400, -400, W + 800, H + 800);
      if (k > 0) C.shrinkRings(540, 1640 - 400 * s, 3.2 * (1 - k * 0.6), (t * 1.6) % 1);
      P(K3, { mood: k > 0.9 ? 'happy' : 'shock', talk: say(17, t), look: [0, k > 0.9 ? -1 : 0], armL: [k > 0.9 ? 150 : 40, 10], armR: [k > 0.9 ? 150 : 40, 10] }, 540, 1640, s, 'rgba(170,240,160,0.95)');
      if (k > 0.9) { const p = eob(seg(t, go + 0.4, go + 0.6)); ctx.save(); ctx.translate(540, 1400); ctx.scale(p, p); ctx.beginPath(); ctx.moveTo(-40, -60); ctx.lineTo(40, -60); ctx.lineTo(0, 10); ctx.closePath(); ctx.fillStyle = '#9BE08A'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#15131F'; ctx.stroke(); ctx.restore(); }
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(go, 'zip'); cue(go + 0.35, 'plop'); }

  // 18 · Zara: teleport. sorry, little brother.
  { const st = cut(18), tp = Wn('teleport', 18) + 0.42, so = Wn('sorry', 18);
    add({ id: 'S18', at: st, cam: [540, 950], zoom: 0.08, note: 'Zara vanishes in a puff and reappears behind Leo', draw(lt, d, t) {
      ground(t, 1060); crowdRow(1190, 0.3, 14, 450, -30, 92, t);
      const gone = t > tp, back = t > tp + 0.16, pa = seg(t, tp, tp + 0.5), pb = seg(t, tp + 0.16, tp + 0.66);
      P(LEO, { mood: back ? 'shock' : 'worried', sweat: 0, look: back ? [0.9, -0.5] : [-0.9, -0.5], blink: blink(t, 1), armL: [10, 8], armR: [10, 8] }, 560, 1680, 0.98);
      if (!gone) P(ZARA, { mood: 'smug', look: [0.6, 0], talk: say(18, t), armL: [10, 8], armR: [120, 20] }, 230, 1700, 1.0, 'rgba(201,168,245,0.95)');
      if (back) P(ZARA, { mood: 'smug', look: [-0.7, 0.4], talk: say(18, t), armL: [10, 8], armR: [t > so ? 140 : 10, t > so ? 20 : 8], swing: -0.15 * (1 - pb) }, 860, 1700, 1.0, 'rgba(201,168,245,0.95)');
      if (pa > 0 && pa < 1) C.puff(230, 1200, 1.7, pa * 2); if (pb > 0 && pb < 1) C.puff(860, 1200, 1.7, pb * 2);
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(tp, 'zip'); cue(tp + 0.16, 'pop'); cue(tp + 0.18, 'sparkle', { dur: 0.6, gain: 0.7 }); }

  // 19 · Keeper: boring! ninety-nine kids, ninety-nine weapons.
  { const st = cut(19), nn = Wn('ninety', 19);
    add({ id: 'S19', at: st, cam: [540, 780], zoom: 0.08, note: 'the Keeper, bored, eye half shut', draw(lt, d, t) {
      ground(t, 1180);
      crowdRow(1330, 0.34, 13, 480, -10, 92, t, 'angry');
      for (let i = 0; i < 6; i++) { const ph = (t * 1.4 + i * 0.37) % 1, x = 90 + i * 180, y = 1040 + rnd(i) * 40; if (i % 3 === 0) C.iceBurst(x, y, 0.5 * ph, 1); else if (i % 3 === 1) C.puff(x, y, 0.45, ph * 2); else spark(x, y - ph * 60, 36 * (1 - ph), '#FF7A6B'); }
      KP({ eye: 'bored', eyeLook: [t > nn ? Math.sin(t * 2.5) * 0.8 : 0.5, 0.3], sand: 0.5, armL: [10, 8], armR: t > nn ? [70, 100] : [25, 150], lean: -5, t }, 540, 2050, 1.5);
    }, post: HUDPOST() });
    cue(st, 'whoosh'); cue(st + 0.1, 'boing', { gain: 0.6 }); cue(nn, 'ice', { gain: 0.4 }); cue(nn + 0.8, 'zip', { gain: 0.4 }); }

  // 20 · Keeper: and you, small one? the clock is ticking.
  { const st = cut(20), ck = Wn('clock', 20);
    add({ id: 'S20', at: st, cam: [460, 950], zoom: 0.1, note: 'the Keeper looms over Leo; tick tick', draw(lt, d, t) {
      ground(t, 1100); vignette(0.35); beam(330, 0.22, 200);
      KP({ eye: 'open', eyeLook: [-0.8, 0.7], sand: lerp(0.5, 0.3, seg(lt, 0, d)), armL: [30, 30], armR: [60, 30], lean: -10, t }, 770, 1640, 1.12);
      P(LEO, { mood: 'worried', look: [0.8, -0.9], blink: blink(t, 1), armL: [20, 60], armR: [20, 60] }, 300, 1680, 0.9);
    }, post(lt, d, t) { hud(30, 100, 1, t > ck ? 0.5 + 0.5 * Math.sin((t - ck) * Math.PI * 5) : 0); } });
    cue(st, 'whoosh'); for (let k = 0; k < 5; k++) cue(ck + k * 0.4, 'tock', { gain: 1.3 }); cue(ck + 2.0, 'heartbeat'); }

  // 21 · Leo: can I pick a power that isn't a power?
  { const st = cut(21), l0 = L(21);
    add({ id: 'S21', at: st, cam: [540, 800], zoom: 0.2, note: 'slow push on Leo: he has an idea', draw(lt, d, t) {
      ground(t, 980); vignette(0.6); beam(540, 0.2, 260);
      const idea = t > l0 - 0.05;
      CU(LEO, { mood: idea ? 'sly' : 'neutral', look: idea ? [0.5, -0.7] : [0, 0.6], talk: say(21, t), blink: !idea && lt > 0.2 ? 1 : 0, armL: [10, 8], armR: [idea ? 150 : 10, idea ? -30 : 8] }, 540, 800, 236);
    }, post: HUDPOST() });
    cue(st, 'riser', { dur: 0.5, gain: 0.5 }); cue(l0, 'tock'); }

  // 22 · Keeper: nobody has ever asked me that.
  { const st = cut(22);
    add({ id: 'S22', at: st, cam: [540, 760], zoom: 0.16, note: 'extreme close-up: the eye goes wide, the sand stops', draw(lt, d, t) {
      fill('#141233'); const g = ctx.createRadialGradient(540, 760, 80, 540, 760, 950); g.addColorStop(0, 'rgba(255,200,110,0.42)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -400, W + 800, H + 800);
      const sh = lt < 0.4 ? Math.sin(t * 70) * 8 * (1 - lt / 0.4) : 0, sp = T.words.some((w) => w.line === 22 && t >= w.s && t <= w.e);
      ctx.save(); ctx.translate(540 + sh, 1010); ctx.scale(1.9, 1.9); ctx.shadowColor = 'rgba(255,214,120,0.9)'; ctx.shadowBlur = sp ? 44 : 24; hourglass({ eye: 'wide', look: [Math.sin(t * 3) * 0.12, 0.25], sand: 0.3 }, 0.6); ctx.restore();
    }, post(lt) { bars(eo(seg(lt, 0, 0.25))); hud(30, 100); } });
    cue(st, 'boom'); cue(st + 0.05, 'whoosh'); cue(Le(22) + 0.1, 'heartbeat'); }

  // 23 · end card: what would you pick?
  { const st = cut(23);
    add({ id: 'S23', at: st, cam: [540, 1000], zoom: 0.06, note: 'end card: comment your power, follow for part 2', draw(lt, d, t) {
      skyBG(t); vignette(0.55); ell(540, 1640, 520, 120, '#4FA873'); ell(540, 1620, 420, 86, '#6CC487');
      C.glowDoor(540, 1610, 1.0, 0.3);
      P(LEO, { mood: 'sly', look: [0, -0.3], blink: blink(t), armL: [10, 8], armR: [10, 8] }, 320, 1660, 0.62);
      P(ZARA, { mood: 'smug', look: [-0.4, 0], blink: blink(t, 1) }, 790, 1660, 0.62, 'rgba(201,168,245,0.95)');
    }, post(lt, d, t) {
      txt('WHAT POWER', 540, 420, 128, '#FFFFFF', eob(seg(lt, 0.05, 0.3))); txt('WOULD YOU PICK?', 540, 570, 108, GOLD, eob(seg(lt, 0.25, 0.5)));
      const p2 = eob(seg(lt, 1.35, 1.6)); pill('COMMENT YOUR POWER', 540, 790, 58, '#FFFFFF', '#15131F', p2);
      if (p2 > 0) { const b = Math.abs(Math.sin(t * 5)) * 18; ctx.beginPath(); ctx.moveTo(500, 890 + b); ctx.lineTo(580, 890 + b); ctx.lineTo(540, 950 + b); ctx.closePath(); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#15131F'; ctx.stroke(); }
      pill('FOLLOW FOR PART 2', 540, 1090, 66, '#E2574C', '#FFFFFF', eob(seg(lt, 2.5, 2.75)) * (1 + 0.04 * Math.sin(t * 7)));
    } });
    cue(st, 'whoosh'); cue(st + 0.1, 'pop'); cue(st + 0.3, 'pop'); cue(st + 1.35, 'pop'); cue(st + 2.5, 'sparkle', { dur: 1 }); cue(st + 2.5, 'thud', { gain: 0.6 }); }

  return { shots: S, cues: CUES };
}
