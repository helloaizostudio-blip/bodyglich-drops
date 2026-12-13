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

function meter(x, y, w, k, col, txt) {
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
  const T_80 = Wd('Eighty', 0), T_ICE = Wd('ice', 0), T_THIRT = Wd('thirteen', 0), T_DEG = Wd('degrees', 0);
  const T_HEART = Wd('heart', 1), T_STOP = Wd('stopped', 1), T_PUMP = Wd('pumping', 1);
  const T_MACH = Wd('machine', 2), T_WARM = Wd('warmed', 2), T_BACK = Wd('back', 2);
  const T_REST = Wd('restarted', 3), T_SURV = Wd('survived', 3);
  const T_COLD = Wd('cold', 4), T_BRAIN = Wd('brain', 4), T_OXY = Wd('oxygen', 4);
  const T_COULD = Wd('Could', 5), T_YES = Wd('Yes', 5), T_BECAUSE = Wd('Because', 5), T_80B = Wd('eighty', 5);
  const PLAN = [{ t: -5, form: 'human' }, { t: L(1) - 0.08, form: 'xray', charge: 0.02 }, { t: L(4) - 0.08, form: 'human', charge: 0.02 }];
  Shifter.cues(PLAN.slice(1), cue);

  // ── props ─────────────────────────────────────────────────────────────────
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
  // thermometer standing on an ice sheet with a dark hole
  const thermG = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 20), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.18, roughness: 0.05 }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 16), mat('#E0343A', { emissive: '#5a0a10', emissiveIntensity: 0.6 })); bulb.position.y = -0.17;
  const merM = mat('#FF3B3B', { emissive: '#7a0a10', emissiveIntensity: 0.8 });
  const mer = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1, 14), merM);
  thermG.add(glass, bulb, mer);
  for (let i = 0; i <= 8; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(i % 2 ? 0.014 : 0.026, 0.004, 0.004), mat('#FFFFFF')); tk.position.set(0.03, -0.16 + i * 0.04, 0); thermG.add(tk); }
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), new THREE.MeshPhysicalMaterial({ color: '#BFE9FF', transparent: true, opacity: 0.7, roughness: 0.15 })); slab.position.set(0, -0.2, 0);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 32), new THREE.MeshBasicMaterial({ color: '#03101c' })); hole.position.set(0, -0.2, 0.02);
  thermG.add(slab, hole);
  const setTemp = (c) => { const h = Math.max(0.02, 0.33 * clamp(c / 40, 0, 1)); mer.scale.y = h; mer.position.y = -0.17 + h / 2; };
  // heart-lung machine: a blood loop with a pump and an oxygenator, dots flowing around
  const machG = new THREE.Group(), loopM = mat('#3B6FD8', { roughness: 0.3, emissive: '#0a1a50', emissiveIntensity: 0.5 });
  machG.add(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 14, 48), loopM));
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 24), mat('#C9CFD8', { metalness: 0.6, roughness: 0.3 })); pump.rotation.x = Math.PI / 2; pump.position.set(-0.14, 0, 0);
  const oxy = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.05), mat('#5EC8FF', { metalness: 0.3, roughness: 0.3 })); oxy.position.set(0.14, 0, 0);
  const mdM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF5A3A').multiplyScalar(1.7) }), mdots = [];
  for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mdM); mdots.push(d); machG.add(d); }
  machG.add(pump, oxy);
  // brain: two lobes
  const brainG = new THREE.Group(), brainM = mat('#E8A0B4', { roughness: 0.5, emissive: '#7a2a44', emissiveIntensity: 0.5 });
  [-0.045, 0.045].forEach((x) => { const lobe = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), brainM); lobe.scale.set(0.068, 0.085, 0.1); lobe.position.set(x * 1.3, 0, 0); brainG.add(lobe); });
  const props = { therm: thermG, mach: machG, brain: brainG };
  Object.values(props).forEach((g) => { g.visible = false; ST.scene.add(g); });
  const WARM = new THREE.Color('#FF5A7A'), COLDC = new THREE.Color('#5EC8FF');

  // ── the host ──────────────────────────────────────────────────────────────
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const SHRUG = { ...REST, shL: [24, 0, 38], shR: [24, 0, 38], elL: 75, elR: 75, smile: 0.8, brow: [0.8, 0], head: [-4, 18, 6] };
  const act = track([
    { t: 0, pose: POINT }, { t: T_STOP - 0.05, d: 0.3, pose: SHOCK },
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

  // 1 · hook: thermometer drops to 13.7 on the ice (frame 1 already moving)
  add({ id: 'S00', at: 0, note: 'moving close-up (orbit + push) on a thermometer standing on an ice sheet beside a dark hole; mercury plunges 37 -> 13.7; temperature pill counts down; big red 13.7°C', draw(lt, d, t, blit) {
    const temp = lerp(37, 13.7, eio(seg(t, 0.15, T_DEG - 0.2)));
    show(t, { ...CLOSE(CB.clone().add(V3(0, -0.03, 0)), eio(lt / d), 1.55, 1.2, 0.35), noHost: true, noBlip: true, prop: 'therm', pp: CB.clone(), mood: 0.1, shake: 0.4 * (1 - lt / d), pre: () => { setTemp(temp); thermG.rotation.y = 0.35 - 0.5 * (lt / d); } }); blit();
    pill(`🌡 ${fmt(temp)}`, 540, 300, 1 + 0.02 * Math.sin(t * 18), '#FFFFFF', temp < 20 ? 'rgba(30,110,215,0.95)' : 'rgba(190,16,24,0.95)', 84);
    if (t > T_80 - 0.05) pill('❄ 80 MIN UNDER ICE', 540, 440, popIn(t - T_80 + 0.05), '#111', BLUEP, 60);
    if (t > T_THIRT - 0.05) pill('13.7°C', 540, 1180, popIn(t - T_THIRT + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 96);
  } });
  cue(0.12, 'whoosh', { gain: 0.5 }); cue(T_ICE, 'thud', { gain: 0.55 }); cue(T_THIRT, 'pop'); cue(T_DEG, 'thud', { gain: 0.5 });

  // 2 · heart stopped, doctors pump
  add({ id: 'S01', at: cut(1), note: 'two-shot, Blip in x-ray with a motionless dark heart; host shocked; "💔 HEART STOPPED" then "CPR"', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2, still: t < L(2) - 0.5, shake: t > T_PUMP ? 0.3 * Math.abs(Math.sin(t * 9)) : 0 }); blit();
    if (t > T_HEART - 0.05) pill('💔 HEART STOPPED', 540, 300, popIn(t - T_HEART + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 62);
    if (t > T_PUMP - 0.05) pill('🫁 CPR KEPT GOING', 540, 440, popIn(t - T_PUMP + 0.05), '#111', YEL, 56);
  } });
  cue(T_STOP, 'thud', { gain: 0.7 }); cue(T_PUMP, 'thud', { gain: 0.5 }); cue(T_PUMP + 0.4, 'thud', { gain: 0.5 }); cue(T_PUMP + 0.8, 'thud', { gain: 0.5 });

  // 3 · machine warms the blood
  add({ id: 'S02', at: cut(2), note: 'close-up: a blood loop with pump and oxygenator; dots circle and the loop turns from icy blue to warm red; temperature pill climbs 13.7 -> 36.4', draw(lt, d, t, blit) {
    const kw = eio(seg(t, T_WARM - 0.1, T_BACK + 0.2)), temp = lerp(13.7, 36.4, kw);
    show(t, { ...CLOSE(CB, eio(lt / d), 1.75, 1.55), noHost: true, noBlip: true, prop: 'mach', pp: CB.clone(), mood: 0.1, pre: () => {
      loopM.color.lerpColors(COLDC, WARM, kw); loopM.emissive.copy(loopM.color).multiplyScalar(0.25);
      mdots.forEach((dd, i) => { const a = ((t * 0.8 + i / mdots.length) % 1) * Math.PI * 2; dd.position.set(Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0); });
      pump.rotation.y = t * 3;
    } }); blit();
    if (t > T_MACH - 0.1) pill('🫀 HEART-LUNG MACHINE', 540, 300, popIn(t - T_MACH + 0.1), '#111', YEL, 52);
    pill(`🌡 ${fmt(temp)}`, 540, 440, 1, '#FFFFFF', kw < 0.5 ? 'rgba(30,110,215,0.95)' : 'rgba(190,16,24,0.95)', 70);
  } });
  cue(T_MACH, 'whoosh', { gain: 0.4 }); cue(T_WARM, 'sparkle', { gain: 0.5 }); cue(T_BACK, 'pop');

  // 4 · heart restarts, survived
  add({ id: 'S03', at: cut(3), note: 'two-shot, Blip in x-ray, heart pumping strongly again; "❤️ HEART RESTARTS" and "SURVIVED ✅"', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_REST - 0.05) pill('❤️ HEART RESTARTS', 540, 300, popIn(t - T_REST + 0.05), '#FFFFFF', RED, 62);
    if (t > T_SURV - 0.1) pill('SURVIVED ✅', 540, 440, popIn(t - T_SURV + 0.1), '#111', GRN, 66);
  } });
  cue(T_REST, 'thud', { gain: 0.5 }); cue(T_REST + 0.5, 'thud', { gain: 0.45 }); cue(T_SURV, 'sparkle', { gain: 0.6 });

  // 5 · cold = less oxygen needed
  add({ id: 'S04', at: cut(4), note: 'close-up on a brain, icy blue; its glow dims as "COLD = LESS OXYGEN NEEDED" appears', draw(lt, d, t, blit) {
    const kc = eio(seg(t, T_COLD - 0.05, T_BRAIN + 0.6));
    show(t, { ...CLOSE(CB, eio(lt / d), 1.5, 1.3), noHost: true, noBlip: true, prop: 'brain', pp: CB.clone(), mood: 0.1, pre: (tt) => { brainG.rotation.y = 0.4 + tt * 0.5; brainM.color.lerpColors(WARM, COLDC, kc); brainM.emissiveIntensity = 0.55 - 0.4 * kc; } }); blit();
    if (t > T_COLD - 0.1) pill('🧊 COLD SLOWS THE BRAIN', 540, 300, popIn(t - T_COLD + 0.1), '#111', BLUEP, 52);
    if (t > T_OXY - 0.9) pill('NEEDS LESS OXYGEN 🧠', 540, 440, popIn(t - T_OXY + 0.9), '#FFFFFF', DARK, 54);
  } });
  cue(T_COLD, 'bubbles', { dur: 0.9, gain: 0.5 }); cue(T_OXY, 'pop');

  // 6 · could you survive it? loops into the hook
  add({ id: 'S05', at: cut(5), note: 'two-shot: host asks; "✅ YES / ❌ NO"; follow line; "80 MIN ❄" loops to the hook', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_COULD - 0.05) pill('COULD YOU SURVIVE IT?', 540, 300, popIn(t - T_COULD + 0.05), '#FFFFFF', DARK, 54);
    if (t > T_YES - 0.05) { pill('✅ YES', 400, 440, popIn(t - T_YES + 0.05), '#111', GRN, 62); pill('❌ NO', 690, 440, popIn(t - T_YES + 0.05), '#FFFFFF', RED, 62); }
    if (t > T_BECAUSE - 0.05) pill('FOLLOW FOR DAILY GLITCHES', 540, 1180, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(37,99,235,0.92)', 46);
    if (t > T_80B - 0.05) pill('❄ 80 MIN', 540, 580, popIn(t - T_80B + 0.05), '#111', BLUEP, 72);
  } });
  cue(T_YES, 'pop'); cue(T_BECAUSE, 'pop', { gain: 0.5 }); cue(T_80B + 0.2, 'tock', { gain: 0.6 });

  return { shots: S, cues: CUES };
}
