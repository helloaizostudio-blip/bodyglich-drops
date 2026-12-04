// THIS MAN HICCUPED FOR 68 YEARS (Body Glitch, record/case). Inside a pink airway that jolts with every hiccup from frame 1,
// "68 YEARS"; studio: host + Blip, "CHARLES OSBORNE, 1922"; counters 40/min and 430,000,000; x-ray Blip with his
// diaphragm visibly spasming; twist (human-Blip): in 1990 they just stopped; Blip: yes/no, loops into the opening line.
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
  const T_68 = Wd('sixty-eight', 0), T_YRS = Wd('years', 0);
  const T_OSB = Wd('Osborne', 1), T_1922 = Wd('nineteen', 1), T_HOG = Wd('hog', 1);
  const T_40 = Wd('forty', 2), T_MIN = Wd('minute', 2);
  const T_430 = Wd('four', 3), T_MIL = Wd('million', 3);
  const T_SPASM = Wd('spasm', 4), T_DIA = Wd('diaphragm', 4);
  const T_TWIST = Wd('twist', 5), T_STOP = Wd('stopped', 5);
  const T_YES = Wd('Yes', 6), T_HANDLE = Wd('handle', 6);
  const T_PART = T_YES;
  const T_RUSH = 1e9, T_BELOW = T_YES;
  // ── inside the artery ─────────────────────────────────────────────────────
  const V = vessel(E), ZP = -7.5;
  const vcam = camera(42), RBCOL = new THREE.Color();
  let wallM = null; V.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.side === THREE.BackSide) wallM = o.material; });
  const WALL_RED = new THREE.Color('#B8283A'), WALL_BLUE = new THREE.Color('#D98A96'), EM_RED = new THREE.Color('#5A0A14'), EM_BLUE = new THREE.Color('#4A1420'), WALL_GUT = new THREE.Color('#D9785A'), EM_GUT = new THREE.Color('#4A1A0A'), WALL_NRV = new THREE.Color('#6A3AB8'), EM_NRV = new THREE.Color('#2A0A5A');
  // flow speed and look per beat of the countdown
  const HIC = 1.35; const hic = (t) => imp((t + 0.6) % HIC, 9);
  function showV(t, o) {
    const hb = Math.max(0, Math.sin(t * 7.5)) ** 6;                                  // heartbeat pulse
    const heart = false, breath = true, marrow = false;
    const speed = 0.6 + 2.5 * hic(t);
    showV.ft = (showV.ft ?? 0) + speed / 30; if (t < 0.02) showV.ft = 0;
    V.update(o.ft ?? t * speed, 0, breath ? 1 : 0, breath ? 0.6 : 0);
    V.scene.background.set('#24080E'); if (wallM) { wallM.color.copy(breath ? WALL_BLUE : heart ? WALL_GUT : marrow ? WALL_NRV : WALL_RED); wallM.emissive.copy(breath ? EM_BLUE : heart ? EM_GUT : marrow ? EM_NRV : EM_RED); wallM.emissiveIntensity = marrow ? 0.5 + 1.2 * Math.max(0, Math.sin(t * 13)) ** 8 : 0.5; } V.scene.fog.color.set(breath ? '#0C2236' : '#3A070C');
    V.light.intensity = 60 * (1 + (heart ? 0.8 * hb : 0));
    if (o.aim) Object.assign(o, o.aim());
    vcam.position.copy(o.pos); vcam.position.y += 0.18 * hic(t); vcam.position.z += 0.25 * hic(t); vcam.lookAt(o.at);
    E.render(V.scene, vcam, { ...LOOK, focus: o.pos.distanceTo(o.at), aperture: 0.0016, bloom: 0.28, bloomThreshold: 0.88, exposure: 0.95 });
    return hic(t);
  }

  // ── studio (Blip + host) ──────────────────────────────────────────────────
  const ST = studio(E), host = new Host({}), blip = new Shifter({ forms: ['human', 'xray'] });
  ST.scene.add(host.group, blip.group);
  const HX = -0.25, BX = 0.3, BZ = 0.12, XF = blip.forms.xray, XH = XF.human;
  const PLAN = [{ t: L(4) + 0.1, form: 'xray', charge: 0.2 }, { t: L(5) + 0.1, form: 'human', charge: 0.15 }, { t: T_YES - 0.15, form: 'blip', charge: 0.2 }];
  Shifter.cues(PLAN, cue);
  const pathM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9BE7FF').multiplyScalar(3), transparent: true, depthWrite: false, depthTest: false }), dots = [];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), pathM); m.visible = false; m.renderOrder = 10; ST.scene.add(m); dots.push(m); }
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const act = track([{ t: 0, pose: POINT }, { t: L(5) - 0.05, d: 0.25, pose: SHOCK }, { t: T_YES - 0.05, d: 0.3, pose: { ...POINT, smile: 1 } }]);
  function showS(t, o) {
    blip.group.position.set(BX, 0, BZ); blip.group.rotation.set(0, -0.15, 0);
    const bq = { y: 0.06 * Math.abs(Math.sin(t * 6)), armR: 150 + 20 * Math.sin(t * 10), armL: 20, smile: 1, mouth: t > T_BELOW ? 0.5 : 0 };
    const s = blip.update(t, PLAN, { blip: bq }); blip.light.intensity *= 0.45; blip.flash.material.opacity *= 0.75;
    const f = blip.current, w = Math.sin(t * 2.2);
    if (s.form === 'xray') { f.diaG.visible = true; f.diaG.scale.y = 1 + 0.6 * hic(t); f.diaG.position.y = (f.diaG.userData.y0 ??= f.diaG.position.y) - 0.03 * hic(t); f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.gas.forEach((g) => (g.visible = false)); f.kidneys.forEach((k) => (k.visible = false));
      f.human.pose({ spine: [0, w * 2, 0], head: [-3, w * 3, 0], shL: [4, 0, 20], shR: [30, 0, 30], elL: 16, elR: 30 }); }
    if (s.form === 'human') { f.human.pose({ spine: [0, w * 2, 0], head: [-4, w * 3, 0], shL: [6, 0, 14], shR: [150, 0, 30], elL: 24, elR: 30 + 20 * Math.sin(t * 9) }); f.face.set({ smile: 1.1 }); }
    blip.group.updateMatrixWorld(true);
    const on = false;
    if (on) { dots.forEach((m, i) => { const k = XH.spine.localToWorld(V3(-0.07, 0.3, 0.08)), ph = ((t - T_KID) * 1.6 + (i % 4) * 0.25) % 1, r = lerp(0.3, 0.02, ph), a = (i / dots.length) * Math.PI * 8; m.visible = true; m.position.set(k.x + Math.cos(a) * r, k.y + Math.sin(a) * r, k.z + 0.05); }); }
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

  const count = (v, t0, t1, t) => Math.round(v * eio(seg(t, t0, t1))).toLocaleString('en-US');
  const hicTxt = (t) => { const k = hic(t); if (k < 0.05) return; ctx.save(); ctx.globalAlpha = k; ctx.font = '900 96px Inter'; ctx.textAlign = 'center'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText('*HIC!*', 760, 820); ctx.fillStyle = '#FFFFFF'; ctx.fillText('*HIC!*', 760, 820); ctx.restore(); };

  // 0 · 68 years
  add({ id: 'S00', at: 0, note: 'inside a pink airway from frame 1, jolting with every hiccup; "*HIC!*"; big "68 YEARS"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 2.0, 0.8)); blit();
    vignette(0.3 + 0.3 * hic(t));
    pill('😳 NONSTOP HICCUPS', 540, 300, popIn(t), '#FFFFFF', 'rgba(190,16,24,0.95)', 62);
    if (t > T_68 - 0.15) bigText('68 YEARS', 560, popIn(t - T_68 + 0.15), YEL, 150, 1 + 0.06 * hic(t));
    hicTxt(t);
  } });
  cue(0.05, 'whoosh', { gain: 0.5 }); cue(T_68, 'slam', { gain: 0.6 });

  // 1 · who: studio
  add({ id: 'S01', at: cut(1), note: 'studio two-shot: host points, Blip bounces (jolting with hiccups); "CHARLES OSBORNE · USA" "STARTED 1922 🐖"', draw(lt, d, t, blit) {
    showS(t, TWO(eio(lt / d))); blit();
    if (t > T_OSB - 0.15) pill('👨 CHARLES OSBORNE · USA', 540, 300, popIn(t - T_OSB + 0.15), '#111', YEL, 58);
    if (t > T_1922 - 0.15) pill('STARTED 1922, LIFTING A HOG 🐖', 540, 1180, popIn(t - T_1922 + 0.15), '#FFFFFF', DARK, 50);
  } });

  // 2 · 40 a minute
  add({ id: 'S02', at: cut(2), note: 'inside the airway, fast jolts; counter "40 / MINUTE"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 1.4, 0.4, [0.5, 0.4])); blit();
    vignette(0.25 + 0.3 * hic(t));
    if (t > T_40 - 0.2) bigText(count(40, T_40 - 0.2, T_MIN, t), 560, popIn(t - T_40 + 0.2), '#FFFFFF', 170);
    if (t > T_MIN - 0.2) pill('⏱️ HICCUPS EVERY MINUTE', 540, 1180, popIn(t - T_MIN + 0.2), '#FFFFFF', DARK, 54);
    hicTxt(t);
  } });

  // 3 · 430 million
  add({ id: 'S03', at: cut(3), note: 'inside: counter races to 430,000,000; red pulsing vignette', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 0.8, -0.8, [0.45, 0.35])); blit();
    vignette(0.3 + 0.25 * hic(t));
    if (t > T_430 - 0.3) bigText(count(430000000, T_430 - 0.3, Le(3), t), 560, popIn(t - T_430 + 0.3), RED, 110);
    if (t > T_MIL - 0.2) pill('🤯 HICCUPS IN TOTAL', 540, 1180, popIn(t - T_MIL + 0.2), '#111', YEL, 58);
  } });
  cue(T_MIL, 'slam', { gain: 0.6 });

  // 4 · diaphragm (x-ray)
  add({ id: 'S04', at: cut(4), note: 'studio: Blip flashes into x-ray; his diaphragm dome visibly jerks with each hiccup; label DIAPHRAGM', draw(lt, d, t, blit) {
    showS(t, { pos: V3(0.35, 1.05, 2.2), at: V3(0.3, 1.0, 0) }); blit();
    if (t > T_SPASM - 0.15) pill('💥 A SUDDEN SPASM OF YOUR…', 540, 300, popIn(t - T_SPASM + 0.15), '#111', YEL, 52);
    if (t > T_DIA - 0.15) pill('DIAPHRAGM', 540, 1180, popIn(t - T_DIA + 0.15) * (1 + 0.1 * hic(t)), '#FFFFFF', DARK, 66);
    hicTxt(t);
  } });

  // 5 · twist
  add({ id: 'S05', at: cut(5), note: 'studio two-shot: x-ray Blip flashes into human-Blip, host shocked; "🤯 THE TWIST" "1990: THEY JUST STOPPED"', draw(lt, d, t, blit) {
    showS(t, TWO(eio(lt / d))); blit();
    pill('🤯 THE TWIST', 540, 300, popIn(t - T_TWIST + 0.1) * (1 + 0.05 * Math.sin(t * 12)), '#FFFFFF', 'rgba(190,16,24,0.95)', 72);
    if (t > T_STOP - 0.3) pill('1990: THEY JUST STOPPED 🛑', 540, 1180, popIn(t - T_STOP + 0.3), '#111', GRN, 56);
  } });
  cue(T_TWIST, 'slam', { gain: 0.5 }); cue(T_STOP, 'pop');

  // 6 · could you handle it? loop
  add({ id: 'S06', at: cut(6), note: 'two-shot lowering: human-Blip pops back into little Blip; "COULD YOU HANDLE IT? 👇" ✅ YES / ❌ NO; follow', draw(lt, d, t, blit) {
    const k7 = eio(seg(t, PLAN[2].t - 0.1, PLAN[2].t + 0.5)); showS(t, { pos: lerpV(V3(0.12, 1.0, 3.2), V3(0.14, 0.72, 2.6), k7), at: lerpV(V3(0.1, 0.88, 0), V3(0.14, 0.5, 0), k7) }); blit();
    pill('COULD YOU HANDLE 68 YEARS? 👇', 540, 300, popIn(t - L(6)), '#FFFFFF', 'rgba(190,16,24,0.95)', 50);
    if (t > T_YES - 0.1) { pill('✅ YES', 340, 1100, popIn(t - T_YES + 0.1), '#111', GRN, 64); pill('❌ NO', 740, 1100, popIn(t - T_YES), '#FFFFFF', RED, 64); }
    if (t > T_YES + 0.3) pill('FOLLOW FOR DAILY GLITCHES 💙', 540, 1230, popIn(t - T_YES - 0.3), '#FFFFFF', 'rgba(23,169,201,0.95)', 46);
  } });
  cue(L(6), 'pop'); cue(T_YES, 'pop');
  for (let tt = 0.6; tt < T.dur; tt += HIC) if (tt < L(5) || tt > T_YES) cue(tt, 'plop', { gain: 0.45 });

  return { shots: S, cues: CUES };
}
