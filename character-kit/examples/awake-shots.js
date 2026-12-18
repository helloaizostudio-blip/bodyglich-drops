// (adapted) HOW SURGEONS SEW A SEVERED FINGER BACK ON (Body Glitch, host v2 + shape-shifting Blip)
// Hook: a severed-finger prop floats between host and Blip, a countdown races from 06:00:00 ("within six hours").
// Then: close-ups on props: the bone is shortened and fixed with a plate + screws; under a "microscope" lens the artery
// (red) and vein (blue) are stitched; Blip turns x-ray as the blood flows again and the finger pinks up (~85% survive);
// the finger sits in ice ("keep it cold, 24 hours"); question ✅/❌ and a loop back into the hook.
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { camera } from './core/engine.js';
import { Host } from './core/host.js';
import { Shifter } from './core/shift.js';
import { studio } from './core/studio.js';
import { popIn, track, drag, alive, mouthFor, breathe as hostBreathe } from './core/motion.js';
import { pill } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const BLUEP = '#8FD8FF';
const YEL = '#FFD43B', RED = '#FF4D4D', GRN = '#4BE38A', BLUE = '#5EC8FF', DARK = 'rgba(12,14,20,0.82)';

const NOTEXT = new URLSearchParams(location.search).has('notext');
function meter(x, y, w, k, col, txt) {
  if (NOTEXT) return;
  ctx.save(); ctx.fillStyle = 'rgba(12,14,20,0.82)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 18, y - 58, w + 36, 116, 58); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 40, w, 80, 40); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 40, Math.max(80, w * k), 80, 40); ctx.fill();
  ctx.font = '900 54px Inter'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 2); ctx.restore();
}
/** dark circular "microscope lens" mask around the screen centre */
function lens(cy, r) {
  ctx.save(); ctx.fillStyle = 'rgba(4,5,8,0.96)'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, cy, r, 0, Math.PI * 2, true); ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W / 2, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
}


