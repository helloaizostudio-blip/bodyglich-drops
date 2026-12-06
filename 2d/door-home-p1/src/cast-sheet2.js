import { ctx } from './core/lib.js';
import { startBoard, panel, small } from './core/board.js';
import * as T from './core/toon2d.js';
import * as C from './core/cast.js';
await document.fonts.load('900 40px Inter'); await document.fonts.load('800 40px Inter');
startBoard(document.getElementById('cv'), { title: '100 KIDS. 1 DOOR HOME. · CAST', author: 'PART 1 · CHARACTER DESIGN v2' });
const CREAM = '#EFE6D6', NIGHT = '#232B48', dark = '#3A3640';
const card = (b, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill(); };
// head close-up inside a rounded tile
function headTile(cx, cy, size, L, st, label, bg = '#FFFFFF', lc = dark) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - size / 2, cy - size / 2, size, size, 16); ctx.fillStyle = bg; ctx.fill(); ctx.clip();
  const s = size / 380; T.kid(L, st, cx, cy - T.HEAD_Y * s + 30 * s, s); ctx.restore();
  if (label) small(label, cx, cy + size / 2 + 20, 'center', 13, lc);
}

// 1 · LEO
let b = panel(20, 80, 620, 520, 1, 'LEO · THE HERO'); card(b, CREAM);
T.kid(T.CAST.leo, { mood: 'determined', look: [0.2, 0], armL: [12, 10], armR: [40, 70], grin: 1 }, b.x + 150, b.y + 385, 0.35);
[['neutral', [0, 0]], ['scared', [-0.6, 0]], ['determined', [0.5, -0.2]], ['laugh', [0, 0]]].forEach(([m, lk], i) => headTile(b.x + 330 + (i % 2) * 128, b.y + 70 + Math.floor(i / 2) * 160, 116, T.CAST.leo, { mood: m, look: lk, sweat: m === 'scared' }, m.toUpperCase()));
small('11 · ORANGE HOODIE · SPIKY HAIR', b.x + 290, b.y + 350, 'left', 13, dark);
small('LITTLE BROTHER · THE THINKER', b.x + 290, b.y + 372, 'left', 13, dark);

// 2 · ZARA
b = panel(650, 80, 620, 520, 2, 'ZARA · THE SISTER'); card(b, CREAM);
T.kid(T.CAST.zara, { mood: 'smug', look: [-0.3, 0], armL: [20, 100], armR: [20, 100] }, b.x + 150, b.y + 385, 0.37);
[['happy', [0, 0]], ['worried', [0.5, 0]], ['determined', [0, 0]], ['smug', [-0.5, 0]]].forEach(([m, lk], i) => headTile(b.x + 330 + (i % 2) * 128, b.y + 70 + Math.floor(i / 2) * 160, 116, T.CAST.zara, { mood: m, look: lk, eyesOpen: m === 'happy' }, m.toUpperCase()));
small('14 · PURPLE JACKET · PONYTAIL', b.x + 290, b.y + 350, 'left', 13, dark);
small('PROTECTIVE · WANTS TO GO HOME', b.x + 290, b.y + 372, 'left', 13, dark);

// 3 · THE KEEPER
b = panel(1280, 80, 620, 520, 3, 'THE KEEPER · HOST'); card(b, NIGHT);
T.keeper({ eye: 'sly', armL: [60, 70], armR: [100, 30], mic: 1, t: 0.4, bob: 0 }, b.x + 150, b.y + 405, 0.215);
[['open', 'SHOWMAN'], ['bored', 'BORED'], ['wide', 'SHOCKED'], ['sly', 'SCHEMING']].forEach(([e, lab], i) => {
  const cx = b.x + 360 + (i % 2) * 135, cy = b.y + 75 + Math.floor(i / 2) * 165, sz = 122;
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - sz / 2, cy - sz / 2, sz, sz, 16); ctx.fillStyle = '#2E3A66'; ctx.fill(); ctx.clip();
  ctx.translate(cx, cy + 1500 * 0.19 + 4); ctx.scale(0.19, 0.19); T.keeper({ eye: e, armL: [10, 10], armR: [10, 10], t: i, bob: 0, sand: [0.7, 0.4, 0.15, 0.55][i], look: i === 3 ? [0.6, 0.2] : [0, 0.1] }); ctx.restore();
  small(lab, cx, cy + sz / 2 + 20, 'center', 13, '#E6E7EA');
});
small('SHOWMAN · HOURGLASS HEAD', b.x + 300, b.y + 372, 'left', 13, '#E6E7EA');
small('SAND DRAINS = ISLAND SINKS', b.x + 300, b.y + 394, 'left', 13, '#E6E7EA');

// 4 · THE OTHER 98
b = panel(20, 610, 900, 456, 4, 'THE OTHER 98'); card(b, CREAM);
const moods = ['worried', 'scared', 'neutral', 'determined', 'shock', 'happy', 'worried', 'smug'];
for (let i = 0; i < 8; i++) T.kid(T.extra(i + 3), { mood: moods[i], look: [(i % 3 - 1) * 0.5, 0], armL: [8, 8], armR: [8, 8], eyesOpen: true }, b.x + 66 + i * 104, b.y + 320, 0.235);
small('SAME BUILD, MIXED HAIR · SKIN · CLOTHES: GENERATED, SO THE CROWD NEVER REPEATS', b.x + 8, b.y + b.h - 12, 'left', 14, dark);

// 5 · LINE-UP ON THE ISLAND
b = panel(930, 610, 970, 456, 5, 'LINE-UP · THE SKY ISLAND');
ctx.save(); ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.clip();
ctx.translate(b.x, b.y); ctx.scale(b.w / 1080, b.w / 1080);
C.sky(0.6); C.cloud(200, 260, 1.2); C.cloud(880, 330, 1);
C.island(540, 400, 1200);
C.glowDoor(540, 400, 0.6, 0.15);
for (let i = 0; i < 6; i++) T.kid(T.extra(40 + i), { mood: 'worried', look: [0, -0.4], eyesOpen: true }, 120 + i * 30 + (i > 2 ? 760 : 0), 400, 0.15);
T.kid(T.CAST.leo, { mood: 'scared', look: [0.6, -0.4], armL: [10, 10], armR: [30, 60], sweat: 1 }, 300, 400, 0.27);
T.kid(T.CAST.zara, { mood: 'determined', look: [-0.6, -0.3] }, 780, 400, 0.30);
T.keeper({ eye: 'sly', armL: [120, 20], armR: [120, 20], t: 1 }, 540, 250, 0.11);
ctx.restore();
window.SHEET_READY = true;
