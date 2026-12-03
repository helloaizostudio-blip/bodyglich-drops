// MISPRINT × STYLIT: "Nothing to wear" (riso boil). Sponsored: Stylit is shown on screen and said in the voiceover.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Wd, T, lineWords } from './core/timing.js';
import { INK, text, shape, ellipse, rect, curve, inks, hash } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma, kid } from './core/chars.js';
import { bedroom, wardrobe, phone, cardigan } from './core/stylit.js';

const q = (t) => Math.floor(t * 12) / 12;
const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
const talk = (t) => 0.3 + 0.7 * Math.abs(Math.sin(q(t) * 11));
const nth = (word, line, n) => { const ws = lineWords(line).filter((w) => w.w.toLowerCase().replace(/[^a-z0-9]/g, '') === word); return ws[Math.min(n, ws.length - 1)].s; };
function sfx(str, x, y, size, k, col = 'yellow', rot = -0.1) {
  if (k <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const sc = lerp(0.4, 1, eob(clamp(k)));
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = INK.pink; ctx.fillText(str, 12, 12);
  ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = INK.line; ctx.strokeText(str, 0, 0); ctx.fillStyle = INK[col] || col; ctx.fillText(str, 0, 0);
  ctx.restore();
}

export function buildShots() {
  const shots = [], CUES = [];
  const add = (id, at, note, draw) => shots.push({ id, at, note, draw });
  const cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const at = (w, i) => Wd(w, i) - 0.06;
  const camLerp = (a, b, k) => S.camera(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  const WX = 120;                                     // wardrobe centre x
  const room = (t, o = {}) => { bedroom(); wardrobe(WX, 0, 0.9, o.open ?? 1, { tags: o.tags }); };

  // ───── L0 hook: an open wardrobe of identical yellow cardigans; Grandpa beside it, in one ─────
  { const st = cut(0), w61 = at('1961', 0);
    add('S01', st, 'hook: wardrobe already open, a wall of identical yellow cardigans, Grandpa proud in front', (lt, d, t) => {
      camLerp([-40, -540, 0.95], [-40, -530, 1.05], eio(clamp(lt / d)));
      room(t);
      grandpa(-430, 60, 0.95, { f: 1, age: 1, mood: 'proud', armR: [70, 30], blink: blink(t) });
      if (t > w61) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1961', 540, 1300, 96, eo(clamp((t - w61) / 0.18)), -0.1, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w61, 'stamp'); }

  // ───── L1 "He owns 41 of them." pan along the rail, numbered tags ─────
  { const st = cut(1), w41 = at('41', 1);
    add('S02', st, 'pan along the rail: tags 1, 6, 11… 41; big ×41', (lt, d, t) => {
      const k = eio(clamp(lt / d)); camLerp([WX - 300, -620, 1.9], [WX + 300, -620, 1.9], k);
      room(t, { tags: true });
      ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('×41', 540, 1300, 150, eo(clamp((t - w41) / 0.18)), -0.08, 'blue');
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w41, 'stamp'); }

  // ───── L2 "Grandma says he has nothing to wear." ─────
  { const st = cut(2), wn = at('nothing', 2);
    add('S03', st, 'Grandma, arms out at the wardrobe, unimpressed; Grandpa shrugs', (lt, d, t) => {
      camLerp([-120, -470, 1.15], [-120, -470, 1.22], eio(clamp(lt / d)));
      room(t);
      grandpa(-560, 60, 0.95, { f: 1, age: 1, mood: 'neutral', armR: [40, 30], armL: [40, 30], blink: blink(t) });
      grandma(-150, 60, 0.95, { f: -1, age: 1, mood: t > wn ? 'angry' : 'neutral', armR: [110, -20], talk: t > wn - 0.4 ? talk(t) : 0, bag: false });
    });
    cue(st, 'whoosh', { gain: 0.4 }); }

  // ───── L3 "So I downloaded Stylit." the grandson, phone, download bar ─────
  { const st = cut(3), ws = at('stylit', 3);
    add('S04', st, 'the grandson holds up his phone: the Stylit app downloads', (lt, d, t) => {
      camLerp([0, -420, 1.25], [0, -430, 1.4], eio(clamp(lt / d)));
      bedroom();
      kid(-260, 60, 0.95, { f: 1, mood: 'smug', armR: [100, -20], blink: blink(t) });
      phone(170, -480, 0.95, { screen: 'download', k: clamp((t - ws + 0.4) / 0.9), rot: 0.06 });
      if (t > ws) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('Stylit', 540, 1640, 130, eo(clamp((t - ws) / 0.18)), -0.06, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(ws, 'ding', { gain: 0.8 }); }

  // ───── L4 "It puts outfits on you with AI." close on the phone, outfits flicker, sparkles ─────
  { const st = cut(4);
    add('S05', st, 'phone close-up: the try-on screen flicks through looks, sparkles', (lt, d, t) => {
      camLerp([0, -560, 1.85], [0, -560, 1.95], eio(clamp(lt / d)));
      bedroom();
      const looks = ['suit', 'leather', 'tux']; phone(0, -480, 1.0, { outfit: looks[Math.floor(q(t) * 3) % 3], sparkle: true });
    });
    cue(st, 'sparkle', { gain: 0.6 }); }

  // ───── L5 "One photo of Grandpa, and Stylit put him in a suit." ─────
  { const st = cut(5), wsuit = at('suit', 5), wph = at('photo', 5);
    add('S06', st, 'the grandson photographs Grandpa (flash, CLICK)', (lt, d, t) => {
      camLerp([-120, -440, 1.1], [-120, -440, 1.18], eio(clamp(lt / d)));
      room(t);
      grandpa(-520, 60, 0.95, { f: 1, age: 1, mood: 'neutral', armR: [12, 10], blink: 0 });
      kid(220, 60, 0.95, { f: -1, mood: 'neutral', armR: [96, -10] });
      phone(30, -420, 0.42, { screen: 'camera', rot: -0.05 });
      const fl = clamp(1 - (t - wph - 0.3) / 0.25); if (t > wph + 0.3 && fl > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = fl * 0.85; ctx.fillStyle = '#FFF8EC'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (t - wph < 1.0) sfx('CLICK', 760, 1180, 110, clamp((t - wph - 0.3) / 0.12), 'yellow', 0.1);
    });
    add('S07', wsuit - 0.1, 'full-screen phone: Grandpa in a suit', (lt, d, t) => {
      camLerp([0, -560, 1.8], [0, -560, 1.88], eio(clamp(lt / d)));
      bedroom(); phone(0, -470, 1.0, { outfit: 'suit', sparkle: lt < 0.4, mood: 'happy' });
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wph + 0.3, 'pop', { gain: 0.8 }); cue(wsuit - 0.1, 'sparkle', { gain: 0.6 }); }

  // ───── L6 / L7 swipe: leather jacket, tuxedo ─────
  { const st = cut(6), st2 = cut(7);
    add('S08', st, 'swipe: leather jacket', (lt, d, t) => { camLerp([0, -560, 1.85], [0, -560, 1.9], eio(clamp(lt / d))); bedroom(); phone(0, -470, 1.0, { outfit: 'leather', sparkle: lt < 0.3, mood: 'sly' }); });
    add('S09', st2, 'swipe: tuxedo', (lt, d, t) => { camLerp([0, -560, 1.9], [0, -560, 1.96], eio(clamp(lt / d))); bedroom(); phone(0, -470, 1.0, { outfit: 'tux', sparkle: lt < 0.3, mood: 'proud' }); });
    cue(st, 'zip', { gain: 0.5 }); cue(st2, 'zip', { gain: 0.5 }); }

  // ───── L8 "Grandma went very quiet." ─────
  { const st = cut(8), wq = at('quiet', 8);
    add('S10', st, 'Grandma looking at the phone: speechless, cheeks pink, a heart floats up', (lt, d, t) => {
      camLerp([60, -560, 2.0], [60, -565, 2.15], eio(clamp(lt / d)));
      bedroom();
      grandma(60, 60, 0.95, { f: 1, age: 1, mood: t > wq - 0.3 ? 'shock' : 'neutral', armR: [90, -40], bag: false, blink: 0 });
      if (t > wq) S.heart(160, -720 - (t - wq) * 120, 0.9);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wq, 'sparkle', { gain: 0.5 }); }

  // ───── L9 "Grandpa looked at every single outfit. For an hour." ─────
  { const st = cut(9), wh = at('hour', 9);
    add('S11', st, 'Grandpa, phone at his nose, swiping; the clock races; 1 HOUR', (lt, d, t) => {
      camLerp([-60, -470, 1.3], [-60, -470, 1.38], eio(clamp(lt / d)));
      room(t);
      grandpa(-260, 60, 0.95, { f: 1, age: 1, mood: 'neutral', armR: [110, -40], look: [1, -0.2], blink: blink(t) });
      phone(-120, -470, 0.32, { outfit: ['suit', 'leather', 'tux'][Math.floor(q(t) * 4) % 3], rot: -0.2 });
      ctx.setTransform(1, 0, 0, 1, 0, 0); S.clock(880, 1180, 110, lt * 30);
      if (t > wh) S.stamp('1 HOUR', 540, 1660, 100, eo(clamp((t - wh) / 0.18)), -0.08, 'blue');
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(st, 'slide', { dur: 1.4, gain: 0.3 }); cue(wh, 'stamp'); }

  // ───── L10 "Then he asked if Stylit had it in yellow." ─────
  { const st = cut(10), wy = at('yellow', 10);
    add('S12', st, 'Grandpa (cardigan) holds the phone out to the grandson, deadly serious; on "yellow" the screen shows… a yellow tuxedo', (lt, d, t) => {
      camLerp([0, -480, 1.25], [0, -480, 1.33], eio(clamp(lt / d)));
      room(t);
      grandpa(-330, 60, 0.95, { f: 1, age: 1, mood: t > wy ? 'happy' : 'neutral', armR: [92, -10], talk: t < wy + 0.3 ? talk(t) : 0, blink: blink(t) });
      kid(330, 60, 0.95, { f: -1, mood: t > wy ? 'tired' : 'neutral', armR: [16, 10] });
      phone(-70, -480, 0.4, { outfit: t > wy ? 'cardigan' : 'tux', sparkle: t > wy && t < wy + 0.5, rot: 0.08 });
    });
    add('S13', wy - 0.05, 'punchline: full-screen phone, Stylit shows Grandpa in a YELLOW tuxedo; he beams', (lt, d, t) => {
      camLerp([0, -560, 1.75], [0, -560, 1.9], eio(clamp(lt / d)));
      bedroom(); phone(0, -470, 1.0, { outfit: 'ytux', sparkle: true, mood: 'happy' });
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wy, 'ding', { gain: 0.9 }); cue(wy, 'sparkle', { gain: 0.6 }); }

  return { shots, cues: CUES };
}
