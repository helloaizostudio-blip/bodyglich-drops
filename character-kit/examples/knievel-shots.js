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
  const T_NUM = 0.4, T_EVEL = Wd('Evel', 1), T_BUSES = Wd('buses', 1), T_GUIN = Wd('Guinness', 2), T_LIFE = Wd('lifetime', 2), T_HIT = Wd('hit', 3), T_75 = Wd('nineteen', 3);
  const T_COULD = Wd('Would', 4), T_YES = Wd('Yes', 4), T_BECAUSE = Wd('Because', 4);
  const PLAN = [{ t: -5, form: 'human' }, { t: L(1) - 0.08, form: 'xray', charge: 0.02 }, { t: L(3) - 0.08, form: 'human', charge: 0.02 }];
  Shifter.cues(PLAN.slice(1), cue);

  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const boneG = new THREE.Group(); const bones = [];
  for (let i = 0; i < 30; i++) { const b = new THREE.Group(), sh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 10), mat('#F4EFE4')); const k1 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), mat('#F4EFE4')), k2 = k1.clone(); k1.position.y = 0.17; k2.position.y = -0.17; b.add(sh, k1, k2); b.position.set(((i % 6) - 2.5) * 0.12, (Math.floor(i / 6) - 2) * 0.14, ((i * 7) % 5) * 0.02); b.rotation.z = (i * 1.7) % 3.14; b.scale.setScalar(0.001); boneG.add(b); bones.push(b); }
  const busG = new THREE.Group();
  for (let i = 0; i < 5; i++) { const bus = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.16), mat(i % 2 ? '#F5C518' : '#E8E8E8')); bus.position.x = -0.55 + i * 0.4; bus.position.y = 0.1; busG.add(bus); }
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.2), mat('#555')); ramp.position.set(-1.05, 0.1, 0); ramp.rotation.z = 0.35; busG.add(ramp);
  const rider = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), mat('#FF4D4D', { emissive: '#ff2020', emissiveIntensity: 0.8 })); busG.add(rider);
  const cupG = new THREE.Group(); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.06, 0.3, 24), mat('#FFC23A', { metalness: 0.9, roughness: 0.2, emissive: '#FF9A00', emissiveIntensity: 0.5 })); cup.position.y = 0.25; const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 12), mat('#FFC23A', { metalness: 0.9 })); stem.position.y = 0.04; const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.22), mat('#7a4a10')); base.position.y = -0.04; cupG.add(cup, stem, base);
  const props = { bones: boneG, buses: busG, cup: cupG };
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

  const N = (k) => Math.round(433 * k).toLocaleString('en-US');
  add({ id: 'S00', at: 0, note: 'bone pile grows, counter 0 -> 433', draw(lt, d, t, blit) {
    const k = eo(seg(t, 0.05, 1.5));
    show(t, { ...CLOSE(CB, 0.5, 1.5, 1.2), noHost: true, noBlip: true, prop: 'bones', pp: CB.clone(), mood: 0.1, shake: 0.4, pre: () => { bones.forEach((b, i) => b.scale.setScalar(Math.max(0.001, eob(seg(t, 0.05 + i * 0.04, 0.3 + i * 0.04))))); } }); blit();
    pill('433', 540, 1180, 1.5 - 0.5 * eo(seg(t, 0.05, 0.35)), '#FFFFFF', 'rgba(190,16,24,0.95)', 140);
    pill(`🦴 ${N(k)}`, 540, 300, 1 + 0.02 * Math.sin(t * 18), '#FFFFFF', 'rgba(37,99,235,0.95)', 80);
    if (t > 1.2) pill('BROKEN BONES', 540, 440, popIn(t - 1.2), '#111', YEL, 56);
  } });
  cue(0.05, 'slam', { gain: 0.7 }); cue(0.12, 'whoosh', { gain: 0.5 }); for (let k = 0; k < 5; k++) cue(0.3 + k * 0.4, 'tock', { gain: 0.4 }); cue(1.3, 'thud', { gain: 0.5 });

  add({ id: 'S01', at: cut(1), note: 'bike jump arcs over a row of buses', draw(lt, d, t, blit) {
    const k = seg(t, L(1), L(1) + 2.8);
    show(t, { ...CLOSE(CB, eio(lt / d), 3.4, 3.0, 0.0), noHost: true, noBlip: true, prop: 'buses', pp: V3(0, 0.7, 0.3), mood: 0.1, shake: 0.2, pre: () => { rider.position.set(-1.0 + 2.1 * k, 0.28 + 0.55 * Math.sin(Math.PI * k), 0); } }); blit();
    if (t > T_EVEL - 0.05) pill('EVEL KNIEVEL', 540, 300, popIn(t - T_EVEL + 0.05), '#FFFFFF', RED, 70);
    if (t > T_BUSES - 0.2) pill('🚌 OVER THE BUSES', 540, 440, popIn(t - T_BUSES + 0.2), '#111', YEL, 52);
  } });
  cue(T_EVEL, 'slam', { gain: 0.6 }); cue(T_BUSES, 'whoosh', { gain: 0.6 });

  add({ id: 'S02', at: cut(2), note: 'golden trophy spins', draw(lt, d, t, blit) {
    show(t, { ...CLOSE(CB, eio(lt / d), 2.7, 2.4), noHost: true, noBlip: true, prop: 'cup', pp: CB.clone().add(V3(0, -0.2, 0)), mood: 0.1, shake: 0.3, pre: () => { cupG.rotation.y = t * 2.5; } }); blit();
    if (t > T_GUIN - 0.05) pill('GUINNESS RECORD', 540, 300, popIn(t - T_GUIN + 0.05), '#FFFFFF', RED, 58);
    if (t > Wd('most', 2) - 0.05) pill('🏆 MOST BROKEN BONES', 540, 440, popIn(t - Wd('most', 2) + 0.05), '#111', YEL, 50);
  } });
  cue(T_GUIN, 'slam', { gain: 0.5 }); cue(Wd('most', 2), 'sparkle', { gain: 0.5 });

  add({ id: 'S03', at: cut(3), note: 'two-shot; 433 BY 1975', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_HIT - 0.1) pill('🦴 433 FRACTURES', 540, 300, popIn(t - T_HIT + 0.1), '#FFFFFF', RED, 62);
    if (t > T_75 - 0.1) pill('BY 1975', 540, 440, popIn(t - T_75 + 0.1), '#111', YEL, 62);
  } });
  cue(T_HIT, 'slam', { gain: 0.5 }); cue(T_75, 'thud', { gain: 0.4 });

  add({ id: 'S04', at: cut(4), note: 'question YES/NO + loop', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_COULD - 0.05) pill('WOULD YOU JUMP?', 540, 300, popIn(t - T_COULD + 0.05), '#FFFFFF', DARK, 54);
    if (t > T_YES - 0.05) { pill('✅ YES', 400, 440, popIn(t - T_YES + 0.05), '#111', GRN, 62); pill('❌ NO', 690, 440, popIn(t - T_YES + 0.05), '#FFFFFF', RED, 62); }
    if (t > T_BECAUSE - 0.05) { pill('FOLLOW FOR DAILY GLITCHES', 540, 1180, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(37,99,235,0.92)', 46); pill('🦴 433', 540, 580, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 72); }
  } });
  cue(T_YES, 'pop'); cue(T_BECAUSE, 'pop', { gain: 0.5 });

  return { shots: S, cues: CUES };
}
