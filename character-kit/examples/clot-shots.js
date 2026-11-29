// HOW DOCTORS PULL A CLOT OUT OF YOUR BRAIN (Body Glitch, inside-the-body + real procedure format).
// Frame 1: inside a brain artery, a dark clot seals it; ticking "-1.9 MILLION NEURONS / MIN". Studio: Blip goes x-ray, a
// glowing catheter path runs groin -> brain. Inside: catheter arrives, a mesh cage opens through the clot, grabs it, and
// clot + cage are pulled out past camera; blood floods back. Twist: can work up to 24 h for some. Blip: "Could you spot a stroke?"
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { camera } from './core/engine.js';
import { Host } from './core/host.js';
import { Shifter } from './core/shift.js';
import { studio } from './core/studio.js';
import { vessel } from './core/sets.js';
import { noise3 } from './core/sdf.js';
import { popIn, track, drag, alive, mouthFor, breathe as hostBreathe } from './core/motion.js';
import { pill, label } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
function screen(p, cam) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
const YEL = '#FFD43B', RED = '#FF3B3B', GRN = '#4BE38A', DARK = 'rgba(12,14,20,0.85)';
const imp = (x, d = 7) => (x < 0 ? 0 : x < 0.03 ? x / 0.03 : Math.exp(-(x - 0.03) * d));
function bigText(text, y, a, col, size = 200, sc = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(540, y); ctx.scale(sc, sc); ctx.font = `900 ${size}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.12; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 40; ctx.fillText(text, 0, 0); ctx.restore();
}
function vignette(a, col = '255,30,30') { if (a <= 0) return; ctx.save(); const g = ctx.createRadialGradient(540, 960, 300, 540, 960, 1150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${col},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.05);
  const cam = camera(40);
  const LOOK = { aperture: 0.0028, maxblur: 0.011, bloom: 0.34, bloomThreshold: 0.78, vignette: 0.5, warm: 0.04, exposure: 1.02 };

  // ── times ─────────────────────────────────────────────────────────────────
  const T_MIN = Wd('minute', 0), T_MIL = Wd('million', 0), T_PULL0 = Wd('pull', 0);
  const T_CLOT = Wd('clot', 1), T_BRAIN = Wd('brain', 1);
  const T_GROIN = Wd('groin', 2), T_HEAD = Wd('head', 2);
  const T_CAGE = Wd('cage', 3), T_THRU = Wd('through', 3);
  const T_GRAB = Wd('grabs', 4), T_PULL = Wd('pull', 4);
  const T_FLOOD = Wd('floods', 5);
  const T_TWIST = Wd('twist', 6), T_DAY = Wd('day', 6);
  const T_SPOT = Wd('spot', 7), T_BELOW = Wd('below', 7);
  const T_RUSH = T_FLOOD;
  const inVessel = (t) => t < L(2) - 0.05 || (t > L(3) - 0.05 && t < L(6) - 0.05);

  // ── inside the artery ─────────────────────────────────────────────────────
  const V = vessel(E), ZP = -7.5;
  const cg = new THREE.IcosahedronGeometry(1.0, 5); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)), n = 1 + 0.18 * noise3(v.x * 2, v.y * 2, v.z * 2) + 0.06 * noise3(v.x * 6, v.y * 6, v.z * 6); v.multiplyScalar(n); p.setXYZ(i, v.x * 1.45, v.y * 1.45, v.z * 2.2); } cg.computeVertexNormals(); }
  const clotM = new THREE.MeshPhysicalMaterial({ color: '#2A0308', roughness: 0.7, clearcoat: 0.3, emissive: '#120104', emissiveIntensity: 0.1 });
  const clot = new THREE.Mesh(cg, clotM); clot.position.z = ZP; V.scene.add(clot);
  const steel = new THREE.MeshStandardMaterial({ color: '#7E8892', metalness: 0.5, roughness: 0.55 });
  const cath = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 16), steel); cath.rotation.x = Math.PI / 2; V.scene.add(cath);
  const stentM = new THREE.MeshStandardMaterial({ color: '#E8EEF5', metalness: 0.9, roughness: 0.2, wireframe: true, emissive: '#9FDCFF', emissiveIntensity: 1.4 });
  const stent = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.6, 18, 10, true), stentM); stent.rotation.x = Math.PI / 2; V.scene.add(stent);
  const vcam = camera(42);
  // procedure state over time
  const tipZ = (t) => (t < L(3) - 0.05 ? 4 : lerp(1.5, ZP - 1.4, eio(seg(t, L(3), T_CAGE - 0.1))));
  const openK = (t) => eob(seg(t, T_CAGE - 0.05, T_THRU + 0.4));
  const grabK = (t) => eio(seg(t, T_GRAB - 0.1, T_GRAB + 0.4));
  const pullK = (t) => eio(seg(t, T_PULL - 0.05, L(5) + 0.3));
  const flowT = (t) => { const a = Math.min(t, T_FLOOD - 0.3) * 0.18, b = Math.max(0, t - (T_FLOOD - 0.3)) * 1.35; return a + b; };

  function showV(t, o) {
    const ok = openK(t), gk = grabK(t), pk = pullK(t), dz = pk * 16;
    clot.visible = pk < 0.98; clot.position.set(0, 0, ZP + dz); const sq = 1 - 0.25 * gk; clot.scale.set(sq, sq, 1 + 0.1 * gk); clot.rotation.z = t * 0.05;
    clotM.emissiveIntensity = 0.1 + (t < T_FLOOD ? 0.1 * Math.sin(t * 6) ** 2 : 0);
    const tz = tipZ(t) + dz, back = 6; cath.visible = t > L(3) - 0.05 && t < L(5) + 0.4; cath.scale.y = Math.max(0.01, back - tz); cath.position.set(0, 0, (tz + back) / 2);
    stent.visible = t > T_CAGE - 0.05 && pk < 0.98; const sr = lerp(0.06, 1.0, ok) * (1 - 0.2 * gk); stent.scale.set(sr, 1, sr); stent.position.z = ZP + dz;
    stentM.emissiveIntensity = 1.4 + 1.0 * Math.sin(t * 5) ** 2;
    V.update(flowT(t), 0, 0, 0);
    if (o.aim) Object.assign(o, o.aim());
    vcam.position.copy(o.pos); vcam.lookAt(o.at);
    E.render(V.scene, vcam, { ...LOOK, focus: o.pos.distanceTo(o.at), aperture: 0.0016, bloom: (t > 14.9 && t < 16.7) ? 0 : 0.25, bloomThreshold: 0.92, exposure: 0.92 });
  }

  // ── studio (Blip + host) ──────────────────────────────────────────────────
  const ST = studio(E), host = new Host({}), blip = new Shifter({ forms: ['human', 'xray'] });
  ST.scene.add(host.group, blip.group);
  const HX = -0.25, BX = 0.3, BZ = 0.12, XF = blip.forms.xray, XH = XF.human;
  const PLAN = [{ t: L(2) + 0.25, form: 'xray', charge: 0.2 }, { t: L(6) + 0.1, form: 'human', charge: 0.15 }, { t: L(7) + 0.3, form: 'blip', charge: 0.2 }];
  Shifter.cues(PLAN, cue);
  const pathM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9BE7FF').multiplyScalar(3), transparent: true, depthWrite: false, depthTest: false }), dots = [];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), pathM); m.visible = false; m.renderOrder = 10; ST.scene.add(m); dots.push(m); }
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const act = track([{ t: 0, pose: POINT }, { t: T_TWIST - 0.05, d: 0.25, pose: SHOCK }, { t: L(7) - 0.05, d: 0.3, pose: { ...POINT, smile: 1 } }]);
  function showS(t, o) {
    blip.group.position.set(BX, 0, BZ); blip.group.rotation.set(0, -0.15, 0);
    const bq = { y: 0.06 * Math.abs(Math.sin(t * 6)), armR: 150 + 20 * Math.sin(t * 10), armL: 20, smile: 1, mouth: t > T_BELOW ? 0.5 : 0 };
    const s = blip.update(t, PLAN, { blip: bq }); blip.light.intensity *= 0.45; blip.flash.material.opacity *= 0.75;
    const f = blip.current, w = Math.sin(t * 2.2);
    if (s.form === 'xray') { f.diaG.visible = false; f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.gas.forEach((g) => (g.visible = false)); f.kidneys.forEach((k) => (k.visible = false));
      f.human.pose({ spine: [0, w * 2, 0], head: [-3, w * 3, 0], shL: [4, 0, 20], shR: [30, 0, 30], elL: 16, elR: 30 }); }
    if (s.form === 'human') { f.human.pose({ spine: [0, w * 2, 0], head: [-4, w * 3, 0], shL: [6, 0, 14], shR: [150, 0, 30], elL: 24, elR: 30 + 20 * Math.sin(t * 9) }); f.face.set({ smile: 1.1 }); }
    blip.group.updateMatrixWorld(true);
    // catheter path: wrist → elbow → shoulder → heart, drawn as it grows
    const on = s.form === 'xray' && t > T_GROIN - 0.2 && t < L(3);
    if (on) { const path = [XH.leg.R.hip.localToWorld(V3(0.02, -0.05, 0.07)), XH.hips.localToWorld(V3(0.03, 0.02, 0.06)), XH.spine.localToWorld(V3(0.02, 0.3, 0.06)), XH.spine.localToWorld(V3(0.02, 0.52, 0.04)), XH.head.localToWorld(V3(0.03, 0.1, 0.02)), XH.head.localToWorld(V3(0.0, 0.17, 0.0))], grow = eio(seg(t, T_GROIN, T_HEAD + 0.2));
      dots.forEach((m, i) => { const u = i / (dots.length - 1); m.visible = u <= grow; if (!m.visible) return; const x = u * (path.length - 1), j = Math.min(path.length - 2, Math.floor(x)); m.position.copy(lerpV(path[j], path[j + 1], x - j)); }); }
    else dots.forEach((m) => (m.visible = false));
    
    const p0 = drag(act, t), pz = alive(p0, t, { seed: 6, talk: mouthFor(t) }); host.pose(pz); hostBreathe(host, t); host.belly(0); host.group.position.set(HX, 0, 0); host.group.updateMatrixWorld(true);
    ST.setMood(Math.max(s.xray * 0.8, 0.12));
    if (o.aim) Object.assign(o, o.aim());
    const pos = o.pos.clone(), shake = s.kick; pos.x += Math.sin(t * 83) * 0.012 * shake; pos.y += Math.cos(t * 97) * 0.012 * shake;
    cam.position.copy(pos); cam.lookAt(o.at);
    E.render(ST.scene, cam, { ...LOOK, focus: pos.distanceTo(o.at), aperture: 0.0016, bloom: LOOK.bloom + s.xray * 0.15, bloomThreshold: lerp(0.78, 0.5, s.xray) });
    return s;
  }
  const IN = (k, z0, z1, off = [0.45, 0.35]) => ({ pos: V3(off[0], off[1], lerp(z0, z1, k)), at: V3(0, 0, ZP) });
  const TWO = (k) => ({ pos: lerpV(V3(0.1, 1.0, 3.3), V3(0.14, 0.98, 3.0), k), at: V3(0.08, 0.88, 0) });
  const clotScr = () => screen(V3(0.5, 0.45, ZP + 2.0), vcam);

  // 1 · frame 1 inside the blocked brain artery
  add({ id: 'S00', at: 0, note: 'inside a brain artery from frame 1: blood cells crawl toward a dark red clot that seals it; red pulsing vignette; ticking neuron counter', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 5.5, 3.0)); blit();
    vignette(0.32 + 0.25 * Math.sin(t * 7) ** 2);
    pill('🧠 STROKE', 540, 300, popIn(t), '#FFFFFF', 'rgba(190,16,24,0.95)', 66);
    if (t > T_MIN - 0.1) { const n = Math.floor(Math.max(0, t - T_MIN) * 1900000 / 60); bigText('-' + n.toLocaleString('en-US'), 540, popIn(t - T_MIN + 0.1), RED, 120); }
    if (t > T_MIL - 0.15) pill('🧠 NEURONS LOST', 540, 660, popIn(t - T_MIL + 0.15), '#111', YEL, 50);
    if (t > T_PULL0 - 0.2) pill('HOW DOCTORS PULL IT OUT 👇', 540, 1180, popIn(t - T_PULL0 + 0.2), '#111', YEL, 54);
  } });
  cue(0.05, 'heartbeat', { dur: 6.5, gain: 0.7 }); cue(T_MIN, 'alarm', { dur: 1.2, gain: 0.35 }); cue(T_MIL, 'slam', { gain: 0.6 }); cue(T_PULL0, 'pop');

  // 2 · the clot
  add({ id: 'S01', at: cut(1), note: 'closer on the clot: label BLOOD CLOT; cells pile up behind it; "STUCK IN A BRAIN ARTERY"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 3.0, 1.6, [0.6, 0.45])); blit();
    vignette(0.3 + 0.2 * Math.sin(t * 7) ** 2);
    if (t > T_CLOT - 0.1) { const [x, y] = clotScr(); label('BLOOD CLOT', 300, 560, x, y, eob(seg(t, T_CLOT - 0.1, T_CLOT + 0.2))); }
    if (t > T_BRAIN - 0.2) pill('JAMMED IN A BRAIN ARTERY', 540, 1180, popIn(t - T_BRAIN + 0.2), '#FFFFFF', DARK, 54);
  } });

  // 3 · studio: Blip -> x-ray, catheter path groin -> brain
  add({ id: 'S02', at: cut(2), note: 'studio two-shot: Blip flashes into x-ray; a glowing dotted catheter path grows from his groin up the body into his head', draw(lt, d, t, blit) {
    const s = showS(t, TWO(eio(lt / d))); blit();
    if (t > T_GROIN - 0.1) pill('➜ THIN TUBE FROM YOUR GROIN', 540, 300, popIn(t - T_GROIN + 0.1), '#111', YEL, 56);
    if (t > T_HEAD - 0.15) pill('ALL THE WAY UP INTO YOUR HEAD 🧠', 540, 1180, popIn(t - T_HEAD + 0.15), '#FFFFFF', DARK, 48);
  } });
  cue(T_GROIN, 'slide', { dur: 1.8, gain: 0.5 });

  // 4 · cage through the clot
  add({ id: 'S03', at: cut(3), note: 'inside: the steel catheter slides past camera to the clot; a glowing wire-mesh cage opens right through it', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 4.2, 2.6, [0.7, 0.6])); blit();
    vignette(0.25);
    if (t > T_CAGE - 0.1) pill('🕸️ A TINY MESH CAGE', 540, 300, popIn(t - T_CAGE + 0.1), '#111', '#BFE6FF', 62);
    if (t > T_THRU - 0.1) pill('RIGHT THROUGH THE CLOT', 540, 1180, popIn(t - T_THRU + 0.1), '#FFFFFF', DARK, 56);
  } });
  cue(L(3) + 0.1, 'slide', { dur: 1.2, gain: 0.5 }); cue(T_CAGE, 'zip', { gain: 0.5 });

  // 5 · grab and pull
  add({ id: 'S04', at: cut(4), note: 'inside: the cage squeezes the clot, then clot + cage are yanked back toward and past camera', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 2.6, 2.0, [0.7, 0.6])); blit();
    if (t > T_GRAB - 0.1) pill('✊ IT GRABS THE CLOT', 540, 300, popIn(t - T_GRAB + 0.1), '#111', YEL, 62);
    if (t > T_PULL - 0.1) pill('…AND PULLS IT OUT!', 540, 1180, popIn(t - T_PULL + 0.1), '#FFFFFF', DARK, 62);
  } });
  cue(T_GRAB, 'thud', { gain: 0.6 }); cue(T_PULL, 'whoosh', { gain: 0.9 });

  // 6 · blood floods back
  add({ id: 'S05', at: cut(5), note: 'inside: the artery is clear, blood cells rush past fast; green vignette', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 1.0, -3.0, [0.45, 0.35])); blit();
    vignette(0.28 * eio(seg(t, T_FLOOD - 0.3, T_FLOOD + 0.3)), '40,220,120');
    if (t > T_FLOOD - 0.15) pill('✅ BLOOD FLOODS BACK IN', 540, 1180, popIn(t - T_FLOOD + 0.15), '#111', GRN, 60);
  } });
  cue(T_FLOOD, 'whoosh', { gain: 0.8 }); cue(T_FLOOD, 'heartbeat', { dur: 2.0, gain: 0.5 });

  // 7 · twist
  add({ id: 'S06', at: cut(6), note: 'studio two-shot: x-ray Blip flashes into human-Blip waving, host shocked; "🤯 THE TWIST" "⏰ UP TO 24 HOURS"', draw(lt, d, t, blit) {
    const s = showS(t, TWO(eio(lt / d))); blit();
    pill('🤯 THE TWIST', 540, 300, popIn(t - T_TWIST + 0.1) * (1 + 0.05 * Math.sin(t * 12)), '#FFFFFF', 'rgba(190,16,24,0.95)', 72);
    if (t > T_DAY - 0.3) pill('⏰ CAN WORK UP TO 24 HOURS LATER', 540, 1100, popIn(t - T_DAY + 0.3), '#111', YEL, 46);
    if (t > T_DAY + 0.2) pill('(FOR SOME PATIENTS)', 540, 1220, popIn(t - T_DAY - 0.2), '#FFFFFF', DARK, 44);
  } });
  cue(T_TWIST, 'slam', { gain: 0.5 }); cue(T_DAY, 'pop');

  // 8 · back to Blip: could you spot a stroke? + follow
  add({ id: 'S07', at: cut(7), note: 'two-shot lowering: human-Blip pops back into little Blip waving; "COULD YOU SPOT A STROKE? 👇" + follow pill', draw(lt, d, t, blit) {
    const k7 = eio(seg(t, PLAN[2].t - 0.1, PLAN[2].t + 0.5)), s = showS(t, { pos: lerpV(V3(0.12, 1.0, 3.2), V3(0.14, 0.72, 2.6), k7), at: lerpV(V3(0.1, 0.88, 0), V3(0.14, 0.5, 0), k7) }); blit();
    pill('COULD YOU SPOT A STROKE? 👇', 540, 300, popIn(t - L(7)), '#FFFFFF', 'rgba(190,16,24,0.95)', 52);
    if (t > T_SPOT) { pill('✅ YES', 340, 1100, popIn(t - T_SPOT), '#111', GRN, 64); pill('❌ NO', 740, 1100, popIn(t - T_SPOT - 0.12), '#FFFFFF', RED, 64); }
    if (t > T.dur - 1.6) pill('FOLLOW FOR DAILY GLITCHES 💙', 540, 1240, popIn(t - T.dur + 1.6), '#FFFFFF', 'rgba(23,169,201,0.95)', 44);
  } });
  cue(L(7), 'pop'); cue(T_BELOW, 'pop');

  return { shots: S, cues: CUES };
}
