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
  const T_SNZ = Wd('sneezed', 0), T_NON = Wd('nonstop', 0), T_976 = Wd('seventy', 0), T_DAYS = Wd('days', 0);
  const T_MIL = Wd('million', 1), T_YEAR = Wd('year', 1);
  const T_EVERY = Wd('every', 2), T_THIRTY = Wd('thirty', 2);
  const T_STOPD = Wd('stopped', 3), T_SEPT = Wd('September', 3);
  const T_COULD = Wd('Could', 4), T_YES = Wd('Yes', 4), T_BECAUSE = Wd('Because', 4), T_976B = Wd('seventy', 4);
  const T_STOP = T_NON;
  const PLAN = [{ t: -5, form: 'human' }, { t: L(1) - 0.08, form: 'xray', charge: 0.02 }, { t: L(3) - 0.08, form: 'human', charge: 0.02 }];
  Shifter.cues(PLAN.slice(1), cue);

  // ── props ─────────────────────────────────────────────────────────────────
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const boxG = new THREE.Group();
  const bx = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.13), mat('#5EA8E8')); bx.position.y = -0.06; bx.castShadow = true;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.004, 0.05), new THREE.MeshBasicMaterial({ color: '#06121f' })); slot.position.set(0, 0.0, 0);
  boxG.add(bx, slot);
  const tissM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, side: THREE.DoubleSide, emissive: '#444444', emissiveIntensity: 0.3 }), tiss = [];
  for (let i = 0; i < 7; i++) { const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.1), tissM); tiss.push(tm); boxG.add(tm); }
  const clockG = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 48), mat('#F4F4F4')); face.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.008, 12, 48), mat('#2B2F3A'));
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.11, 0.006), mat('#E0343A', { emissive: '#5a0a10', emissiveIntensity: 0.6 })); hand.geometry.translate(0, 0.055, 0); hand.position.z = 0.014;
  clockG.add(face, rim, hand);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, tk = new THREE.Mesh(new THREE.BoxGeometry(0.006, i % 3 ? 0.012 : 0.022, 0.004), mat('#222')); tk.position.set(Math.sin(a) * 0.112, Math.cos(a) * 0.112, 0.012); tk.rotation.z = -a; clockG.add(tk); }
  const props = { box: boxG, clock: clockG };
  Object.values(props).forEach((g) => { g.visible = false; ST.scene.add(g); });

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

  // 1 · hook: tissue box exploding with tissues, day counter racing to 976 (frame 1 already moving)
  add({ id: 'S00', at: 0, note: 'moving close-up (orbit + push) on a tissue box firing tissues; a day counter races 1 -> 976; big red "976 DAYS"', draw(lt, d, t, blit) {
    const day = Math.round(lerp(1, 976, eo(seg(t, 0.1, T_976 + 0.5))));
    show(t, { ...CLOSE(CB.clone().add(V3(0, 0.02, 0)), eio(lt / d), 1.5, 1.15, 0.3), noHost: true, noBlip: true, prop: 'box', pp: CB.clone(), mood: 0.1, shake: 0.5 * Math.pow(Math.max(0, Math.sin(t * 9)), 4), pre: () => {
      boxG.rotation.y = 0.5 - 0.6 * (lt / d);
      tiss.forEach((tm, i) => { const u = ((t * 1.8 + i / tiss.length) % 1); tm.position.set((hash(i) - 0.5) * 0.2 * u + 0.02 * Math.sin(t * 5 + i), u * 0.42, (hash(i + 5) - 0.5) * 0.08); tm.rotation.set(u * 6 + i, u * 4, u * 5); tm.scale.setScalar(0.6 + 0.8 * (1 - u)); });
    } }); blit();
    pill(`📅 DAY ${day}`, 540, 300, 1 + 0.02 * Math.sin(t * 18), '#FFFFFF', 'rgba(37,99,235,0.95)', 84);
    if (t > T_SNZ - 0.05) pill('🤧 NONSTOP', 540, 440, popIn(t - T_SNZ + 0.05), '#111', YEL, 60);
    if (t > T_976 - 0.05) pill('976 DAYS', 540, 1180, popIn(t - T_976 + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 100);
  } });
  cue(0.12, 'whoosh', { gain: 0.5 }); for (let k = 0; k < 7; k++) cue(0.3 + k * 0.5, 'pop', { gain: 0.35 }); cue(T_976, 'thud', { gain: 0.6 });

  // 2 · a million sneezes
  add({ id: 'S01', at: cut(1), note: 'two-shot, Blip in x-ray, camera jolts with each sneeze; a counter races to 1,000,000', draw(lt, d, t, blit) {
    const n = Math.round(1000000 * eo(seg(t, T_MIL - 0.1, T_YEAR + 0.4)));
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2, shake: 0.9 * Math.pow(Math.max(0, Math.sin(t * 8)), 6) }); blit();
    pill(`🤧 ${n.toLocaleString('en-US')}`, 540, 300, 1, '#FFFFFF', RED, 80);
    if (t > T_YEAR - 0.6) pill('IN THE FIRST YEAR', 540, 440, popIn(t - T_YEAR + 0.6), '#111', YEL, 54);
  } });
  for (let k = 0; k < 5; k++) cue(L(1) + 0.3 + k * 0.8, 'pop', { gain: 0.4 }); cue(T_MIL, 'sparkle', { gain: 0.5 });

  // 3 · one every thirty seconds
  add({ id: 'S02', at: cut(2), note: 'close-up on a clock: the red hand sweeps, ACHOO flashes on each lap; "1 SNEEZE / 30 SEC"', draw(lt, d, t, blit) {
    const rev = (t - L(2)) * 1.1;
    show(t, { ...CLOSE(CB, eio(lt / d), 1.1, 0.9), noHost: true, noBlip: true, prop: 'clock', pp: CB.clone(), mood: 0.1, shake: 0.6 * Math.pow(Math.max(0, 1 - ((rev % 1) * 6)), 2), pre: () => { hand.rotation.z = -rev * Math.PI * 2; } }); blit();
    if (t > T_EVERY - 0.2) pill('1 SNEEZE / 30 SEC', 540, 300, popIn(t - T_EVERY + 0.2), '#111', YEL, 62);
    if ((rev % 1) < 0.18 && rev > 0.9) pill('🤧 ACHOO!', 540, 440, 1 + 0.1 * (0.18 - (rev % 1)), '#FFFFFF', RED, 72);
  } });
  cue(T_EVERY, 'tock', { gain: 0.6 }); cue(T_THIRTY, 'pop');

  // 4 · it finally stopped
  add({ id: 'S03', at: cut(3), note: 'two-shot, Blip back to human, host relieved; "🛑 IT STOPPED" and "SEPT 1983 ✅"', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_STOPD - 0.1) pill('🛑 IT STOPPED', 540, 300, popIn(t - T_STOPD + 0.1), '#FFFFFF', RED, 62);
    if (t > T_SEPT - 0.1) pill('SEPT 1983 ✅', 540, 440, popIn(t - T_SEPT + 0.1), '#111', GRN, 64);
  } });
  cue(T_STOPD, 'slam', { gain: 0.5 }); cue(T_SEPT, 'sparkle', { gain: 0.6 });

  // 5 · could you survive it? loops into the hook
  add({ id: 'S04', at: cut(4), note: 'two-shot: host asks; ✅ YES / ❌ NO; follow line; "976 DAYS" loops to the hook', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2 }); blit();
    if (t > T_COULD - 0.05) pill('COULD YOU SURVIVE IT?', 540, 300, popIn(t - T_COULD + 0.05), '#FFFFFF', DARK, 54);
    if (t > T_YES - 0.05) { pill('✅ YES', 400, 440, popIn(t - T_YES + 0.05), '#111', GRN, 62); pill('❌ NO', 690, 440, popIn(t - T_YES + 0.05), '#FFFFFF', RED, 62); }
    if (t > T_BECAUSE - 0.05) pill('FOLLOW FOR DAILY GLITCHES', 540, 1180, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(37,99,235,0.92)', 46);
    if (t > T_976B - 0.05) pill('🤧 976 DAYS', 540, 580, popIn(t - T_976B + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 72);
  } });
  cue(T_YES, 'pop'); cue(T_BECAUSE, 'pop', { gain: 0.5 }); cue(T_976B + 0.2, 'tock', { gain: 0.6 });

  return { shots: S, cues: CUES };
}
