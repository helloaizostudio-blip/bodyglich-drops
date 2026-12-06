import { ctx } from './core/lib.js';
import { startBoard, panel, frame, cell, small } from './core/board.js';
import * as K from './core/kit.js';
import * as C from './core/cast.js';
const { P } = K;
await document.fonts.load('900 40px Inter'); await document.fonts.load('800 40px Inter');
startBoard(document.getElementById('cv'), { title: '100 KIDS. 1 DOOR HOME. · CAST', author: 'PART 1 · CHARACTER DESIGN', accent: P.gold });
const card = (b, col = P.wall) => { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill(); };
const dark = '#3A3640';

// 1 · LEO
let b = panel(20, 80, 620, 520, 1, 'LEO · THE HERO'); card(b);
const lx = (i) => b.x + 60 + i * 115, base = b.y + 330;
cell(lx(0), base, 0.34, () => C.leo({ x: 0, y: 0, mood: 'calm', look: [0.4, 0] }), 'CALM', 30, dark);
cell(lx(1), base, 0.34, () => C.leo({ x: 0, y: 0, mood: 'scared', dir: -1, arms: { L: [40, 60], R: [50, 70] } }), 'SCARED', 30, dark);
cell(lx(2), base, 0.34, () => C.leo({ x: 0, y: 0, mood: 'determined', arms: { L: [-20, 30], R: [20, 40] }, look: [1, 0] }), 'THINKING', 30, dark);
cell(b.x + 480, b.y + 190, 0.34, () => C.leoHead(0, 0, 190, { mood: 'determined', look: [0.6, -0.2] }), 'CLOSE-UP', 110, dark);
small('11 · BLUE CAP · YOUNGER BROTHER', b.x + 8, b.y + b.h - 50, 'left', 15, dark);
small('THE ONE WHO THINKS DIFFERENT', b.x + 8, b.y + b.h - 26, 'left', 15, dark);

// 2 · ZARA
b = panel(650, 80, 620, 520, 2, 'ZARA · THE SISTER'); card(b);
const zx = (i) => b.x + 60 + i * 115;
cell(zx(0), base, 0.34, () => C.zara({ x: 0, y: 0, mood: 'calm', look: [0.4, 0] }), 'CALM', 30, dark);
cell(zx(1), base, 0.34, () => C.zara({ x: 0, y: 0, mood: 'determined', arms: { L: [-30, 90], R: [-30, 90] } }), 'DETERMINED', 30, dark);
cell(zx(2), base, 0.34, () => { C.puff(-60, -40, 0.6, 0.9); C.zara({ x: 0, y: 0, mood: 'happy', dir: -1, arms: { L: [-20, 20], R: [150, 10] } }); }, 'TELEPORT', 30, dark);
cell(b.x + 470, b.y + 190, 0.34, () => C.zaraHead(0, 0, 190, { mood: 'worried', dir: -1, look: [-0.6, 0] }), 'CLOSE-UP', 110, dark);
small('14 · PURPLE BAND · PONYTAIL', b.x + 8, b.y + b.h - 50, 'left', 15, dark);
small('PROTECTIVE, BUT SHE WANTS TO GO HOME', b.x + 8, b.y + b.h - 26, 'left', 15, dark);

// 3 · THE KEEPER
b = panel(1280, 80, 620, 520, 3, 'THE KEEPER · HOST'); card(b, C.CAST.skyBot);
const kx = (i) => b.x + 95 + i * 195;
cell(kx(0), b.y + 180, 0.27, () => C.keeper(0, 0, 1, { eye: 'open', arms: 'open', t: 0.3, bob: 0 }), 'SHOWMAN', 120, '#E6E7EA');
cell(kx(1), b.y + 180, 0.27, () => C.keeper(0, 0, 1, { eye: 'bored', arms: 'down', look: [0.6, 0.3], sand: 0.4, t: 1.2, bob: 0 }), 'BORED', 120, '#E6E7EA');
cell(kx(2), b.y + 180, 0.27, () => C.keeper(0, 0, 1, { eye: 'wide', arms: 'open', look: [0, 0], sand: 0.2, t: 2.1, bob: 0 }), 'SHOCKED', 120, '#E6E7EA');
small('A GIANT HOURGLASS WITH ONE EYE.', b.x + 8, b.y + b.h - 50, 'left', 15, '#E6E7EA');
small('THE SAND = TIME LEFT ON THE ISLAND', b.x + 8, b.y + b.h - 26, 'left', 15, '#E6E7EA');

