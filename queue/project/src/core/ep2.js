// Episode 2 sets and props: the dining room, THE slice, crumbs, a tiny chair, the beach, and the dog.
import { ctx, clamp, lerp } from './lib.js';
import { INK, shape, ellipse, ellPts, rect, curve, tube, inks, stroke, smooth, wob, text, hash, BOIL } from './riso.js';

const D = Math.PI / 180;

/** dining room: back wall with diamond wallpaper, wainscot, window, a wedding photo, a clock; door at x = doorX (open 0..1) */
export function diningRoom(o = {}) {
  const night = o.night || 0, doorOpen = o.door || 0, dx = o.doorX ?? 980;
  rect(-2600, -1700, 5200, 1700, { fill: { pink: 0.4, yellow: 0.2 }, line: 0, seed: 1000 });
  // wallpaper diamonds
  for (let r = 0; r < 9; r++) for (let c = -14; c < 14; c++) { const x = c * 190 + (r % 2) * 95, y = -1650 + r * 150; shape([[x, y - 30], [x + 22, y], [x, y + 30], [x - 22, y]], { fill: { yellow: 1 }, line: 0, sharp: true, knock: false, seed: 1001 + ((r * 7 + c) % 13) }); }
  // wainscot + rail
  rect(-2600, -420, 5200, 420, { fill: { blue: 0.6, pink: 0.2 }, line: 6, seed: 1010, n: 6 });
  rect(-2600, -440, 5200, 30, { fill: { paper: 1 }, line: 5, seed: 1011, n: 6 });
  for (let x = -2500; x < 2600; x += 260) rect(x, -380, 200, 330, { fill: { blue: 0.3 }, line: 4, seed: 1012 + ((x / 260) | 0) % 7 });
  // floor
  rect(-2600, 0, 5200, 900, { fill: { yellow: 0.6, pink: 0.35 }, line: 6, seed: 1020, n: 6 });
  for (let x = -2600; x < 2600; x += 180) curve([[x, 6], [x - 60, 880]], 3, { seed: 1021 + ((x / 180) | 0) % 9 });
  // window with curtains
  rect(-1150, -1250, 520, 600, { fill: night ? { blue: 1, pink: 0.3 } : { paper: 1, blue: 0.35 }, line: 6, seed: 1030 });
  curve([[-890, -1250], [-890, -650]], 6, { seed: 1031 }); curve([[-1150, -950], [-630, -950]], 6, { seed: 1032 });
  if (night) { ellipse(-760, -1130, 50, 50, { fill: { paper: 1, yellow: 0.5 }, line: 4, seed: 1033 }); ellipse(-735, -1145, 44, 44, { fill: { blue: 1, pink: 0.3 }, line: 0, knock: false, seed: 1034 }); }
  [-1, 1].forEach((s, i) => shape([[-890 + s * 300, -1290], [-890 + s * 210, -1290], [-890 + s * 250, -900], [-890 + s * 200, -620], [-890 + s * 330, -620], [-890 + s * 310, -950]], { fill: { pink: 1 }, line: 5, seed: 1035 + i }));
  rect(-1230, -1310, 680, 40, { fill: { yellow: 1 }, line: 5, seed: 1037 });
  // wedding photo (the revolving door, of course)
  rect(320, -1220, 300, 360, { fill: { yellow: 1 }, line: 6, seed: 1040 });
  rect(350, -1190, 240, 300, { fill: { paper: 1, blue: 0.3 }, line: 4, seed: 1041 });
  for (let k = 0; k < 4; k++) curve([[470, -1170], [470 + Math.cos(k * 1.57 + 0.7) * 90, -1100 + Math.sin(k * 1.57 + 0.7) * 30]], 3, { seed: 1042 + k });
  ellipse(430, -1010, 18, 22, { fill: { pink: 0.3, yellow: 0.3 }, line: 3, seed: 1046 }); ellipse(510, -1010, 18, 22, { fill: { pink: 0.3, yellow: 0.3 }, line: 3, seed: 1047 });
  // clock
  ellipse(-130, -1150, 90, 90, { fill: { paper: 1 }, line: 6, seed: 1050 });
  const a = (o.clock ?? 0);
  curve([[-130, -1150], [-130 + Math.sin(a) * 66, -1150 - Math.cos(a) * 66]], 6, { seed: 1051 }); curve([[-130, -1150], [-130 + Math.sin(a / 12) * 44, -1150 - Math.cos(a / 12) * 44]], 8, { seed: 1052 });
  // door (right)
  rect(dx - 20, -880, 440, 880, { fill: { paper: 1 }, line: 6, seed: 1060 });
  rect(dx, -860, 400, 860, { fill: { line: 0.9, yellow: 0.3 }, line: 4, seed: 1061 });
  const c = Math.cos(doorOpen * 1.4), w = 400 * c, grow = Math.sin(doorOpen * 1.4) * 40;
  shape([[dx + 400, -860], [dx + 400 - w, -860 - grow], [dx + 400 - w, grow * 0.6], [dx + 400, 0]], { fill: { pink: 1, blue: 0.4 }, line: 6, sharp: true, seed: 1062 });
  if (c > 0.3) ellipse(dx + 400 - w * 0.86, -430, 14, 14, { fill: { yellow: 1 }, line: 4, seed: 1063 });
  if (night) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(40,50,140,${0.55 * night})`; ctx.fillRect(0, 0, 1080, 1920); ctx.restore(); }
}
/** the table, drawn in front of anyone standing behind it (cloth hides their legs) */
export function table(x = 0, w = 1000, top = -330) {
  rect(x - w / 2, top - 30, w, 34, { fill: { paper: 1, yellow: 0.2 }, line: 6, seed: 1100 });
  // tablecloth with pink checks, drooping to the floor
  const cloth = [[x - w / 2 - 20, top], [x + w / 2 + 20, top], [x + w / 2 + 40, -40], [x + w / 4, -20], [x, -44], [x - w / 4, -20], [x - w / 2 - 40, -40]];
  const p = shape(cloth, { fill: { paper: 1 }, line: 6, seed: 1101 });
  ctx.save(); ctx.clip(p);
  for (let gx = x - w / 2 - 40; gx < x + w / 2 + 40; gx += 70) rect(gx, top, 34, 340, { fill: { pink: 0.75 }, line: 0, knock: false, seed: 1102 });
  for (let gy = top; gy < 0; gy += 70) rect(x - w / 2 - 40, gy, w + 80, 34, { fill: { pink: 0.75 }, line: 0, knock: false, seed: 1103 });
  ctx.restore(); stroke(p, 6);
}
/** THE slice: a side-view wedge (x, y = bottom centre), s scale, k = 0..1 how much of it is still a slice; a cherry, a candle stub */
export function slice(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(0, 6, 120, 16, { fill: { paper: 1, blue: 0.2 }, line: 5, seed: 1200 });                       // plate
  if (o.pieces === undefined || o.pieces === 1) {
    shape([[-90, 0], [90, 0], [90, -40], [-90, -90]], { fill: { yellow: 1 }, line: 5, sharp: true, seed: 1201 });
    shape([[-90, -46], [90, -24], [90, -34], [-90, -58]], { fill: { pink: 1 }, line: 0, sharp: true, knock: false, seed: 1202 });
    shape([[-96, -88], [96, -40], [96, -52], [-80, -106]], { fill: { paper: 1, pink: 0.25 }, line: 5, seed: 1203 });
    ellipse(-50, -108, 18, 18, { fill: { pink: 1, blue: 0.25 }, line: 4, seed: 1204 }); curve([[-50, -124], [-40, -146]], 3, { seed: 1205 });
  } else {
    // n pieces, each a smaller wedge, spread apart
    const n = o.pieces, gap = o.spread ?? 1;
    for (let i = 0; i < n; i++) { const w = 180 / n, cx = -90 + w * (i + 0.5) + (i - (n - 1) / 2) * 18 * gap; const h0 = lerp(90, 40, (cx + 90) / 180);
      shape([[cx - w / 2, 0], [cx + w / 2, 0], [cx + w / 2, -h0 * 0.95], [cx - w / 2, -h0]], { fill: { yellow: 1 }, line: 4, sharp: true, seed: 1210 + i });
      shape([[cx - w / 2 - 3, -h0 - 2], [cx + w / 2 + 3, -h0 * 0.95 - 2], [cx + w / 2 + 3, -h0 * 0.95 - 14], [cx - w / 2 - 3, -h0 - 16]], { fill: { paper: 1, pink: 0.25 }, line: 4, sharp: true, seed: 1230 + i }); }
  }
  if (o.dome) { const p = smooth(wob(ellPts(0, -40, 140, 150, 18, 0, Math.PI, Math.PI * 2), 2, 9), false); ctx.save(); ctx.globalAlpha = 0.9; stroke(p, 6); ctx.restore(); curve([[-60, -170], [-20, -186]], 5, { col: INK.paper, seed: 1240 }); ellipse(0, -194, 16, 12, { fill: { yellow: 1 }, line: 4, seed: 1241 }); }
  if (o.cobweb) { for (let a = 0; a < 4; a++) curve([[80, -150], [80 - Math.cos(a * 0.4) * 70, -150 + Math.sin(a * 0.4) * 70]], 2.5, { seed: 1250 + a }); }
  ctx.restore();
}
/** crumbs: n little blobs in a neat grid on a plate (x, y = plate centre) */
export function crumbs(x, y, s, n, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.plate !== false) ellipse(0, 6, 120, 16, { fill: { paper: 1, blue: 0.2 }, line: 5, seed: 1300 });
  const cols = 9;
  for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols); const cx = (c - (cols - 1) / 2) * 22 + (r % 2) * 8, cy = -10 - r * 18; ellipse(cx, cy, 8 + hash(i, 3) * 3, 6 + hash(i, 4) * 3, { fill: { yellow: 1, pink: 0.25 }, line: 3, seed: 1310 + (i % 23) }); }
  ctx.restore();
}
/** a tiny dining chair for the crumbs (x, y = floor) */
export function tinyChair(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rect(-70, -330, 18, 330, { fill: { yellow: 1, pink: 0.5 }, line: 5, seed: 1400 }); rect(52, -330, 18, 330, { fill: { yellow: 1, pink: 0.5 }, line: 5, seed: 1401 });
  rect(-80, -200, 160, 26, { fill: { yellow: 1, pink: 0.5 }, line: 5, seed: 1402 });
  rect(-60, -470, 18, 280, { fill: { yellow: 1, pink: 0.5 }, line: 5, seed: 1403 }); rect(42, -470, 18, 280, { fill: { yellow: 1, pink: 0.5 }, line: 5, seed: 1404 });
  rect(-66, -470, 132, 40, { fill: { yellow: 1, pink: 0.5 }, line: 5, seed: 1405 });
  ctx.restore();
}
/** the beach: sky, sea, sand, a striped parasol */
export function beach(t = 0) {
  rect(-2600, -1900, 5200, 1500, { fill: { blue: 0.35, yellow: 0.1 }, line: 0, seed: 1500 });
  ellipse(700, -1300, 180, 180, { fill: { yellow: 1, pink: 0.4 }, line: 0, seed: 1501 });
  rect(-2600, -420, 5200, 300, { fill: { blue: 1 }, line: 6, seed: 1502, n: 6 });
  for (let i = 0; i < 9; i++) { const x = -1800 + i * 420 + Math.sin(t * 2 + i) * 30; curve([[x, -330], [x + 40, -350], [x + 80, -330]], 5, { col: INK.paper, seed: 1503 + i }); }
  rect(-2600, -140, 5200, 1200, { fill: { yellow: 0.85, pink: 0.15 }, line: 6, seed: 1520, n: 6 });
}
export function parasol(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  curve([[0, 0], [0, -620]], 10, { seed: 1530 });
  for (let k = 0; k < 6; k++) { const a0 = Math.PI + k * Math.PI / 6, a1 = a0 + Math.PI / 6; shape([[0, -640], [Math.cos(a0) * 360, -640 + Math.sin(a0) * 200 + 160], [Math.cos(a1) * 360, -640 + Math.sin(a1) * 200 + 160]], { fill: { [k % 2 ? 'pink' : 'paper']: 1 }, line: 5, sharp: true, seed: 1531 + k }); }
  ctx.restore();
}
export function deckchair(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  curve([[-90, 0], [60, -180]], 8, { seed: 1540 }); curve([[90, 0], [-40, -150]], 8, { seed: 1541 });
  shape([[-70, -60], [60, -190], [90, -160], [-30, -30]], { fill: { blue: 1 }, line: 5, sharp: true, seed: 1542 });
  for (let k = 0; k < 3; k++) curve([[-55 + k * 30, -70 - k * 30], [-20 + k * 30, -40 - k * 30]], 4, { col: INK.paper, seed: 1543 + k });
  ctx.restore();
}
export function sunnies(x, y, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ellipse(-22, 0, 20, 14, { fill: { line: 1 }, line: 4, seed: 1550 }); ellipse(22, 0, 20, 14, { fill: { line: 1 }, line: 4, seed: 1551 }); curve([[-4, -2], [4, -2]], 4, { seed: 1552 }); ctx.restore(); }

// ═══════════════════════════ THE DOG ═══════════════════════════
/** dog(x, y, s, st): side view, faces f. st = { f, legs: 'stand'|'walk'|'sit', ph, chomp 0..1, tongue, mood: 'neutral'|'happy'|'sly'|'proud', look, wag, bow } */
export function dog(x, y, s = 1, st = {}) {
  const f = st.f ?? 1, ph = st.ph ?? 0, walk = st.legs === 'walk' ? 1 : 0, sit = st.legs === 'sit';
  ctx.save(); ctx.translate(x, y); ctx.scale(s * f, s); ctx.rotate((st.bow || 0) * D);
  // tail
  const wag = Math.sin((st.wag ?? ph) * 2) * 22;
  tube([[-130, sit ? -60 : -150], [-180, -200 - wag * 0.3], [-200 + wag, -260]], 18, { yellow: 1 }, { seed: 1600 });
  // back legs
  const legs = sit ? [[-80, -10], [-40, -10]] : [[-100 + Math.sin(ph) * 26 * walk, 0], [-60 - Math.sin(ph) * 26 * walk, 0]];
  legs.forEach(([lx, ly], i) => { tube([[lx + (sit ? 30 : 0), sit ? -80 : -110], [lx, ly - 10]], 22, { yellow: 1, pink: 0.25 }, { seed: 1610 + i }); ellipse(lx + 10, ly - 6, 24, 12, { fill: { paper: 1 }, line: 4, seed: 1612 + i }); });
  // body
  const by = sit ? -120 : -170;
  shape(sit ? [[-120, -30], [-140, -110], [-90, -190], [10, -230], [60, -200], [40, -60], [-20, -20]] : [[-150, by + 40], [-140, by - 40], [-60, by - 60], [70, by - 55], [130, by - 20], [120, by + 50], [-20, by + 60]], { fill: { yellow: 1 }, line: 6, seed: 1620 });
  ellipse(sit ? -60 : -40, by - 10, 46, 30, { fill: { blue: 1 }, line: 0, knock: false, seed: 1621 });                 // the spot
  // front legs
  const fl = sit ? [[20, 0], [50, 0]] : [[60 - Math.sin(ph) * 26 * walk, 0], [100 + Math.sin(ph) * 26 * walk, 0]];
  fl.forEach(([lx, ly], i) => { tube([[lx - (sit ? 0 : 10), sit ? -150 : -130], [lx, ly - 10]], 22, { yellow: 1 }, { seed: 1630 + i }); ellipse(lx + 12, ly - 6, 24, 12, { fill: { paper: 1 }, line: 4, seed: 1632 + i }); });
  // head
  const hx = sit ? 70 : 150, hy = sit ? -290 : -250;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate((st.headTilt || 0) * D);
  shape([[-60, 30], [-70, -30], [-30, -70], [40, -66], [80, -30], [120, -10], [130, 20], [100, 44], [20, 56]], { fill: { yellow: 1 }, line: 6, seed: 1640 });
  shape([[-40, -60], [-80, -50], [-90, 30], [-60, 50], [-40, 0]], { fill: { pink: 1 }, line: 5, seed: 1641 });   // floppy ear
  ellipse(128, 4, 18, 15, { fill: { line: 1 }, line: 0, seed: 1642 });                                               // nose
  const mood = st.mood || 'neutral';
  if (mood === 'happy' || mood === 'proud') curve([[10, -24], [26, -36], [42, -24]], 5, { seed: 1643 });
  else { ellipse(26, -26, 15, 17, { fill: { paper: 1 }, line: 4.5, seed: 1644 }); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.line; ctx.beginPath(); ctx.arc(26 + (st.look?.[0] ?? 0.4) * 6, -24, 7, 0, 7); ctx.fill(); ctx.restore(); if (mood === 'sly') curve([[8, -34], [44, -38]], 5, { seed: 1645 }); }
  // mouth: chomp opens the jaw
  const ch = clamp(st.chomp || 0);
  if (ch > 0.1) { shape([[40, 30], [124, 26], [118, 30 + ch * 46], [50, 34 + ch * 40]], { fill: { line: 1 }, line: 5, sharp: true, seed: 1646 }); }
  else curve([[60, 34], [110, 30]], 4.5, { seed: 1647 });
  if (st.tongue) shape([[70, 36], [96, 36], [98, 70], [84, 80], [70, 70]], { fill: { pink: 1 }, line: 4.5, seed: 1648 });
  ctx.restore();
  // collar
  curve(sit ? [[20, -220], [60, -190]] : [[100, -220], [130, -170]], 12, { col: INK.pink, seed: 1650 });
  ctx.restore();
}
