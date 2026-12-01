// 23,530 STONES INSIDE ONE WOMAN (Body Glitch). Frame 1: inside a green-gold gallbladder packed with pebbles, a counter
// races to 23,530. Then: label GALLBLADDER under the liver; bile hardens into pebbles; keyhole tools reach in and pull the
// whole cluster out; twist (x-ray Blip, glowing gallbladder -> human): you don't need it. Blip: "Did you know?"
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
  const T_TWENTY = Wd('twenty', 0), T_WOMAN = Wd('woman', 0);
  const T_GB = Wd('gallbladder', 1), T_LIVER = Wd('liver', 1);
  const T_BILE = Wd('bile', 2), T_PEB = Wd('pebbles', 2);
  const T_CUTS = Wd('cuts', 3), T_WHOLE = Wd('whole', 3);
  const T_TWIST = Wd('twist', 4), T_NEED = Wd('need', 4), T_NORM = Wd('normally', 4), T_SHOCK = T_NEED;
  const T_KNOW = Wd('know', 5), T_BELOW = Wd('below', 5);

  // ── inside the ureter ─────────────────────────────────────────────────────
  const V = vessel(E), ZP = -7.5;
  V.scene.background = new THREE.Color('#0E1406'); V.scene.fog.color.set('#1A2208');
  V.scene.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.material && o.material.side === THREE.BackSide) { o.material.color.set('#8E9A3A'); o.material.emissive.set('#2E3A08'); o.material.emissiveIntensity = 0.45; }
    if (o.isInstancedMesh && o.geometry.type === 'LatheGeometry') o.visible = false;                     // no blood cells in here
    if (o.isInstancedMesh && o.geometry.type === 'SphereGeometry') { o.material.color.set('#C8E070'); o.material.emissive.set('#5A7A10'); o.material.opacity = 0.3; }   // urine specks
  });
  // the stone: spiky crystal lump
  const sg = new THREE.IcosahedronGeometry(1.05, 5); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)), n = 1 + 0.22 * noise3(v.x * 2.4, v.y * 2.4, v.z * 2.4) + 0.12 * Math.max(0, noise3(v.x * 7, v.y * 7, v.z * 7)); v.multiplyScalar(n); p.setXYZ(i, v.x, v.y * 0.92, v.z); } sg.computeVertexNormals(); }
  const stoneM = new THREE.MeshPhysicalMaterial({ color: '#C9A266', roughness: 0.85, clearcoat: 0.3, emissive: '#3A2408', emissiveIntensity: 0.2, flatShading: true });
  const stone = new THREE.Mesh(sg, stoneM); stone.position.set(0, -0.05, ZP); V.scene.add(stone);
  // glowing cracks: a slightly larger wire shell that brightens as it cracks
  const crackM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFE6A0').multiplyScalar(2), wireframe: true, transparent: true, opacity: 0, depthWrite: false });
  const cracks = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), crackM); stone.add(cracks);
  // shock waves: blue rings converging on the stone
  const waveM = [], waves = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#6FD3FF').multiplyScalar(1.8), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }); const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64), m); V.scene.add(r); waves.push(r); waveM.push(m); }
  // sand: fragments
  const pebM = new THREE.MeshPhysicalMaterial({ color: '#B89A48', roughness: 0.6, clearcoat: 0.5, emissive: '#3A2E08', emissiveIntensity: 0.25, flatShading: true });
  const NF = 700, frag = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 1), pebM, NF), fseeds = [];
  for (let i = 0; i < NF; i++) { const d = V3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); fseeds.push([d, Math.cbrt(Math.random()), 0.6 + Math.random() * 0.9, Math.random() * 6]); }
  { const tint = new THREE.Color(); for (let i = 0; i < NF; i++) { tint.setHSL(0.1 + Math.random() * 0.1, 0.5, 0.35 + Math.random() * 0.25); frag.setColorAt(i, tint); } }
  frag.visible = false; V.scene.add(frag);
  const vcam = camera(42), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), SC = V3(1, 1, 1);
  // keyhole tools: three steel rods reach in on line 3, then the whole pebble cluster is pulled out
  const rods = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8, 12), new THREE.MeshStandardMaterial({ color: '#C9D1DB', metalness: 0.5, roughness: 0.4, emissive: '#3A4450', emissiveIntensity: 0.6 })); V.scene.add(r); rods.push(r); }
  const rodK = (t) => eio(seg(t, L(3), T_WHOLE + 0.4)), pullK = (t) => eio(seg(t, T_CUTS - 0.1, L(4) - 0.05));
  function showV(t, o) {
    stone.visible = false; waves.forEach((w) => (w.visible = false));
    const rk = rodK(t), pk = pullK(t), dz = pk * 14;
    rods.forEach((r, i) => { const a = i * 2.1 + 0.4, tip = V3(Math.cos(a) * 0.9, Math.sin(a) * 0.9, ZP + 1.4); const from = V3(Math.cos(a) * 1.5, Math.sin(a) * 1.5, ZP + 7); const p = lerpV(from, tip, rk); p.z += dz; r.visible = t > L(3) - 0.05 && t < L(4); r.position.copy(p).add(from.clone().sub(tip).normalize().multiplyScalar(4)); r.lookAt(p); r.rotateX(Math.PI / 2); });
    frag.visible = pk < 0.98;
    fseeds.forEach(([d, rr, sz, sr], i) => { const p = V3(d.x * rr * 1.25, d.y * rr * 1.25, d.z * rr * 1.6 + ZP + dz); p.y += Math.sin(t * 1.5 + sr) * 0.02; EU.set(sr + t * 0.3, sr * 2, 0); Q.setFromEuler(EU); SC.setScalar(sz * (t > T_BILE - 0.1 && t < L(3) ? 1 + 0.08 * Math.sin(t * 9 + sr) : 1)); M4.compose(p, Q, SC); frag.setMatrixAt(i, M4); });
    frag.instanceMatrix.needsUpdate = true;
    pebM.emissiveIntensity = 0.25 + (t > T_BILE - 0.1 && t < L(3) ? 0.3 * Math.sin(t * 7) ** 2 : 0);
    V.update(t * 0.3, 0, 0.5, 0);
    if (o.aim) Object.assign(o, o.aim());
    vcam.position.copy(o.pos); vcam.lookAt(o.at);
    E.render(V.scene, vcam, { ...LOOK, focus: o.pos.distanceTo(o.at), aperture: 0.0016, bloom: 0.28, bloomThreshold: 0.88, exposure: 0.95 });
    return 0;
  }

  // ── studio (Blip + host) ──────────────────────────────────────────────────
  const ST = studio(E), host = new Host({}), blip = new Shifter({ forms: ['human', 'xray'] });
  ST.scene.add(host.group, blip.group);
  const HX = -0.25, BX = 0.3, BZ = 0.12, XF = blip.forms.xray, XH = XF.human;
  const PLAN = [{ t: L(4) + 0.2, form: 'xray', charge: 0.2 }, { t: T_NORM - 0.1, form: 'human', charge: 0.15 }, { t: L(5) + 0.3, form: 'blip', charge: 0.2 }];
  Shifter.cues(PLAN, cue);
  const pathM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7FD6FF').multiplyScalar(1.6), transparent: true, depthWrite: false }), dots = [];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), pathM); m.visible = false; ST.scene.add(m); dots.push(m); }
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const act = track([{ t: 0, pose: POINT }, { t: T_TWIST - 0.05, d: 0.25, pose: SHOCK }, { t: L(5) - 0.05, d: 0.3, pose: { ...POINT, smile: 1 } }]);
  function showS(t, o) {
    blip.group.position.set(BX, 0, BZ); blip.group.rotation.set(0, -0.15, 0);
    const bq = { y: 0.06 * Math.abs(Math.sin(t * 6)), armR: 150 + 20 * Math.sin(t * 10), armL: 20, smile: 1, mouth: t > T_BELOW ? 0.5 : 0 };
    const s = blip.update(t, PLAN, { blip: bq }); blip.light.intensity *= 0.45; blip.flash.material.opacity *= 0.75;
    const f = blip.current, w = Math.sin(t * 2.2);
    if (s.form === 'xray') { f.diaG.visible = false; f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.gas.forEach((g) => (g.visible = false)); f.kidneys.forEach((k, i) => { k.visible = true; if (k.material && 'emissiveIntensity' in k.material) k.material.emissiveIntensity = 0.5 + (i === 0 && t > T_SHOCK ? 1.4 * Math.sin(t * 9) ** 2 : 0); });
      f.human.pose({ spine: [0, w * 2, 0], head: [-3, w * 3, 0], shL: [4, 0, 20], shR: [30, 0, 30], elL: 16, elR: 30 }); }
    if (s.form === 'human') { f.human.pose({ spine: [0, w * 2, 0], head: [-4, w * 3, 0], shL: [6, 0, 14], shR: [150, 0, 30], elL: 24, elR: 30 + 20 * Math.sin(t * 9) }); f.face.set({ smile: 1.1 }); }
    blip.group.updateMatrixWorld(true);
    // shock waves: rings of glowing dots converge on the right kidney from outside the body
    const on = s.form === 'xray' && t > T_SHOCK - 0.2 && t < L(5);
    if (on) { const kc = XH.spine.localToWorld(V3(-0.07, 0.27, 0.09)); dots.forEach((m, i) => { const ring = i % 2, ph = ((t - T_SHOCK) * 1.6 + ring * 0.5) % 1, r = lerp(0.42, 0.02, ph), a = (i / dots.length) * Math.PI * 4; m.visible = true; m.position.set(kc.x + Math.cos(a) * r, kc.y + Math.sin(a) * r, kc.z + 0.05); m.scale.setScalar(1 + ph * 1.5); }); }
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
  const stoneScr = () => screen(V3(0.7, 0.6, ZP + 0.6), vcam);

  // 1 · frame 1: the packed gallbladder + counter
  add({ id: 'S00', at: 0, note: 'inside a green-gold gallbladder packed with hundreds of pebbles; a red counter races up to 23,530', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 3.2, 1.6)); blit();
    vignette(0.3 + 0.2 * Math.sin(t * 7) ** 2);
    pill('🪨 FROM ONE WOMAN', 540, 300, popIn(t), '#FFFFFF', 'rgba(190,16,24,0.95)', 64);
    const n = Math.round(23530 * eio(seg(t, 0.1, T_WOMAN))); bigText(n.toLocaleString('en-US'), 520, popIn(t - 0.05), RED, 150, 1 + (t > T_WOMAN ? 0.06 * imp(t - T_WOMAN, 4) : 0));
    if (t > T_WOMAN - 0.1) pill('STONES 😱', 540, 680, popIn(t - T_WOMAN + 0.1), '#111', YEL, 60);
  } });
  cue(0.05, 'heartbeat', { dur: 5, gain: 0.6 }); for (let tt = 0.15; tt < T_WOMAN; tt += 0.12) cue(tt, 'tock', { gain: 0.25 }); cue(T_WOMAN, 'slam', { gain: 0.7 });

  // 2 · the gallbladder
  add({ id: 'S01', at: cut(1), note: 'closer: label GALLBLADDER; "A TINY POUCH UNDER YOUR LIVER"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 2.4, 1.0, [0.5, 0.4])); blit();
    if (t > T_GB - 0.1) { const [x, y] = screen(V3(0.8, 0.8, ZP + 0.8), vcam); label('GALLBLADDER', 300, 560, x, y, eob(seg(t, T_GB - 0.1, T_GB + 0.2))); }
    if (t > T_LIVER - 0.2) pill('A TINY POUCH UNDER YOUR LIVER', 540, 1180, popIn(t - T_LIVER + 0.2), '#FFFFFF', DARK, 52);
  } });

  // 3 · bile hardens
  add({ id: 'S02', at: cut(2), note: 'extreme close-up on the pebbles, pulsing gold; "BILE HARDENS INTO PEBBLES"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 1.2, 0.2, [0.4, 0.3])); blit();
    vignette(0.2, '200,220,60');
    if (t > T_BILE - 0.15) pill('🟢 BILE…', 540, 300, popIn(t - T_BILE + 0.15), '#111', '#C8E070', 64);
    if (t > T_PEB - 0.2) pill('…HARDENS INTO PEBBLES', 540, 1180, popIn(t - T_PEB + 0.2), '#FFFFFF', DARK, 58);
  } });
  cue(T_PEB, 'thud', { gain: 0.5 });

  // 4 · keyhole surgery
  add({ id: 'S03', at: cut(3), note: 'inside: three thin steel tools reach in through tiny cuts, then the whole packed cluster is pulled out past camera', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 3.4, 2.6, [0.6, 0.5])); blit();
    if (t > T_CUTS - 0.2) pill('🔪 A FEW TINY CUTS', 540, 300, popIn(t - T_CUTS + 0.2), '#111', YEL, 62);
    if (t > T_WHOLE - 0.1) pill('🧰 WHOLE GALLBLADDER OUT', 540, 1180, popIn(t - T_WHOLE + 0.1), '#FFFFFF', DARK, 54);
  } });
  cue(L(3) + 0.1, 'slide', { dur: 1.0, gain: 0.5 }); cue(T_WHOLE + 0.2, 'whoosh', { gain: 0.9 });

  // 5 · twist: you don't need it
  add({ id: 'S04', at: cut(4), note: 'studio two-shot: Blip flashes into x-ray, rings point at his gallbladder; then into human-Blip cheering; "🤯 THE TWIST" "YOU DON\'T NEED IT"', draw(lt, d, t, blit) {
    const s = showS(t, TWO(eio(lt / d))); blit();
    pill('🤯 THE TWIST', 540, 300, popIn(t - T_TWIST + 0.1) * (1 + 0.05 * Math.sin(t * 12)), '#FFFFFF', 'rgba(190,16,24,0.95)', 72);
    if (t > T_NEED - 0.15) pill("❌ YOU DON'T NEED YOUR GALLBLADDER", 540, 1100, popIn(t - T_NEED + 0.15), '#111', YEL, 46);
    if (t > T_NORM - 0.2) pill('✅ MOST LIVE NORMALLY WITHOUT IT', 540, 1220, popIn(t - T_NORM + 0.2), '#111', GRN, 46);
  } });
  cue(T_TWIST, 'slam', { gain: 0.5 });

  // 6 · Blip: did you know? + follow
  add({ id: 'S05', at: cut(5), note: 'two-shot lowering: human-Blip pops back into little Blip; "DID YOU KNOW THAT? 👇" ✅ YES / ❌ NO + follow', draw(lt, d, t, blit) {
    const k7 = eio(seg(t, PLAN[2].t - 0.1, PLAN[2].t + 0.5)), s = showS(t, { pos: lerpV(V3(0.12, 1.0, 3.2), V3(0.14, 0.72, 2.6), k7), at: lerpV(V3(0.1, 0.88, 0), V3(0.14, 0.5, 0), k7) }); blit();
    pill('DID YOU KNOW THAT? 👇', 540, 300, popIn(t - L(5)), '#FFFFFF', 'rgba(190,16,24,0.95)', 58);
    if (t > T_KNOW) { pill('✅ YES', 340, 1100, popIn(t - T_KNOW), '#111', GRN, 64); pill('❌ NO', 740, 1100, popIn(t - T_KNOW - 0.12), '#FFFFFF', RED, 64); }
    if (t > T.dur - 1.6) pill('FOLLOW FOR DAILY GLITCHES 💙', 540, 1240, popIn(t - T.dur + 1.6), '#FFFFFF', 'rgba(23,169,201,0.95)', 44);
  } });
  cue(L(5), 'pop'); cue(T_BELOW, 'pop');

  return { shots: S, cues: CUES };
}
