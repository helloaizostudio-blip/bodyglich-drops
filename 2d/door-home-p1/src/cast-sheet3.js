import { ctx } from './core/lib.js';
import { startBoard, panel, small } from './core/board.js';
import { LOOKS, extra, person, keeper } from './core/people.js';
import * as C from './core/cast.js';
await document.fonts.load('900 40px Inter'); await document.fonts.load('800 40px Inter');
startBoard(document.getElementById('cv'), { title: '100 KIDS. 1 DOOR HOME. · CAST', author: 'PART 1 · CHARACTER DESIGN v3' });
const SKY = '#BFE3F2', NIGHT = '#232B48', dark = '#3A3640';
const card = (b, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill(); };
function headTile(cx, cy, size, L, st, label, bg = '#FFFFFF') {
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - size / 2, cy - size / 2, size, size, 16); ctx.fillStyle = bg; ctx.fill(); ctx.clip();
  const s = size / 330, headY = L.kid ? 178 + 190 : 178;          // head centre in toon box
  person(L, st, cx, cy + (1000 - headY) * s + 30 * s, s); ctx.restore();
  if (label) small(label, cx, cy + size / 2 + 20, 'center', 13, label.startsWith('!') ? '#E6E7EA' : dark);
}
// 1 LEO
let b = panel(20, 80, 620, 520, 1, 'LEO · THE HERO'); card(b, '#EFE6D6');
person(LOOKS.leo, { mood: 'neutral', look: [0.3, 0], armL: [10, 8], armR: [40, 60] }, b.x + 150, b.y + 400, 0.42);
[['neutral', [0.3, 0]], ['shock', [0, 0]], ['worried', [-0.5, 0]], ['sly', [0.5, 0]]].forEach(([m, lk], i) => headTile(b.x + 345 + (i % 2) * 128, b.y + 70 + Math.floor(i / 2) * 160, 116, LOOKS.leo, { mood: m, look: lk }, m === 'sly' ? 'GOT AN IDEA' : m.toUpperCase()));
small('11 · SPIKY HAIR · ORANGE HOODIE', b.x + 290, b.y + 350, 'left', 13, dark);
small('LITTLE BROTHER · THE THINKER', b.x + 290, b.y + 372, 'left', 13, dark);
// 2 ZARA
b = panel(650, 80, 620, 520, 2, 'ZARA · THE SISTER'); card(b, '#EFE6D6');
person(LOOKS.zara, { mood: 'smug', look: [-0.3, 0], armL: [20, 100], armR: [20, 100] }, b.x + 150, b.y + 400, 0.38);
[['happy', [0, 0]], ['worried', [0.5, 0]], ['angry', [0, 0]], ['smug', [-0.5, 0]]].forEach(([m, lk], i) => headTile(b.x + 345 + (i % 2) * 128, b.y + 70 + Math.floor(i / 2) * 160, 116, LOOKS.zara, { mood: m, look: lk }, m === 'angry' ? 'DETERMINED' : m.toUpperCase()));
small('14 · PONYTAIL · PURPLE JACKET', b.x + 290, b.y + 350, 'left', 13, dark);
small('PROTECTIVE · WANTS TO GO HOME', b.x + 290, b.y + 372, 'left', 13, dark);
// 3 KEEPER
b = panel(1280, 80, 620, 520, 3, 'THE KEEPER · HOST'); card(b, NIGHT);
keeper({ eye: 'sly', armL: [120, 20], armR: [70, 60], t: 0.4 }, b.x + 160, b.y + 410, 0.36);
[['open', 'SHOWMAN', 0.7], ['bored', 'BORED', 0.45], ['wide', 'SHOCKED', 0.15], ['sly', 'SCHEMING', 0.55]].forEach(([e, lab, sand], i) => {
  const cx = b.x + 375 + (i % 2) * 135, cy = b.y + 75 + Math.floor(i / 2) * 165, sz = 122;
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - sz / 2, cy - sz / 2, sz, sz, 16); ctx.fillStyle = '#2E3A66'; ctx.fill(); ctx.clip();
  const s = 0.33; keeper({ eye: e, sand, t: i, eyeLook: i === 3 ? [0.6, 0.2] : [0, 0.1] }, cx, cy + (1000 - 120) * s, s); ctx.restore();
  small(lab, cx, cy + sz / 2 + 20, 'center', 13, '#E6E7EA');
});
small('SHOWMAN · HOURGLASS HEAD', b.x + 310, b.y + 372, 'left', 13, '#E6E7EA');
small('SAND DRAINS = ISLAND SINKS', b.x + 310, b.y + 394, 'left', 13, '#E6E7EA');
// 4 OTHER 98
b = panel(20, 610, 900, 456, 4, 'THE OTHER 98'); card(b, SKY);
ctx.fillStyle = '#C99F7A'; ctx.fillRect(b.x, b.y + 320, b.w, 40);
const moods = ['worried', 'shock', 'neutral', 'angry', 'sad', 'happy', 'worried', 'smug', 'neutral'];
for (let i = 0; i < 9; i++) person(extra(i + 3), { mood: moods[i], look: [(i % 3 - 1) * 0.5, 0], armL: [8, 6], armR: [8, 6] }, b.x + 60 + i * 97, b.y + 335, 0.27);
small('SAME BODY · MIXED HAIR, HATS, CLOTHES: GENERATED, SO THE CROWD NEVER REPEATS', b.x + 8, b.y + b.h - 12, 'left', 14, dark);
// 5 LINE-UP
b = panel(930, 610, 970, 456, 5, 'LINE-UP · THE SKY ISLAND');
ctx.save(); ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.clip();
ctx.translate(b.x, b.y); ctx.scale(b.w / 1080, b.w / 1080);
C.sky(0.6); C.cloud(200, 260, 1.2); C.cloud(880, 330, 1);
C.island(540, 400, 1200); C.glowDoor(540, 400, 0.6, 0.15);
for (let i = 0; i < 6; i++) person(extra(40 + i), { mood: 'worried', look: [0, -0.4] }, 110 + i * 36 + (i > 2 ? 760 : 0), 400, 0.2);
person(LOOKS.leo, { mood: 'shock', look: [0.6, -0.4], armL: [10, 10], armR: [30, 60], sweat: 1 }, 320, 400, 0.3);
person(LOOKS.zara, { mood: 'angry', look: [-0.6, -0.3] }, 770, 400, 0.27);
keeper({ eye: 'sly', armL: [130, 10], armR: [130, 10], t: 1 }, 540, 270, 0.2);
ctx.restore();
window.SHEET_READY = true;
