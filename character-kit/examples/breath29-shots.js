// THIS MAN HELD HIS BREATH FOR 29 MINUTES (Body Glitch, host v2 + shape-shifting Blip)
// Hook: Blip puffs his cheeks, a stopwatch races to 29:03 (Vitomir Maričić's oxygen-assisted record).
// Then: 10 min of pure oxygen (tank + O₂ meter); face down in the pool, heart slowing (x-ray heart + BPM meter);
// the dive reflex pushes blood from the limbs to the brain (signals + brain glow); without O₂ his best is 10:08;
// "COULD YOU DO ONE? ✅/❌", follow line, loop back into the hook.
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { camera } from './core/engine.js';
import { Host } from './core/host.js';
import { Shifter } from './core/shift.js';
import { studio } from './core/studio.js';
import { popIn, track, drag, alive, mouthFor, breathe as hostBreathe } from './core/motion.js';
import { pill, label } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const YEL = '#FFD43B', RED = '#FF4D4D', GRN = '#4BE38A', BLUE = '#5EC8FF', DARK = 'rgba(12,14,20,0.82)';
const imp = (x, d = 7) => (x < 0 ? 0 : x < 0.03 ? x / 0.03 : Math.exp(-(x - 0.03) * d));

function meter(x, y, w, k, col, txt) {
  ctx.save(); ctx.fillStyle = 'rgba(12,14,20,0.82)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 18, y - 58, w + 36, 116, 58); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 40, w, 80, 40); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 40, Math.max(80, w * k), 80, 40); ctx.fill();
  ctx.font = '900 54px Inter'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 2); ctx.restore();
}

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = camera(30);
  const LOOK = { aperture: 0.0028, maxblur: 0.011, bloom: 0.34, bloomThreshold: 0.78, vignette: 0.45, warm: 0.04, exposure: 1.02 };

  const ST = studio(E), host = new Host({}), blip = new Shifter({ forms: ['human', 'xray'] });
  ST.scene.add(host.group, blip.group);
  const HX = -0.25, BX = 0.3, BZ = 0.12;
  const HF = blip.forms.human, XF = blip.forms.xray, HH = HF.human, XH = XF.human;

  // ── times ─────────────────────────────────────────────────────────────────
  const T_29 = Wd('twenty-nine', 0), T_MIN = Wd('minutes', 0);
  const T_PURE = Wd('pure', 1), T_TEN1 = Wd('ten', 1), T_LOAD = Wd('loading', 1), T_TANK = Wd('tank', 1);
  const T_POOL = Wd('pool', 2), T_HEART = Wd('heart', 2), T_SLOW = Wd('slow', 2);
  const T_PUSH = Wd('pushed', 3), T_MUSC = Wd('muscles', 3), T_BRAIN = Wd('brain', 3);
  const T_WITHOUT = Wd('Without', 4), T_TRICK = Wd('trick', 4), T_STILL = Wd('still', 4), T_TEN2 = Wd('ten', 4);
  const T_COULD = Wd('Could', 5), T_YES = Wd('Yes', 5), T_BECAUSE = Wd('Because', 5), T_GIVES = Wd('gives', 5);
  const PLAN = [{ t: -5, form: 'human' }, { t: L(2) - 0.08, form: 'xray', charge: 0.02 }, { t: L(4) - 0.08, form: 'human', charge: 0.02 }];
  Shifter.cues(PLAN.slice(1), cue);

  // ── props: puffed cheeks, oxygen tank, blood dots ────────────────────────
  const skin = new THREE.MeshStandardMaterial({ color: '#8EDCEA', roughness: 0.5 });
  const puffs = [-1, 1].map((sx) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), skin); m.position.set(sx * 0.05, 0.085, 0.1); m.scale.set(0.04, 0.035, 0.035); HH.head.add(m); return m; });
  const tank = new THREE.Group(); { const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.55, 8, 20), new THREE.MeshStandardMaterial({ color: '#2FBF71', roughness: 0.35, metalness: 0.3 })); body.position.y = 0.34; const top = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.07, 16), new THREE.MeshStandardMaterial({ color: '#EDEDED', metalness: 0.6, roughness: 0.3 })); top.position.y = 0.69; tank.add(body, top); body.castShadow = true; }
  tank.position.set(BX + 0.27, 0, BZ - 0.05); ST.scene.add(tank);
  // red blood dots that stream from the limbs up to the brain during line 3
  const dotM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF5A3A').multiplyScalar(1.7) }), dots = [];
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), dotM); m.visible = false; ST.scene.add(m); dots.push(m); }
  const brainM = XF.brain.material;

  // ── the host ──────────────────────────────────────────────────────────────
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const SHRUG = { ...REST, shL: [24, 0, 38], shR: [24, 0, 38], elL: 75, elR: 75, smile: 0.8, brow: [0.8, 0], head: [-4, 18, 6] };
  const act = track([
    { t: 0, pose: POINT }, { t: T_MIN - 0.05, d: 0.3, pose: SHOCK },
    { t: L(1) - 0.05, d: 0.35, pose: POINT }, { t: T_TANK - 0.05, d: 0.3, pose: SHRUG },
    { t: L(2) - 0.05, d: 0.35, pose: POINT }, { t: L(4) - 0.05, d: 0.3, pose: SHRUG },
    { t: T_COULD - 0.05, d: 0.35, pose: { ...POINT, head: [0, 10, 0], smile: 0.9 } },
  ]);

  // Blip holds his breath through the record beats
  const holdK = (t) => (t < L(1) - 0.08 ? 1 : t > L(2) - 0.08 && t < L(4) - 0.08 ? 1 : 0);
  const heartRate = (t) => lerp(1.1, 0.35, eio(seg(t, T_HEART - 0.2, T_SLOW + 0.8)));   // beats slow across line 2

  /** one frame */
  function show(t, o) {
    blip.group.position.set(BX, 0, BZ); blip.group.rotation.set(0, o.turn ?? -0.15, 0);
    const s = blip.update(t, PLAN, {}), f = blip.current, h = f.human;
    if (o.flashK != null) { blip.flash.visible = false; blip.ring.material.opacity *= 0.5; f.mats.forEach((m) => { if (!m.uniforms && m.emissive) m.emissiveIntensity *= 0.25 + 0.75 * o.flashK; if (m.uniforms?.uS) m.uniforms.uS.value = 1.15 + (m.uniforms.uS.value - 1.15) * o.flashK; }); blip.light.intensity *= o.flashK; }
    const w = Math.sin(t * 2.2);
    if (s.form === 'human') {
      const hk = holdK(t);
      h.pose({ spine: [0, w * 2, 0], head: [-4, w * 2, 0], shL: [6, 0, 12], shR: [6, 0, 12], elL: 24, elR: 24 });
      puffs.forEach((p) => { p.visible = hk > 0; p.scale.set(0.04, 0.035, 0.035).multiplyScalar(1 + 0.08 * Math.sin(t * 6)); });
      f.face.set({ lid: 0, smile: hk ? -0.1 : 0.6, look: [0, 0.2] });
    } else puffs.forEach((p) => (p.visible = false));
    if (s.form === 'xray') {
      f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.kidneys.forEach((k) => (k.visible = false)); f.diaG.visible = false;
      // lying flat, floating: gentle horizontal sway reads as "face down in the pool"
      const lie = eio(seg(t, L(2) - 0.08, L(2) + 0.6)) * (1 - eio(seg(t, L(4) - 0.9, L(4) - 0.3)));
      h.pose({ spine: [0, w * 2, 0], head: [-3 + 8 * lie, w * 3, 0], shL: [4, 0, 20], shR: [4, 0, 20], elL: 16, elR: 16 });
      f.lungs.forEach((l) => l.scale.setScalar(1.08));                                   // lungs held full
      // slow heartbeat (replaces the built-in beat): scale + glow on heartRate
      const hr = heartRate(t), beat = Math.pow(Math.max(0, Math.sin(t * hr * 2 * Math.PI)), 6);
      f.heart.scale.setScalar(1 + beat * 0.28); f.heart.material.emissiveIntensity = 0.5 + beat * 1.8;
      // line 3: blood dots stream from hands/feet to the brain, brain glows
      const bOn = t > T_PUSH - 0.1 && t < L(4) - 0.08;
      if (bOn) { const paths = [XH.spine.localToWorld(V3(0.2, 0.05, 0)), XH.spine.localToWorld(V3(-0.2, 0.05, 0)), XH.spine.localToWorld(V3(0.08, -0.35, 0)), XH.spine.localToWorld(V3(-0.08, -0.35, 0))];
        const head = XF.brain.getWorldPosition(V3());
        dots.forEach((m, i) => { const u = ((t - T_PUSH) * 0.9 + hash(i)) % 1; m.visible = true; m.position.copy(lerpV(paths[i % 4], head, eio(u))); m.scale.setScalar(0.8 + 0.5 * hash(i + 5)); }); }
      else dots.forEach((m) => (m.visible = false));
      const gl = t > T_BRAIN - 0.15 && t < L(4) - 0.08 ? 0.5 + 0.5 * Math.sin(t * 10) : 0;
      brainM.color.set(gl ? '#FFD28A' : '#F2A3C0'); brainM.emissiveIntensity = 0.3 + 1.4 * gl;
      f.face.set({ lid: 0.6 });                                                           // calm, eyes nearly shut
    }
    blip.group.updateMatrixWorld(true);
    tank.visible = t > L(1) - 0.08 && t < L(2) - 0.08;
    // host
    const p0 = drag(act, t), pz = alive(p0, t, { seed: 6, talk: mouthFor(t) }); host.pose(pz); hostBreathe(host, t); host.belly(0); host.group.position.set(HX, 0, 0); host.group.visible = !o.noHost; host.group.updateMatrixWorld(true);
    ST.setMood(Math.max(s.xray * (o.xk ?? 0.7), o.mood ?? 0.15));
    if (o.aim) Object.assign(o, o.aim());
    const at = o.at.clone(), pos = o.pos.clone(), shake = s.kick + (o.shake || 0);
    pos.x += Math.sin(t * 83) * 0.012 * shake; pos.y += Math.cos(t * 97) * 0.012 * shake;
    cam.position.copy(pos); cam.lookAt(at);
    E.render(ST.scene, cam, { ...LOOK, focus: pos.distanceTo(o.focus || at), bloom: LOOK.bloom + s.xray * 0.12, bloomThreshold: lerp(0.78, 0.55, s.xray), ...(o.look || {}) });
    return s;
  }
  const WIDE = (k) => ({ pos: lerpV(V3(0.03, 1.02, 4.45), V3(0.06, 1.0, 4.1), k), at: V3(0.04, 0.9, 0), focus: V3(0.04, 0.9, 0.05), look: { aperture: 0.0016 } });
  const TWO = (k) => ({ pos: lerpV(V3(0.1, 1.0, 3.5), V3(0.14, 0.98, 3.15), k), at: V3(0.08, 0.88, 0), focus: V3(0.12, 0.88, BZ), look: { aperture: 0.0016 } });
  const CHEST = (k, y = 0.3, d0 = 1.35, d1 = 1.1) => { const c = XH.spine.localToWorld(V3(0, y, 0)); return { pos: lerpV(c.clone().add(V3(0.2, 0.06, d0)), c.clone().add(V3(0.16, 0.05, d1)), k), at: c, focus: c, look: { aperture: 0.0012 } }; };
  const clock = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

  // 1 · hook: 29 minutes
  add({ id: 'S00', at: 0, note: 'two-shot: Blip with puffed cheeks holding his breath, a stopwatch pill races to 29:03; red "29 MINUTES 🤯" stakes pill', draw(lt, d, t, blit) {
    const s = show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    const sec = 1743 * eo(seg(t, 0.1, T_29 + 0.8)); pill(`⏱ ${clock(sec)}`, 540, 300, 1 + 0.03 * Math.sin(t * 20), '#111', YEL, 96);
    if (t > T_29 + 0.5) pill('29 MINUTES 🤯', 540, 440, popIn(t - T_29 - 0.5), '#FFFFFF', 'rgba(190,16,24,0.95)', 62);
  } });
  cue(0.1, 'tock', { gain: 0.5 }); cue(T_29 + 0.5, 'pop'); cue(T_MIN, 'thud', { gain: 0.5 });

  // 2 · ten minutes of pure oxygen
  add({ id: 'S01', at: cut(1), note: 'wide two-shot: green oxygen tank next to Blip; "PURE OXYGEN · 10 MIN" pill; O₂ meter fills blue like a tank charging', draw(lt, d, t, blit) {
    const s = show(t, { ...WIDE(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_PURE - 0.1) pill('PURE OXYGEN 🫧 · 10 MIN', 540, 300, popIn(t - T_PURE + 0.1), '#111', GRN, 56);
    if (t > T_LOAD - 0.1) meter(540, 440, 520, 0.2 + 0.8 * eio(seg(t, T_LOAD - 0.1, T_TANK + 0.4)), BLUE, 'O₂ LOADING…');
  } });
  cue(T_PURE - 0.1, 'bubbles', { dur: 1.2, gain: 0.5 }); cue(T_TANK, 'sparkle', { gain: 0.6 });

  // 3 · face down in the pool, heart slows
  add({ id: 'S02', at: cut(2), note: 'x-ray chest close-up: beating heart visibly slows; BPM meter drops 70 → 25; "HEART SLOWS ⬇" pill', draw(lt, d, t, blit) {
    const s = show(t, { ...CHEST(eio(lt / d), 0.35, 1.5, 1.25), noHost: true, flashK: 0.2 }); blit();
    const bpm = Math.round(lerp(70, 25, eio(seg(t, T_HEART - 0.2, T_SLOW + 0.8))));
    if (t > T_POOL - 0.1) meter(540, 300, 520, bpm / 100, bpm < 40 ? BLUE : '#FF9F1C', `❤ ${bpm} BPM`);
    if (t > T_SLOW - 0.1) pill('HEART SLOWS ⬇', 540, 1180, popIn(t - T_SLOW + 0.1), '#FFFFFF', DARK, 66);
  } });
  cue(T_HEART, 'thud', { gain: 0.5 }); cue(T_SLOW + 0.7, 'thud', { gain: 0.35 });

  // 4 · blood to the brain
  add({ id: 'S03', at: cut(3), note: 'x-ray medium on head + chest: red blood dots stream from arms and legs up to the glowing brain; "ALL BLOOD → BRAIN 🧠"', draw(lt, d, t, blit) {
    const s = show(t, { ...CHEST(eio(lt / d), 0.5, 2.0, 1.75), noHost: true, flashK: 0.2 }); blit();
    if (t > T_PUSH - 0.1) pill('DIVE REFLEX', 540, 300, popIn(t - T_PUSH + 0.1), '#111', YEL, 58);
    if (t > T_BRAIN - 0.1) pill('ALL BLOOD → BRAIN 🧠', 540, 1180, popIn(t - T_BRAIN + 0.1), '#FFFFFF', RED, 62);
  } });
  cue(T_PUSH, 'whoosh', { gain: 0.4 }); cue(T_BRAIN, 'pop');

  // 5 · without the trick: 10:08
  add({ id: 'S04', at: cut(4), note: 'wide two-shot, Blip back to human: "NO OXYGEN TRICK ❌" then "STILL 10:08 😤"', draw(lt, d, t, blit) {
    const s = show(t, { ...WIDE(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_TRICK - 0.1) pill('NO OXYGEN TRICK ❌', 540, 300, popIn(t - T_TRICK + 0.1), '#FFFFFF', DARK, 58);
    if (t > T_TEN2 - 0.1) pill('STILL 10:08 😤', 540, 440, popIn(t - T_TEN2 + 0.1), '#111', YEL, 66);
  } });
  cue(T_TRICK, 'pop'); cue(T_TEN2, 'sparkle', { gain: 0.6 });

  // 6 · could you do one minute? (loops into the hook)
  add({ id: 'S05', at: cut(5), note: 'two-shot: host asks the question; "✅ YES / ❌ NO" pills, follow line; stopwatch pill reappears, looping to the opening', draw(lt, d, t, blit) {
    const s = show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_COULD - 0.05) pill('COULD YOU DO 1 MINUTE?', 540, 300, popIn(t - T_COULD + 0.05), '#FFFFFF', DARK, 54);
    if (t > T_YES - 0.05) { pill('✅ YES', 400, 440, popIn(t - T_YES + 0.05), '#111', GRN, 62); pill('❌ NO', 690, 440, popIn(t - T_YES + 0.05), '#FFFFFF', RED, 62); }
    if (t > T_BECAUSE - 0.05) pill('FOLLOW FOR DAILY GLITCHES', 540, 1180, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(37,99,235,0.92)', 46);
    if (t > T_GIVES - 0.05) pill(`⏱ ${clock(0)}`, 540, 580, popIn(t - T_GIVES + 0.05), '#111', YEL, 72);
  } });
  cue(T_YES, 'pop'); cue(T_BECAUSE, 'pop', { gain: 0.5 }); cue(T_GIVES + 0.3, 'tock', { gain: 0.6 });

  return { shots: S, cues: CUES };
}
