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
  const T_COMA = Wd('coma', 0), T_37 = Wd('thirty', 0), T_YEARS = Wd('years', 0);
  const T_SURG = Wd('surgery', 1), T_SIX = Wd('six', 1);
  const T_NEVER = Wd('never', 2), T_ANES = Wd('anesthesia', 2);
  const T_DIED = Wd('died', 3), T_78 = Wd('seventy', 3);
  const T_COULD = Wd('Would', 4), T_YES = Wd('Yes', 4), T_BECAUSE = Wd('Because', 4), T_LOOP = Wd('thirty', 4);
  const PLAN = [{ t: -5, form: 'human' }, { t: L(1) - 0.08, form: 'xray', charge: 0.02 }, { t: L(3) - 0.08, form: 'human', charge: 0.02 }];
  Shifter.cues(PLAN.slice(1), cue);

  // ── props ─────────────────────────────────────────────────────────────────
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const monG = new THREE.Group();
  const casing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.08), mat('#2B2F3A')); monG.add(casing);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshBasicMaterial({ color: '#04140a' })); scr.position.z = 0.041; monG.add(scr);
  const NP = 80, lp = new Float32Array(NP * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const ecg = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#5CFF8A' })); ecg.position.z = 0.045; monG.add(ecg);
  const dots = []; for (let i = 0; i < 2; i++) { const dd = new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), new THREE.MeshBasicMaterial({ color: '#B8FFCB' })); dd.position.z = 0.047; dots.push(dd); monG.add(dd); }
  const setEcg = (t, flat) => { for (let i = 0; i < NP; i++) { const x = -0.16 + (i / (NP - 1)) * 0.32, ph = ((i / 12) - t * 1.4) % 1, u = (ph + 1) % 1, y = flat ? 0.004 * Math.sin(i + t * 3) : (u < 0.1 ? 0.07 * Math.sin(u / 0.1 * Math.PI) : (u < 0.16 ? -0.03 : 0)); lp[i * 3] = x; lp[i * 3 + 1] = y; lp[i * 3 + 2] = 0; } lg.attributes.position.needsUpdate = true; dots[0].position.x = lp[(NP - 1) * 3]; dots[0].position.y = lp[(NP - 1) * 3 + 1]; };
  const bedG = new THREE.Group();
  const mat1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.3), mat('#CFE3F5')); bedG.add(mat1);
  const pil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.2), mat('#FFFFFF')); pil.position.set(-0.22, 0.07, 0); bedG.add(pil);
  const kid = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.2, 6, 12), mat('#7FB6E8')); kid.rotation.z = Math.PI / 2; kid.position.set(0.02, 0.1, 0); bedG.add(kid);
  const khead = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), mat('#E0A98C')); khead.position.set(-0.2, 0.11, 0); bedG.add(khead);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.28), mat('#4A7FD0')); blanket.position.set(0.12, 0.12, 0); bedG.add(blanket);
  const props = { mon: monG, bed: bedG };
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

  add({ id: 'S00', at: 0, note: 'extreme close-up of a heart monitor line, year counter 1941 -> 1978, "37 YEARS" slam', draw(lt, d, t, blit) {
    const yr = Math.round(lerp(1941, 1978, eo(seg(t, 0.1, 2.2)))), puls = Math.pow(Math.max(0, Math.sin(t * 4)), 8);
    show(t, { ...CLOSE(CB, eio(Math.min(1, lt / 2.5)), 0.7, 0.42, 0.0), noHost: true, noBlip: true, prop: 'mon', pp: CB.clone(), mood: 0.1, shake: 0.3 + 0.5 * puls, pre: () => { setEcg(t, false); monG.rotation.y = 0.25 - 0.25 * (lt / d); } }); blit();
    pill('37 YEARS', 540, 1180, 1.5 - 0.5 * eo(seg(t, 0.05, 0.35)), '#FFFFFF', 'rgba(190,16,24,0.95)', 110);
    pill(`📅 ${yr}`, 540, 300, 1 + 0.02 * Math.sin(t * 18), '#FFFFFF', 'rgba(37,99,235,0.95)', 80);
    if (t > T_COMA - 0.2) pill('😶 COMA', 540, 440, popIn(t - T_COMA + 0.2), '#111', YEL, 60);
  } });
  cue(0.05, 'slam', { gain: 0.7 }); cue(0.12, 'whoosh', { gain: 0.5 }); for (let k = 0; k < 6; k++) cue(0.3 + k * 0.45, 'tock', { gain: 0.4 }); cue(T_37, 'thud', { gain: 0.5 });

  add({ id: 'S01', at: cut(1), note: 'hospital bed close-up, child under the blanket breathing; "AGE 6", "SURGERY 1941"', draw(lt, d, t, blit) {
    const br = Math.sin(t * 2.2);
    show(t, { ...CLOSE(CB, eio(lt / d), 1.4, 1.0, 0.0), noHost: true, noBlip: true, prop: 'bed', pp: CB.clone().add(V3(0, -0.05, 0)), mood: 0.1, shake: 0.2, pre: () => { bedG.rotation.y = -0.5 + 0.3 * (lt / d); blanket.position.y = 0.12 + 0.008 * br; } }); blit();
    if (t > T_SURG - 0.2) pill('🏥 SURGERY 1941', 540, 300, popIn(t - T_SURG + 0.2), '#FFFFFF', RED, 58);
    if (t > T_SIX - 0.1) pill('👧 AGE 6', 540, 440, popIn(t - T_SIX + 0.1), '#111', YEL, 66);
  } });
  cue(T_SURG, 'slam', { gain: 0.5 }); cue(T_SIX, 'pop', { gain: 0.6 });

  add({ id: 'S02', at: cut(2), note: 'monitor line almost flat, slow; "NEVER WOKE UP"', draw(lt, d, t, blit) {
    show(t, { ...CLOSE(CB, eio(lt / d), 0.55, 0.38, 0.0), noHost: true, noBlip: true, prop: 'mon', pp: CB.clone(), mood: 0.1, shake: 0.2, pre: () => { setEcg(t, true); monG.rotation.y = -0.2 + 0.2 * (lt / d); } }); blit();
    if (t > T_NEVER - 0.1) pill('NEVER WOKE UP', 540, 300, popIn(t - T_NEVER + 0.1), '#FFFFFF', RED, 66);
    if (t > T_ANES - 0.1) pill('💤 AFTER ANESTHESIA', 540, 440, popIn(t - T_ANES + 0.1), '#111', YEL, 50);
  } });
  cue(T_NEVER, 'slam', { gain: 0.5 }); cue(T_ANES, 'pop', { gain: 0.5 });

  add({ id: 'S03', at: cut(3), note: 'two-shot, Blip back to human; "DIED 1978"', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_DIED - 0.1) pill('🕯️ DIED 1978', 540, 300, popIn(t - T_DIED + 0.1), '#FFFFFF', RED, 66);
    if (t > T_78 - 0.1) pill('37 YEARS LATER', 540, 440, popIn(t - T_78 + 0.1), '#111', YEL, 58);
  } });
  cue(T_DIED, 'slam', { gain: 0.5 });

  add({ id: 'S04', at: cut(4), note: 'two-shot: host asks; YES/NO; follow line; loop', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_COULD - 0.05) pill('WOULD YOU WAIT?', 540, 300, popIn(t - T_COULD + 0.05), '#FFFFFF', DARK, 54);
    if (t > T_YES - 0.05) { pill('✅ YES', 400, 440, popIn(t - T_YES + 0.05), '#111', GRN, 62); pill('❌ NO', 690, 440, popIn(t - T_YES + 0.05), '#FFFFFF', RED, 62); }
    if (t > T_BECAUSE - 0.05) pill('FOLLOW FOR DAILY GLITCHES', 540, 1180, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(37,99,235,0.92)', 46);
    if (t > T_LOOP - 0.05) pill('😶 37 YEARS', 540, 580, popIn(t - T_LOOP + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 72);
  } });
  cue(T_YES, 'pop'); cue(T_BECAUSE, 'pop', { gain: 0.5 }); cue(T_LOOP + 0.2, 'tock', { gain: 0.6 });

  return { shots: S, cues: CUES };
}
