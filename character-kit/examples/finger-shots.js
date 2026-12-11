// HOW SURGEONS SEW A SEVERED FINGER BACK ON (Body Glitch, host v2 + shape-shifting Blip)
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
  const XF = blip.forms.xray, XH = XF.human;

  // ── times ─────────────────────────────────────────────────────────────────
  const T_SEV = Wd('severed', 0), T_SIX = Wd('six', 0), T_HRS = Wd('hours', 0);
  const T_SHORT = Wd('shorten', 1), T_BONE = Wd('bone', 1), T_FIX = Wd('fix', 1);
  const T_MICRO = Wd('microscope', 2), T_STITCH = Wd('stitch', 2), T_ART = Wd('artery', 2), T_VEIN = Wd('vein', 2), T_TOG = Wd('together', 2);
  const T_BLOOD = Wd('Blood', 3), T_85 = Wd('eighty', 3), T_SURV = Wd('survive', 3);
  const T_COLD = Wd('cold', 4), T_24 = Wd('twenty', 4);
  const T_COULD = Wd('Could', 5), T_YES = Wd('Yes', 5), T_BECAUSE = Wd('Because', 5), T_SEV2 = Wd('severed', 5);
  const PLAN = [{ t: -5, form: 'human' }, { t: L(3) - 0.08, form: 'xray', charge: 0.02 }, { t: L(4) - 0.08, form: 'human', charge: 0.02 }];
  Shifter.cues(PLAN.slice(1), cue);

  // ── props ─────────────────────────────────────────────────────────────────
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
  const along = (m) => { m.rotation.z = Math.PI / 2; return m; };               // capsule/cylinder lying along x
  // the finger: skin capsule + nail
  const fingerG = new THREE.Group(), skinM = mat('#E9B49C', { roughness: 0.55 });
  { const body = along(new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.17, 8, 20), skinM)); const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat('#F7DCD0', { roughness: 0.25 })); nail.scale.set(0.026, 0.006, 0.02); nail.position.set(0.105, 0.03, 0); nail.rotation.z = -0.15; fingerG.add(body, nail); body.castShadow = true; }
  // the bone: two white fragments, a fixation plate and screws
  const boneG = new THREE.Group(), boneM = mat('#F2EBDD', { roughness: 0.4, emissive: '#2a2418', emissiveIntensity: 0.4 });
  const boneA = along(new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.12, 8, 16), boneM)), boneB = along(new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.12, 8, 16), boneM));
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.034), mat('#D8B04A', { metalness: 0.8, roughness: 0.25 })); plate.position.set(0, 0.026, 0);
  const screws = [-0.07, -0.035, 0.035, 0.07].map((x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 10), mat('#BFBFBF', { metalness: 0.9, roughness: 0.2 })); s.position.set(x, 0.035, 0); return s; });
  boneG.add(boneA, boneB, plate, ...screws); boneG.children.forEach((c) => (c.castShadow = true));
  // vessels: artery (red, top) and vein (blue, bottom), each in two halves, stitches and blood dots
  const vesG = new THREE.Group(), artM = mat('#E0343A', { roughness: 0.3, emissive: '#5a0a10', emissiveIntensity: 0.5 }), veinM = mat('#3B6FD8', { roughness: 0.3, emissive: '#0a1a50', emissiveIntensity: 0.4 });
  const mkTube = (m, r) => along(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 20), m));
  const artA = mkTube(artM, 0.014), artB = mkTube(artM, 0.014), veinA = mkTube(veinM, 0.018), veinB = mkTube(veinM, 0.018);
  const threadM = new THREE.MeshBasicMaterial({ color: '#111111' });
  const stitches = []; for (let i = 0; i < 8; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.034, 0.004), threadM); const top = i < 4; st.position.set(0, top ? 0.04 : -0.04, (i % 4 - 1.5) * 0.007); st.visible = false; stitches.push(st); }
  const dotM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF5A3A').multiplyScalar(1.7) }), dots = [];
  for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), dotM); d.visible = false; dots.push(d); }
  vesG.add(artA, artB, veinA, veinB, ...stitches, ...dots); vesG.position.y = 0;
  artA.position.y = veinA.position.y = 0; artA.position.y = 0.04; artB.position.y = 0.04; veinA.position.y = -0.04; veinB.position.y = -0.04;
  // ice cubes
  const iceG = new THREE.Group(), iceM = new THREE.MeshPhysicalMaterial({ color: '#BFE9FF', transparent: true, opacity: 0.55, roughness: 0.1, transmission: 0.2 });
  [[-0.11, -0.04, 0.03, 0.07], [0.11, -0.045, -0.01, 0.065], [-0.02, -0.06, 0.07, 0.06], [0.04, -0.065, -0.07, 0.07], [-0.1, 0.02, -0.05, 0.05]].forEach(([x, y, z, s], i) => { const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), iceM); c.position.set(x, y, z); c.rotation.set(hash(i) * 0.6, hash(i + 3) * 1.2, hash(i + 7) * 0.5); iceG.add(c); });
  const props = { finger: fingerG, bone: boneG, ves: vesG, ice: iceG };
  Object.values(props).forEach((g) => { g.visible = false; ST.scene.add(g); });
  const PALE = new THREE.Color('#BDB3B3'), PINK = new THREE.Color('#F1A58E');

  // ── the host ──────────────────────────────────────────────────────────────
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const SHRUG = { ...REST, shL: [24, 0, 38], shR: [24, 0, 38], elL: 75, elR: 75, smile: 0.8, brow: [0.8, 0], head: [-4, 18, 6] };
  const act = track([
    { t: 0, pose: POINT }, { t: T_SIX - 0.05, d: 0.3, pose: SHOCK },
    { t: L(1) - 0.05, d: 0.35, pose: POINT }, { t: L(3) - 0.05, d: 0.3, pose: SHRUG },
    { t: L(4) - 0.05, d: 0.35, pose: POINT }, { t: T_COULD - 0.05, d: 0.35, pose: { ...POINT, head: [0, 10, 0], smile: 0.9 } },
  ]);

  /** one frame. o.prop = 'finger' | 'bone' | 'ves' | 'ice' (+ o.pp = prop position, o.pre = per-frame prop animation) */
  function show(t, o) {
    blip.group.position.set(BX, 0, BZ); blip.group.rotation.set(0, o.turn ?? -0.15, 0);
    const s = blip.update(t, PLAN, {}), f = blip.current, h = f.human, w = Math.sin(t * 2.2);
    blip.group.visible = !o.noBlip;
    if (o.flashK != null) { blip.flash.visible = false; blip.ring.material.opacity *= 0.5; f.mats.forEach((m) => { if (!m.uniforms && m.emissive) m.emissiveIntensity *= 0.25 + 0.75 * o.flashK; if (m.uniforms?.uS) m.uniforms.uS.value = 1.15 + (m.uniforms.uS.value - 1.15) * o.flashK; }); blip.light.intensity *= o.flashK; }
    if (s.form === 'human') { h.pose({ spine: [0, w * 2, 0], head: [-4, w * 2, 0], shL: [6, 0, 12], shR: [6, 0, 12], elL: 24, elR: 24 }); f.face.set({ lid: 0, smile: 0.7, look: [0, 0.2] }); }
    if (s.form === 'xray') {
      f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.kidneys.forEach((k) => (k.visible = false)); f.diaG.visible = false;
      h.pose({ spine: [0, w * 2, 0], head: [-3, w * 3, 0], shL: [4, 0, 20], shR: [4, 0, 20], elL: 16, elR: 16 });
      const beat = Math.pow(Math.max(0, Math.sin(t * 1.9 * 2 * Math.PI)), 6);                // strong pumping heart
      f.heart.scale.setScalar(1 + beat * 0.3); f.heart.material.emissiveIntensity = 0.6 + beat * 2;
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
  const WIDE = (k) => ({ pos: lerpV(V3(0.03, 1.02, 4.45), V3(0.06, 1.0, 4.1), k), at: V3(0.04, 0.9, 0), focus: V3(0.04, 0.9, 0.05), look: { aperture: 0.0016 } });
  const TWO = (k) => ({ pos: lerpV(V3(0.1, 1.0, 3.5), V3(0.14, 0.98, 3.15), k), at: V3(0.08, 0.88, 0), focus: V3(0.12, 0.88, BZ), look: { aperture: 0.0016 } });
  const PP = V3(0.05, 1.18, 0.7);                                                     // where the finger floats in the two-shots
  const CLOSE = (c, k, d0 = 0.75, d1 = 0.62) => ({ pos: lerpV(c.clone().add(V3(0.05, 0.05, d0)), c.clone().add(V3(0.02, 0.03, d1)), k), at: c, focus: c, look: { aperture: 0.0009 } });
  const CB = V3(0, 1.0, 0.3);                                                          // centre of the close-up prop stage
  const clk = (sec) => { const s = Math.max(0, Math.floor(sec)); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const floatFinger = (t) => { fingerG.rotation.set(0.25 * Math.sin(t * 1.3), t * 0.9, 0.3 * Math.sin(t * 1.7)); skinM.color.copy(PALE); };

  // 1 · hook: six hours
  add({ id: 'S00', at: 0, note: 'two-shot: a pale severed-finger prop floats and spins between host and Blip; a countdown pill races from 06:00:00; red "6 HOURS ⏳" pill', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2, prop: 'finger', pp: PP.clone().add(V3(0, 0.05 * Math.sin(t * 2.2), 0)), pre: floatFinger }); blit();
    pill(`⏱ ${clk(21600 * (1 - eo(seg(t, 0.1, T_HRS + 0.5))))}`, 540, 300, 1 + 0.03 * Math.sin(t * 20), '#111', YEL, 90);
    if (t > T_SIX - 0.05) pill('6 HOURS ⏳', 540, 440, popIn(t - T_SIX + 0.05), '#FFFFFF', 'rgba(190,16,24,0.95)', 66);
  } });
  cue(0.1, 'tock', { gain: 0.5 }); cue(T_SEV, 'thud', { gain: 0.5 }); cue(T_SIX, 'pop');

  // 2 · shorten the bone and fix it
  add({ id: 'S01', at: cut(1), note: 'close-up on two bone fragments: the ends get trimmed, they slide together, then a gold plate and four screws pop on', draw(lt, d, t, blit) {
    const ks = eio(seg(t, T_SHORT - 0.05, T_BONE + 0.35)), kj = eio(seg(t, T_BONE + 0.3, T_FIX - 0.05));
    show(t, { ...CLOSE(CB, eio(lt / d), 1.45, 1.25), noHost: true, noBlip: true, prop: 'bone', pp: CB.clone(), mood: 0.1, pre: () => {
      const gap = lerp(0.07, 0.0, kj), len = lerp(1, 0.8, ks); boneA.scale.set(1, len, 1); boneB.scale.set(1, len, 1);   // scale along the capsule's long (rotated) axis
      const half = 0.06 * len + 0.02 * len + gap / 2; boneA.position.set(-half, 0, 0); boneB.position.set(half, 0, 0);
      const pk = popIn(t - T_FIX + 0.05); plate.visible = screws.forEach((sc, i) => (sc.visible = pk > 0.2 + i * 0.1)) || pk > 0; plate.scale.set(Math.max(0.001, pk), 1, 1);
    } }); blit();
    if (t > T_BONE - 0.4) pill('✂ SHORTEN THE BONE', 540, 300, popIn(t - T_BONE + 0.4), '#111', YEL, 58);
    if (t > T_FIX - 0.05) pill('🔩 FIX IT IN PLACE', 540, 1180, popIn(t - T_FIX + 0.05), '#FFFFFF', DARK, 62);
  } });
  cue(T_SHORT, 'thud', { gain: 0.6 }); cue(T_FIX, 'pop');

  // 3 · under a microscope: stitch artery + vein
  add({ id: 'S02', at: cut(2), note: 'microscope lens: red artery and blue vein halves are pulled together and stitched; blood dots start to flow through', draw(lt, d, t, blit) {
    const kj = eio(seg(t, T_STITCH - 0.1, T_TOG)), nst = Math.floor(8 * clamp(seg(t, T_STITCH + 0.1, T_TOG + 0.2) + 0.001));
    show(t, { ...CLOSE(CB.clone().add(V3(0, -0.055, 0)), eio(lt / d), 1.4, 1.2), noHost: true, noBlip: true, prop: 'ves', pp: CB.clone(), mood: 0.1, pre: () => {
      const gap = lerp(0.06, 0.0, kj); artA.position.x = veinA.position.x = -(0.08 + gap / 2); artB.position.x = veinB.position.x = 0.08 + gap / 2;
      stitches.forEach((s, i) => (s.visible = i < nst));
      const on = t > T_TOG; dots.forEach((dd, i) => { dd.visible = on; if (!on) return; const u = ((t - T_TOG) * 0.7 + i / dots.length) % 1; dd.position.set(lerp(-0.16, 0.16, u), (i % 2 ? 0.04 : -0.04), 0); dd.material = i % 2 ? dotM : dotM; });
    } }); blit();
    lens(790, 470);
    if (t > T_MICRO - 0.1) pill('🔬 UNDER A MICROSCOPE', 540, 300, popIn(t - T_MICRO + 0.1), '#111', YEL, 54);
    if (t > T_ART - 0.1) pill('ARTERY', 330, 1050, popIn(t - T_ART + 0.1), '#FFFFFF', 'rgba(200,40,50,0.95)', 50);
    if (t > T_VEIN - 0.1) pill('VEIN', 750, 1050, popIn(t - T_VEIN + 0.1), '#FFFFFF', 'rgba(50,100,215,0.95)', 50);
  } });
  cue(T_MICRO, 'whoosh', { gain: 0.4 }); cue(T_STITCH, 'tock', { gain: 0.6 }); cue(T_STITCH + 0.3, 'tock', { gain: 0.5 }); cue(T_TOG, 'sparkle', { gain: 0.6 });

  // 4 · blood flows again, 85% survive (Blip turns x-ray, heart pumping)
  add({ id: 'S03', at: cut(3), note: 'two-shot, Blip in x-ray with a strongly pumping heart; the finger prop in front turns from pale to pink; "🩸 BLOOD FLOWS AGAIN" and an 85% survive meter', draw(lt, d, t, blit) {
    const kp = eio(seg(t, T_BLOOD, T_BLOOD + 1.3));
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2, prop: 'finger', pp: PP.clone().add(V3(0, -0.12, 0)), pre: (tt) => { fingerG.rotation.set(0.15, tt * 0.7, 0.1); skinM.color.lerpColors(PALE, PINK, kp); skinM.emissive = skinM.emissive || new THREE.Color(); skinM.emissive.set('#FF5A3A'); skinM.emissiveIntensity = 0.25 * kp * (0.6 + 0.4 * Math.sin(tt * 12)); } }); blit();
    if (t > T_BLOOD - 0.05) pill('🩸 BLOOD FLOWS AGAIN', 540, 300, popIn(t - T_BLOOD + 0.05), '#FFFFFF', RED, 58);
    if (t > T_85 - 0.1) meter(540, 440, 520, 0.85 * eio(seg(t, T_85 - 0.1, T_SURV)), GRN, `~85% SURVIVE ✅`);
  } });
  cue(T_BLOOD, 'thud', { gain: 0.5 }); cue(T_BLOOD + 0.5, 'thud', { gain: 0.45 }); cue(T_85, 'pop'); cue(T_SURV, 'sparkle', { gain: 0.6 });

  // 5 · keep it cold
  add({ id: 'S04', at: cut(4), note: 'close-up: the finger sits among ice cubes; "KEEP IT COLD 🧊" then a red "24 HOURS" pill', draw(lt, d, t, blit) {
    show(t, { ...CLOSE(CB, eio(lt / d), 1.35, 1.15), noHost: true, noBlip: true, mood: 0.1, prop: 'finger', pp: CB.clone(), pre: (tt) => { fingerG.rotation.set(0.1, 0.5 + tt * 0.3, 0.05); skinM.color.copy(PALE); skinM.emissiveIntensity = 0; iceG.visible = true; iceG.position.copy(CB); } }); blit();
    if (t > T_COLD - 0.1) pill('KEEP IT COLD 🧊', 540, 300, popIn(t - T_COLD + 0.1), '#111', BLUE, 62);
    if (t > T_24 - 0.1) pill('UP TO 24 HOURS', 540, 440, popIn(t - T_24 + 0.1), '#FFFFFF', 'rgba(190,16,24,0.95)', 60);
  } });
  cue(T_COLD, 'bubbles', { dur: 0.9, gain: 0.5 }); cue(T_24, 'pop');

  // 6 · could you do it? (loops into the hook)
  add({ id: 'S05', at: cut(5), note: 'two-shot: host asks; "✅ YES / ❌ NO" pills, follow line; the finger floats again and the countdown resets to 06:00:00, looping to the opening', draw(lt, d, t, blit) {
    show(t, { ...TWO(eio(lt / d)), flashK: 0.2, prop: 'finger', pp: PP.clone().add(V3(0, 0.05 * Math.sin(t * 2.2), 0)), pre: floatFinger }); blit();
    if (t > T_COULD - 0.05) pill('COULD YOU DO IT?', 540, 300, popIn(t - T_COULD + 0.05), '#FFFFFF', DARK, 58);
    if (t > T_YES - 0.05) { pill('✅ YES', 400, 440, popIn(t - T_YES + 0.05), '#111', GRN, 62); pill('❌ NO', 690, 440, popIn(t - T_YES + 0.05), '#FFFFFF', RED, 62); }
    if (t > T_BECAUSE - 0.05) pill('FOLLOW FOR DAILY GLITCHES', 540, 1180, popIn(t - T_BECAUSE + 0.05), '#FFFFFF', 'rgba(37,99,235,0.92)', 46);
    if (t > T_SEV2 - 0.05) pill('⏱ 06:00:00', 540, 580, popIn(t - T_SEV2 + 0.05), '#111', YEL, 72);
  } });
  cue(T_YES, 'pop'); cue(T_BECAUSE, 'pop', { gain: 0.5 }); cue(T_SEV2 + 0.2, 'tock', { gain: 0.6 });

  return { shots: S, cues: CUES };
}
