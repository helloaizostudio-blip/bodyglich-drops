// The cast for "100 KIDS. 1 DOOR HOME." — white round heads, bean bodies, stick limbs (Tall Tale look) + hair.
import { ctx, rnd } from './lib.js';
import { toon, INK } from './toon.js';
import { hourglass } from './toon2d.js';

export const LOOKS = {
  // Leo, 11: messy spiky dark hair, orange hoodie with white drawstrings
  leo: { kid: true, hair: 'spiky', hairCol: '#2A2026', body: '#EE7A3C', pattern: 'plain', neck: 'collar' },
  // Zara, 14: high ponytail with a lilac scrunchie, purple jacket, gold hoops
  zara: { hair: 'ponytail', hairCol: '#2A2026', tie: '#C9A8F5', body: '#F4EFE4', pattern: 'vest', patCol: '#8A5BD2', earring: '#E7B23E', extra: [] },
};
// Leo's hoodie: drawstrings drawn by the 'collar' neck slot? keep it simple: a hoodie = plain body + collar; we add strings in hoodieStrings()

const HAIRS = ['#2A2026', '#5A3A22', '#9A5B2E', '#D9A441', '#1E1512', '#B0442E', '#2A2026'];
const BODIES = ['#E2574C', '#4FA36B', '#3F7FB5', '#F2B23E', '#D9648F', '#2EA7A0', '#7C6BD6', '#E88A3A', '#5C6F8C'];
const STYLES = ['messy', 'bob', 'buzz', 'curly', 'buns', 'swoop', 'spiky', 'messy', 'ponytail'];
const PATS = ['plain', 'plain', 'stripes', 'plain', 'check', 'plain'];
const HATS = ['none', 'none', 'none', 'none', 'beanie', 'cap', 'none', 'none'];
/** a random background kid */
export function extra(seed) {
  const r = (k) => rnd(seed * 7.13 + k);
  const L = { kid: true, hair: STYLES[Math.floor(r(1) * STYLES.length)], hairCol: HAIRS[Math.floor(r(2) * HAIRS.length)], body: BODIES[Math.floor(r(3) * BODIES.length)],
    pattern: PATS[Math.floor(r(4) * PATS.length)], hat: HATS[Math.floor(r(5) * HATS.length)], hatCol: BODIES[Math.floor(r(6) * BODIES.length)], extra: [] };
  if (L.pattern === 'stripes') L.patCol = '#F4EFE4';
  if (r(7) > 0.82) L.extra.push('glasses');
  if (r(8) > 0.8) L.extra.push('freckles');
  if (L.hat !== 'none' && (L.hair === 'ponytail' || L.hair === 'buns' || L.hair === 'curly')) L.hat = 'none';
  if (L.hair === 'ponytail') L.tie = BODIES[Math.floor(r(9) * BODIES.length)];
  return L;
}

/** draw a cast member (feet at x, y; s ≈ 0.9 = full-body in a 9:16 frame) */
export function person(look, st, x, y, s = 1) {
  const out = toon(ctx, look, st, x, y, s);
  if (look === LOOKS.leo) hoodie(x, y, s, st);
  return out;
}
function hoodie(x, y, s, st) {        // hood behind neck + drawstrings + pocket, in toon-box coordinates
  const by = 190 + (st.bob || 0), top = 330 + by;
  ctx.save(); ctx.translate(x - 256 * s, y - 1000 * s); ctx.scale(s, s); if (st.flip) { ctx.translate(512, 0); ctx.scale(-1, 1); }
  ctx.translate(256, 1000); ctx.rotate((st.lean || 0) * Math.PI / 180); ctx.translate(-256, -1000);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.moveTo(256 + s2 * 18, top + 22); ctx.lineTo(256 + s2 * 22, top + 92); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(256 + s2 * 22, top + 96, 6, 0, 7); ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.fillStyle = '#D9662C';
  ctx.beginPath(); ctx.moveTo(256 - 62, top + 210); ctx.lineTo(256 - 48, top + 140); ctx.lineTo(256 + 48, top + 140); ctx.lineTo(256 + 62, top + 210); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** THE KEEPER: tall showman (navy tailcoat, red bow tie, white gloves) with a one-eyed hourglass for a head.
 *  st = toon state (arms, legs, lean...) + { eye, eyeLook, sand, t } */
export function keeper(st, x, y, s = 1) {
  const L = { headless: true, body: '#2B3A6E', pattern: 'vest', patCol: '#1C2650', neck: 'bowtie', neckCol: '#D8343F' };
  ctx.save();
  // tails of the coat (behind)
  ctx.translate(x - 256 * s, y - 1000 * s); ctx.scale(s, s); ctx.translate(256, 1000); ctx.rotate((st.lean || 0) * Math.PI / 180); ctx.translate(-256, -1000);
  ctx.fillStyle = '#1C2650'; ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(180, 520); ctx.lineTo(150, 780); ctx.lineTo(220, 700); ctx.lineTo(256, 600); ctx.lineTo(292, 700); ctx.lineTo(362, 780); ctx.lineTo(332, 520); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  const { hands } = toon(ctx, L, { armL: [30, 30], armR: [30, 30], ...st }, x, y, s);
  ctx.save(); ctx.translate(x - 256 * s, y - 1000 * s); ctx.scale(s, s); ctx.translate(256, 1000); ctx.rotate((st.lean || 0) * Math.PI / 180); ctx.translate(-256, -1000);
  // gold lapels
  ctx.fillStyle = '#F2B23E'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.moveTo(256 + s2 * 12, 360); ctx.lineTo(256 + s2 * 60, 340); ctx.lineTo(256 + s2 * 26, 470); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // white gloves over the ink hands
  for (const k of ['L', 'R']) { const [hx, hy] = hands[k]; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(hx, hy, 24, 26, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  // neck + hourglass head
  ctx.fillStyle = '#2A2A3A'; ctx.beginPath(); ctx.roundRect(240, 290, 32, 50, 8); ctx.fill(); ctx.stroke();
  ctx.translate(256, 120); ctx.scale(0.6, 0.6);
  hourglass({ eye: st.eye || 'open', look: st.eyeLook, sand: st.sand, bob: 0 }, st.t || 0);
  ctx.restore();
}