export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = camera(30);
  const LOOK = { aperture: 0.0028, maxblur: 0.011, bloom: 0.34, bloomThreshold: 0.78, vignette: 0.45, warm: 0.04, exposure: 1.02 };
  const ST = studio(E), host = new Host({}), blip = new Shifter({ forms: ['human', 'xray'] });
  ST.scene.add(host.group, blip.group);
  const HX = -0.25, BX = 0.3, BZ = 0.12;

  // ── times ─────────────────────────────────────────────────────────────────
  const T_ELEV = Wd('eleven', 0), T_DAYS = Wd('days', 0), T_STRAIGHT = Wd('straight', 0);
  const T_264 = Wd('two', 1), T_HOURS = Wd('hours', 1), T_SEV = Wd('seventeen', 1);
  const T_THREE = Wd('three', 2), T_MEM = Wd('memory', 2), T_APART = Wd('apart', 2);
  const T_SLEPT = Wd('slept', 3), T_FOURT = Wd('fourteen', 3);
  const T_COULD = Wd('Could', 4), T_YES = Wd('Yes', 4), T_BECAUSE = Wd('Because', 4), T_ELEVB = Wd('eleven', 4);
  const PLAN = [{ t: -5, form: 'human' }, { t: L(1) - 0.08, form: 'xray', charge: 0.02 }, { t: L(3) - 0.08, form: 'human', charge: 0.02 }];
  Shifter.cues(PLAN.slice(1), cue);

  // ── props ─────────────────────────────────────────────────────────────────
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const eyeG = new THREE.Group();
  const scl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 48, 32), mat('#F3E6E0', { roughness: 0.35 }));
  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 24), mat('#3B7A4F', { roughness: 0.3 })); iris.scale.z = 0.4; iris.position.z = 0.125;
  const pup = new THREE.Mesh(new THREE.SphereGeometry(0.028, 24, 16), new THREE.MeshBasicMaterial({ color: '#050505' })); pup.scale.z = 0.4; pup.position.z = 0.143;
  const lidU = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat('#C98B6B', { roughness: 0.6 }));
  const lidD = new THREE.Mesh(new THREE.SphereGeometry(0.15, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#C98B6B', { roughness: 0.6 }));
  lidU.rotation.x = Math.PI / 2; lidD.rotation.x = Math.PI / 2;
  const veins = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + hash(i) * 0.3, v = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.07, 0.004), new THREE.MeshBasicMaterial({ color: '#C21F2B' })); v.geometry.translate(0, 0.035, 0); const r = 0.1; v.position.set(Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0.1 + 0.02 * hash(i + 3)); v.rotation.z = -a; veins.push(v); eyeG.add(v); }
  eyeG.add(scl, iris, pup, lidU, lidD);
  const clockG = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 48), mat('#F4F4F4')); face.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 12, 48), mat('#2B2F3A'));
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.11, 0.006), mat('#E0343A', { emissive: '#5a0a10', emissiveIntensity: 0.6 })); hand.geometry.translate(0, 0.055, 0); hand.position.z = 0.014;
  const bellL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#D8B04A', { metalness: 0.6 })); bellL.position.set(-0.1, 0.13, 0);
  const bellR = bellL.clone(); bellR.position.x = 0.1;
  clockG.add(face, rim, hand, bellL, bellR);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, tk = new THREE.Mesh(new THREE.BoxGeometry(0.006, i % 3 ? 0.012 : 0.022, 0.004), mat('#222')); tk.position.set(Math.sin(a) * 0.112, Math.cos(a) * 0.112, 0.012); tk.rotation.z = -a; clockG.add(tk); }
  const brainG = new THREE.Group(), brainM = mat('#F08AA8', { roughness: 0.55, emissive: '#5a1030', emissiveIntensity: 0.4 });
  [-1, 1].forEach((sx) => { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), brainM); lb.scale.set(0.95, 0.8, 1.15); lb.position.x = sx * 0.075; brainG.add(lb);
    for (let i = 0; i < 7; i++) { const g = new THREE.Mesh(new THREE.TorusGeometry(0.06 + 0.005 * i, 0.006, 8, 24, Math.PI), mat('#C9607F')); g.position.set(sx * 0.075, -0.03 + i * 0.016, 0.07); g.rotation.set(0.3 * hash(i), 0.2, hash(i + 1) * 3); brainG.add(g); } });
  const props = { eye: eyeG, clock: clockG, brain: brainG };
  Object.values(props).forEach((g) => { g.visible = false; ST.scene.add(g); });

  // ── the host ──────────────────────────────────────────────────────────────
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const SHRUG = { ...REST, shL: [24, 0, 38], shR: [24, 0, 38], elL: 75, elR: 75, smile: 0.8, brow: [0.8, 0], head: [-4, 18, 6] };
  const act = track([
    { t: 0, pose: POINT }, { t: L(1) - 0.05, d: 0.3, pose: SHOCK },
    { t: L(2) - 0.05, d: 0.35, pose: POINT }, { t: L(3) - 0.05, d: 0.3, pose: SHRUG },
    { t: L(4) - 0.05, d: 0.35, pose: POINT }, { t: T_COULD - 0.05, d: 0.35, pose: { ...POINT, head: [0, 10, 0], smile: 0.9 } },
  ]);

  function show(t, o) {
    blip.group.position.set(BX, 0, BZ); blip.group.rotation.set(0, o.turn ?? -0.15, 0);
    const s = blip.update(t, PLAN, {}), f = blip.current, h = f.human, w = Math.sin(t * 2.2);
    blip.group.visible = !o.noBlip;
    if (o.flashK != null) { blip.flash.visible = false; blip.ring.material.opacity *= 0.5; f.mats.forEach((m) => { if (!m.uniforms && m.emissive) m.emissiveIntensity *= 0.25 + 0.75 * o.flashK; if (m.uniforms?.uS) m.uniforms.uS.value = 1.15 + (m.uniforms.uS.value - 1.15) * o.flashK; }); blip.light.intensity *= o.flashK; }
    if (s.form === 'human') { h.pose({ spine: [0, w * 2, 0], head: [-4, w * 2, 0], shL: [6, 0, 12], shR: [6, 0, 12], elL: 24, elR: 24 }); f.face.set({ lid: 0, smile: 0.7, look: [0, 0.2] }); }
    if (s.form === 'xray') {
      f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.kidneys.forEach((k) => (k.visible = false)); f.diaG.visible = false;
      h.pose({ spine: [0, w * 2, 0], head: [-3, w * 3, 0], shL: [4, 0, 20], shR: [4, 0, 20], elL: 16, elR: 16 });
      const beat = o.still ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.9 * 2 * Math.PI)), 6);
      f.heart.scale.setScalar(1 + beat * 0.3); f.heart.material.emissiveIntensity = o.still ? 0.1 : 0.6 + beat * 2;
      f.face.set({ lid: 0 });
    }
    blip.group.updateMatrixWorld(true);
    Object.entries(props).forEach(([k, g]) => (g.visible = o.prop === k));
    if (o.prop && o.pp) props[o.prop].position.copy(o.pp);
    if (o.pre) o.pre(t);
    const p0 = drag(act, t), pz = alive(p0, t, { seed: 6, talk: mouthFor(t) }); host.pose(pz); hostBreathe(host, t); host.belly(0); host.group.position.set(HX, 0, 0); host.group.visible = !o.noHost; host.group.updateMatrixWorld(true);
    ST.setMood(Math.max(s.xray * 0.7, o.mood ?? 0.15));
    const at = o.at.clone(), pos = o.pos.clone(), shake = s.kick + (o.shake || 0);
    pos.x += Math.sin(t * 83) * 0.012 * shake; pos.y += Math.cos(t * 97) * 0.012 * shake;
    cam.position.copy(pos); cam.lookAt(at);
    E.render(ST.scene, cam, { ...LOOK, focus: pos.distanceTo(o.focus || at), bloom: LOOK.bloom + s.xray * 0.12, bloomThreshold: lerp(0.78, 0.55, s.xray), ...(o.look || {}) });
    return s;
  }
  const TWO = (k) => ({ pos: lerpV(V3(0.1, 1.0, 3.5), V3(0.14, 0.98, 3.15), k), at: V3(0.08, 0.88, 0), focus: V3(0.12, 0.88, BZ), look: { aperture: 0.0016 } });
  const CLOSE = (c, k, d0 = 0.75, d1 = 0.62, side = 0.05) => ({ pos: lerpV(c.clone().add(V3(side, 0.05, d0)), c.clone().add(V3(-side * 0.4, 0.03, d1)), k), at: c, focus: c, look: { aperture: 0.0009 } });
  const CB = V3(0, 1.0, 0.3);
  const fmt = (c) => `${c.toFixed(1)}°C`;

  // 1 · hook: bloodshot eye extreme close-up, hour counter racing 0 -> 264, "11 DAYS" slams in
  add({ id: 'S00', at: 0, note: 'extreme close-up of a bloodshot eye, veins growing, lids drooping, camera pushing in; hour counter races; "11 DAYS" slam', draw(lt, d, t, blit) {
    const hrs = Math.round(lerp(0, 264, eo(seg(t, 0.1, 1.2))));
    const droop = 0.35 + 0.4 * Math.sin(t * 3) ** 2 * 0.3 + 0.2 * seg(t, 0, 1.2);
    show(t, { ...CLOSE(CB, eio(Math.min(1, lt / 1.2)), 0.95, 0.68, 0.0), noHost: true, noBlip: true, prop: 'eye', pp: CB.clone(), mood: 0.1, shake: 0.4, pre: () => {
      veins.forEach((v, i) => (v.scale.y = 0.4 + 1.6 * seg(t, 0.05 + i * 0.03, 0.9)));
      lidU.position.y = 0.14 - droop * 0.14 * 0.0; lidU.rotation.x = Math.PI / 2 - droop * 0.9; lidD.rotation.x = Math.PI / 2 + 0.25 * droop;
      pup.position.x = iris.position.x = Math.sin(t * 4) * 0.01;
    } }); blit();
    const k = popIn(t - 0.02); pill('11 DAYS', 540, 1180, 1.5 - 0.5 * eo(seg(t, 0.05, 0.35)), '#FFFFFF', 'rgba(190,16,24,0.95)', 110 * Math.min(1, k + 0.2));
    pill(`⏱ ${hrs} HRS`, 540, 300, 1 + 0.02 * Math.sin(t * 18), '#FFFFFF', 'rgba(37,99,235,0.95)', 80);
    if (t > T_STRAIGHT - 0.3) pill('😳 NO SLEEP', 540, 440, popIn(t - T_STRAIGHT + 0.3), '#111', YEL, 60);
  } });
  cue(0.05, 'slam', { gain: 0.7 }); cue(0.12, 'whoosh', { gain: 0.5 }); for (let k = 0; k < 5; k++) cue(0.3 + k * 0.45, 'tock', { gain: 0.4 }); cue(T_ELEV, 'thud', { gain: 0.5 });

  // 2 · alarm clock: 264 hours, age 17
  add({ id: 'S01', at: cut(1), note: 'close-up of an alarm clock hand spinning fast; "264 HOURS" and "AGE 17" slam in', draw(lt, d, t, blit) {
    show(t, { ...CLOSE(CB, eio(lt / d), 0.95, 0.6), noHost: true, noBlip: true, prop: 'clock', pp: CB.clone(), mood: 0.1, shake: 0.5 * Math.pow(Math.max(0, Math.sin(t * 9)), 6), pre: () => { hand.rotation.z = -(t - L(1)) * 9; bellL.rotation.z = Math.sin(t * 60) * 0.15; bellR.rotation.z = -Math.sin(t * 60) * 0.15; } }); blit();
    if (t > T_264 - 0.05) pill('264 HOURS', 540, 300, 1 + 0.5 * (1 - eo(seg(t, T_264 - 0.05, T_264 + 0.25))), '#FFFFFF', RED, 80);
    if (t > T_SEV - 0.1) pill('🧒 AGE 17', 540, 440, popIn(t - T_SEV + 0.1), '#111', YEL, 66);
  } });
  cue(T_264, 'slam', { gain: 0.6 }); cue(T_SEV, 'pop', { gain: 0.6 });

  // 3 · day three: memory failing, brain flickers
  add({ id: 'S02', at: cut(2), note: 'brain close-up flickering and greying; "DAY 3" then "MEMORY FADING"', draw(lt, d, t, blit) {
    const k = seg(t, T_THREE, T_APART), fl = 0.5 + 0.5 * Math.sin(t * 38);
    show(t, { ...CLOSE(CB, eio(lt / d), 1.15, 0.9), noHost: true, noBlip: true, prop: 'brain', pp: CB.clone(), mood: 0.1, shake: 0.3 + 0.6 * k * fl, pre: () => { brainM.emissiveIntensity = 0.5 * (1 - k) + 0.9 * k * fl; brainM.color.set('#F08AA8').lerp(new THREE.Color('#8A8A92'), k); brainG.rotation.y = (t - L(2)) * 0.8; } }); blit();
    if (t > T_THREE - 0.4) pill('DAY 3', 540, 300, popIn(t - T_THREE + 0.4), '#FFFFFF', RED, 80);
    if (t > T_MEM - 0.05) pill('🧠 MEMORY FADING', 540, 440, popIn(t - T_MEM + 0.05), '#111', YEL, 58);
  } });
  cue(T_THREE, 'slam', { gain: 0.5 }); cue(T_MEM, 'glitch', { gain: 0.5 });

  // 4 · finally slept
  add({ id: 'S03', at: cut(3), note: 'two-shot, Blip back to human, host relieved; "😴 SLEPT 14 HRS"', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_SLEPT - 0.1) pill('😴 SLEPT 14 HRS', 540, 300, popIn(t - T_SLEPT + 0.1), '#FFFFFF', 'rgba(37,99,235,0.95)', 66);
    if (t > T_FOURT - 0.1) pill('THEN WOKE UP ✅', 540, 440, popIn(t - T_FOURT + 0.1), '#111', GRN, 58);
  } });
  cue(T_SLEPT, 'sparkle', { gain: 0.6 });

  // 5 · could you do it? loops into the hook
  add({ id: 'S04', at: cut(4), note: 'two-shot: host asks; YES/NO; follow line; "11 DAYS" loops to the hook', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_COULD - 0.05) pill('COULD YOU DO IT?', 540, 300, popIn(t - T_COULD + 0.05), '#FFFFFF', DARK, 54);
    if (t > T_YES - 0.05) { pill('✅ YES', 400, 440, popIn(t - T_YES + 0.05), '#111', GRN, 62); pill('❌ NO', 690, 440, popIn(t - T_YES + 0.05), '#FFFFFF', RED, 62); }
    if (t > T_BECAUSE - 0.05) pill('FOLLOW FOR DAILY GLITCHES', 540, 1180, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(37,99,235,0.92)', 46);
    if (t > T_ELEVB - 0.05) pill('😳 11 DAYS', 540, 580, popIn(t - T_ELEVB + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 72);
  } });
  cue(T_YES, 'pop'); cue(T_BECAUSE, 'pop', { gain: 0.5 }); cue(T_ELEVB + 0.2, 'tock', { gain: 0.6 });

  return { shots: S, cues: CUES };
}
