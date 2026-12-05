// MISPRINT × STYLIT #2: "I texted Grandma" (iMessage-prank format, riso boil). Stylit is said in the VO and shown on every photo.
import { ctx, W, H, clamp, lerp, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd } from './core/timing.js';
import { INK } from './core/riso.js';
import * as S from './core/sets.js';
import { grandpa, grandma, kid } from './core/chars.js';
import { bedroom, wardrobe, phone } from './core/stylit.js';
import { chatPhone, miniPhone } from './core/chat.js';

const q = (t) => Math.floor(t * 12) / 12;
const blink = (t, o = 0) => (((t + o) % 3.1) < 0.12 ? 1 : 0);
const talk = (t) => 0.3 + 0.7 * Math.abs(Math.sin(q(t) * 11));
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
  const pop = (t, t0, d = 0.22) => clamp((t - t0) / d);
  const room = (t) => { bedroom(); wardrobe(520, 0, 0.9, 1); };
  const CH = [0, -560, 1.8];                      // full-screen chat framing
  const chatCam = (lt, d, z0 = 2.6, z1 = 2.72) => camLerp([0, -430, z0 + 0.0], [0, -430, z1], eio(clamp(lt / d)));

  // message times
  const tTux = 0.05, tWho = at('who', 5), tLeather = at('leather', 6), tSingle = at('single', 7) - 0.3, tBack = at('back', 9), tYes = at('tell', 11);
  const M = (t) => [
    { me: true, kind: 'photo', who: 'grandpa', outfit: 'tux', k: pop(t, tTux, 0.3) },
    ...(t < tWho && t > at('four', 4) - 0.3 ? [{ me: false, kind: 'typing', k: 1 }] : []),
    { me: false, kind: 'text', str: 'WHO IS THIS MAN', k: pop(t, tWho) },
    { me: true, kind: 'photo', who: 'grandpa', outfit: 'leather', k: pop(t, tLeather) },
    { me: false, kind: 'text', str: 'is he single', k: pop(t, tSingle) },
    ...(t < tBack && t > L(9) - 0.1 ? [{ me: false, kind: 'typing', k: 1 }] : []),
    { me: false, kind: 'photo', who: 'grandma', outfit: 'wedding', k: pop(t, tBack, 0.3) },
    { me: false, kind: 'text', str: 'tell him yes', k: pop(t, tYes) },
  ];

  // ───── L0 hook: the chat, a photo of Grandpa in a tuxedo whooshes in ─────
  { const st = cut(0), wt = at('tuxedo', 0);
    add('S01', st, 'hook: chat with Grandma, my photo of Grandpa in a tuxedo pops in (Stylit tag on the photo)', (lt, d, t) => {
      chatCam(lt, d, 2.5, 2.66); bedroom(); chatPhone(0, -470, 1.0, M(t), { status: 'Delivered' });
      if (t > wt) sfx('SENT', 840, 560, 100, pop(t, wt, 0.15), 'yellow', 0.12);
    });
    cue(st, 'whoosh', { gain: 0.5 }); cue(0.12, 'pop', { gain: 0.8 }); cue(wt, 'chirp', { gain: 0.6 }); }

  // ───── L1 the real Grandpa: yellow cardigan since 1961 ─────
  { const st = cut(1), w61 = at('1961', 1);
    add('S02', st, 'the real Grandpa, in the yellow cardigan, proud, wardrobe of identical cardigans', (lt, d, t) => {
      camLerp([80, -520, 1.05], [80, -515, 1.13], eio(clamp(lt / d)));
      room(t);
      grandpa(-140, 60, 0.95, { f: 1, age: 1, mood: 'proud', armR: [70, 30], blink: blink(t) });
      if (t > w61) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('SINCE 1961', 540, 1320, 96, eo(pop(t, w61, 0.18)), -0.1, 'pink'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w61, 'stamp'); }

  // ───── L2 "The tuxedo was Stylit." the grandson shows the app ─────
  { const st = cut(2), ws = at('stylit', 2);
    add('S03', st, 'the grandson, smug, holds up Stylit showing Grandpa in the tux', (lt, d, t) => {
      camLerp([0, -440, 1.25], [0, -450, 1.38], eio(clamp(lt / d)));
      bedroom();
      kid(-260, 60, 0.95, { f: 1, mood: 'smug', armR: [100, -20], blink: blink(t) });
      phone(170, -480, 0.95, { outfit: 'tux', rot: 0.06, sparkle: t > ws });
      if (t > ws) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('Stylit', 540, 1640, 130, eo(pop(t, ws, 0.18)), -0.06, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(ws, 'ding', { gain: 0.8 }); }

  // ───── L3 "It puts outfits on you with AI." ─────
  { const st = cut(3);
    add('S04', st, 'Stylit close-up: looks flick, sparkles', (lt, d, t) => {
      camLerp([0, -560, 1.85], [0, -560, 1.95], eio(clamp(lt / d)));
      bedroom(); const looks = ['suit', 'leather', 'tux']; phone(0, -480, 1.0, { outfit: looks[Math.floor(q(t) * 3) % 3], sparkle: true });
    });
    cue(st, 'sparkle', { gain: 0.6 }); }

  // ───── L4 "Grandma replied in four seconds." Grandma, phone buzzing, shocked ─────
  { const st = cut(4), w4 = at('four', 4);
    add('S05', st, 'Grandma grabs her buzzing phone, eyes wide; stamp 4 SEC', (lt, d, t) => {
      camLerp([0, -520, 1.3], [0, -530, 1.42], eio(clamp(lt / d)));
      bedroom();
      const sh = t < w4 + 0.4 ? Math.sin(t * 70) * 6 : 0;
      const hand = grandma(-60, 60, 0.95, { f: 1, age: 1, mood: 'shock', armR: [150, -50], bag: false, blink: 0 });
      miniPhone(-60 + hand[0] * 0.95 + sh, 60 + hand[1] * 0.95 - 50, 1.1, -0.1);
      if (t < w4 + 0.4) sfx('BZZT', 760, 900, 90, pop(t, st + 0.05, 0.12), 'yellow', 0.12);
      if (t > w4) S.stamp('4 SEC', 540, 1640, 120, eo(pop(t, w4, 0.18)), -0.08, 'pink');
    });
    cue(st + 0.05, 'chug', { gain: 0.5 }); cue(w4, 'stamp'); }

  // ───── L5-L7 the chat continues ─────
  { const st = cut(5);
    add('S06', st, 'chat: "WHO IS THIS MAN"', (lt, d, t) => { chatCam(lt, d); bedroom(); chatPhone(0, -470, 1.0, M(t)); });
    cue(tWho, 'pop', { gain: 0.8 }); }
  { const st = cut(6);
    add('S07', st, 'chat: I send the leather jacket photo', (lt, d, t) => { chatCam(lt, d, 2.62, 2.74); bedroom(); chatPhone(0, -470, 1.0, M(t), { status: t > tLeather + 0.3 ? 'Delivered' : '' }); });
    cue(tLeather, 'whoosh', { gain: 0.4 }); cue(tLeather + 0.05, 'pop', { gain: 0.7 }); }
  { const st = cut(7), ws = at('single', 7);
    add('S08', st, 'chat: "is he single"', (lt, d, t) => { chatCam(lt, d, 2.66, 2.8); bedroom(); chatPhone(0, -470, 1.0, M(t)); if (t > ws) sfx('?!', 860, 700, 140, pop(t, ws, 0.15), 'pink', 0.15); });
    cue(tSingle, 'pop', { gain: 0.8 }); }

  // ───── L8 "They've been married fifty-two years." both in the same room ─────
  { const st = cut(8), w52 = at('fifty', 8);
    add('S09', st, 'reveal: Grandma texting while standing right next to Grandpa (cardigan, oblivious); 52 YEARS', (lt, d, t) => {
      camLerp([0, -500, 1.05], [0, -505, 1.12], eio(clamp(lt / d)));
      room(t);
      grandpa(-250, 60, 0.95, { f: 1, age: 1, mood: 'neutral', armR: [20, 20], blink: blink(t, 1) });
      const hand = grandma(170, 60, 0.95, { f: -1, age: 1, mood: 'sly', armR: [150, -50], bag: false, look: [-1, 0.3], blink: blink(t) });
      miniPhone(170 - hand[0] * 0.95, 60 + hand[1] * 0.95 - 50, 1.0, 0.1);
      if (t > w52) { ctx.setTransform(1, 0, 0, 1, 0, 0); S.stamp('52 YEARS', 540, 1650, 110, eo(pop(t, w52, 0.18)), -0.08, 'blue'); }
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(w52, 'stamp'); }

  // ───── L9 "Then Grandma sent one back." typing… then a photo arrives ─────
  { const st = cut(9);
    add('S10', st, 'chat: Grandma typing… a photo arrives', (lt, d, t) => { chatCam(lt, d, 2.6, 2.68); bedroom(); chatPhone(0, -470, 1.0, M(t)); });
    cue(tBack, 'pop', { gain: 0.8 }); }

  // ───── L10 "Herself, in a wedding dress." the photo full screen ─────
  { const st = cut(10), wd = at('wedding', 10);
    add('S11', st, 'zoom on Grandma\'s photo: herself in a wedding dress (Stylit), hearts', (lt, d, t) => {
      camLerp([-50, -330, 3.5], [-50, -330, 3.8], eio(clamp(lt / d))); bedroom(); chatPhone(0, -470, 1.0, [{ me: false, kind: 'photo', who: 'grandma', outfit: 'wedding', k: 1 }]);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (t > wd) for (let i = 0; i < 3; i++) S.heart(200 + i * 340, 1650 - (t - wd) * 300 - i * 70, 1.3);
    });
    cue(st, 'whoosh', { gain: 0.4 }); cue(wd, 'sparkle', { gain: 0.7 }); }

  // ───── L11 "Tell him yes." ─────
  { const st = cut(11);
    add('S12', st, 'chat: "tell him yes"', (lt, d, t) => { chatCam(lt, d, 2.62, 2.74); bedroom(); chatPhone(0, -470, 1.0, M(t)); });
    cue(tYes, 'pop', { gain: 0.8 }); cue(tYes + 0.3, 'heartbeat', { gain: 0.5 }); }

  // ───── L12 "He doesn't know yet." Grandpa, cardigan, oblivious; ring box ─────
  { const st = cut(12), wk = at('know', 12);
    add('S13', st, 'button: Grandpa in his cardigan, totally oblivious; Grandma behind him, beaming, holding out her hand', (lt, d, t) => {
      camLerp([0, -480, 1.15], [0, -480, 1.22], eio(clamp(lt / d)));
      room(t);
      grandpa(-180, 60, 0.95, { f: 1, age: 1, mood: 'neutral', armR: [12, 10], blink: blink(t) });
      grandma(220, 60, 0.95, { f: -1, age: 1, mood: 'happy', armR: [80, -20], bag: false });
      if (t > wk) S.heart(250, -760 - (t - wk) * 120, 0.9);
    });
    cue(st, 'whoosh', { gain: 0.3 }); cue(wk, 'tock', { gain: 0.6 }); }

  return { shots, cues: CUES };
}