// 4 · THE OTHER 98
b = panel(20, 610, 620, 456, 4, 'THE OTHER 98'); card(b);
const ox = (i) => b.x + 95 + i * 190, ob = b.y + 220;
cell(ox(0), ob, 0.22, () => { C.crack(60, 0, 1.3, 1); C.crowdKid(-40, 0, 780, 1, { mood: 'determined', arms: { L: [-10, 20], R: [120, 60] } }); }, 'STRENGTH', 30, dark);
cell(ox(1), ob, 0.22, () => { C.iceBurst(260, -480, 1.2, 1); C.crowdKid(-40, 0, 780, 6, { mood: 'determined', arms: { L: [-10, 20], R: [100, 0] } }); }, 'FREEZE', 30, dark);
cell(ox(2), ob, 0.22, () => { C.shrinkRings(0, -60, 1.6, 0.3); C.crowdKid(0, 0, 240, 3, { mood: 'happy' }); }, 'SHRINK', 30, dark);
for (let i = 0; i < 13; i++) cell(b.x + 34 + i * 44, b.y + 315 - (i % 2) * 6, 0.08, () => C.crowdKid(0, 0, 760, 20 + i, { look: [0, -0.3] }), null);
small('EVERY KID: INK BLACK, ONE COLOUR ACCENT', b.x + 8, b.y + b.h - 22, 'left', 15, dark);

// 5 · THE WORLD
b = panel(650, 610, 620, 456, 5, 'THE WORLD');
const fw = 196, fx = (i) => b.x + 2 + i * (fw + 9);
frame(fx(0), b.y - 4, fw, () => {          // the hook frame (cover)
  C.sky(0.4); C.cloud(240, 700, 1.4); C.cloud(860, 1050, 1.2);
  C.island(540, 1500, 1040);
  for (let i = 0; i < 16; i++) C.crowdKid(80 + i * 60, 1500, 300, 50 + i, { glow: true, look: [0, -0.6] });
  C.keeper(540, 900, 0.75, { eye: 'sly', arms: 'open', t: 0.5, bob: 0 });
  ctx.font = '900 128px Inter'; ctx.textAlign = 'center'; ctx.fillStyle = P.white; ctx.fillText('100 KIDS.', 540, 290); ctx.fillStyle = P.gold; ctx.fillText('1 DOOR HOME.', 540, 430);
  K.counterPill('PART 1', 540, 1780, 1.2);
});
frame(fx(1), b.y - 4, fw, () => {          // the island + HUD + door
  C.sky(1); C.cloud(300, 900, 1.3); C.island(540, 1450, 1000, { crumble: 0.5 });
  C.glowDoor(540, 1450, 1.1, 0.2);
  C.leo({ x: 250, y: 1450, h: 600, mood: 'worried', look: [1, -0.3], glow: true });
  C.zara({ x: 830, y: 1450, h: 700, mood: 'determined', dir: -1, look: [-1, -0.2], glow: true });
  C.hud(30, 100, 1);
  K.captionBar([{ txt: 'one' }, { txt: 'door.', hi: 1 }], 540, K.CAPLOOK.y, 1.05);
});
frame(fx(2), b.y - 4, fw, () => {          // the bedroom (opening)
  K.livingRoom({ night: true, lampOn: false });
  C.zara({ x: 330, y: K.GROUND, h: 820, mood: 'worried', look: [1, 0], glow: true, arms: { L: [-10, 20], R: [80, 10] }, hold: (x, y) => K.phone(x + 30, y - 10, 0.9, true) });
  C.leo({ x: 760, y: K.GROUND, h: 700, mood: 'scared', dir: -1, glow: true, look: [-1, 0] });
  K.captionBar([{ txt: "you've" }, { txt: 'been' }, { txt: 'chosen.', hi: 1 }], 540, K.CAPLOOK.y, 1.05);
});
['COVER / HOOK', 'THE SKY ISLAND', 'OPENING · NIGHT'].forEach((t, i) => small(t, fx(i) + fw / 2, b.y + fw * 16 / 9 + 12, 'center', 14));

// 6 · VOICES
b = panel(1280, 610, 620, 456, 6, 'VOICES');
[['NARRATOR', 'bm_fable · UK storyteller'], ['LEO', 'am_puck · lively, playful'], ['ZARA', 'af_bella · bright'], ['THE KEEPER', 'am_onyx · low, theatrical'], ['OTHER KIDS', 'am_fenrir · af_nicole · am_michael']]
  .forEach(([n, v], i) => { small(n, b.x + 8, b.y + 30 + i * 62, 'left', 20, P.gold); small(v, b.x + 8, b.y + 54 + i * 62, 'left', 16, '#E6E7EA'); });
small('HUD ON EVERY ISLAND SHOT: DAYS LEFT · PLAYERS', b.x + 8, b.y + b.h - 22, 'left', 15, '#B9BCC4');
window.SHEET_READY = true;
