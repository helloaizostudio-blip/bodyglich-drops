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
  const T_200 = Wd('two', 0), T_J = Wd('joules', 0);
  const T_NOT = Wd("doesn't", 1), T_STOPPED = Wd('stopped', 1);
  const T_ARREST = Wd('arrest', 2), T_CHAOS = Wd('chaos', 2);
  const T_SHOCK = Wd('shock', 3);
  const T_PACE = Wd('pacemaker', 4), T_BEAT = Wd('beat', 4);
  const T_TWIST = Wd('twist', 5), T_FLAT = Wd('flatline', 5);
  const T_YES = Wd('Yes', 6), T_KNOW = Wd('know', 6);
  const T_PART = T_YES;
  const T_RUSH = 1e9, T_BELOW = T_YES;
  // ── inside the artery ─────────────────────────────────────────────────────
  const V = vessel(E), ZP = -7.5;
  const vcam = camera(42), RBCOL = new THREE.Color();
  let wallM = null; V.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.side === THREE.BackSide) wallM = o.material; });
  const WALL_RED = new THREE.Color('#B8283A'), WALL_BLUE = new THREE.Color('#B8283A'), EM_RED = new THREE.Color('#5A0A14'), EM_BLUE = new THREE.Color('#5A0A14'), WALL_GUT = new THREE.Color('#D9785A'), EM_GUT = new THREE.Color('#4A1A0A'), WALL_NRV = new THREE.Color('#6A3AB8'), EM_NRV = new THREE.Color('#2A0A5A');
  // flow speed and look per beat of the countdown
  const zap = (t) => Math.max(imp(t - T_J, 6), imp(t - T_SHOCK, 4)); const chaos = (t) => (t > L(2) - 0.05 && t < T_SHOCK) ? 1 : 0; const hic = (t) => zap(t) + 0.5 * chaos(t) * Math.abs(Math.sin(t * 37) * Math.sin(t * 23));
  function showV(t, o) {
    const hb = Math.max(0, Math.sin(t * 7.5)) ** 6;                                  // heartbeat pulse
    const heart = false, breath = true, marrow = false;
    const speed = t > T_SHOCK + 0.4 ? 1.2 + 1.5 * Math.max(0, Math.sin(t * 7.5)) ** 6 : chaos(t) ? 0.2 : 0.8;
    showV.ft = (showV.ft ?? 0) + speed / 30; if (t < 0.02) showV.ft = 0;
    V.update(o.ft ?? t * speed, 0, breath ? 1 : 0, breath ? 0.6 : 0);
    V.scene.background.set('#24080E'); V.light.intensity = 60 * (1 + 6 * zap(t) + chaos(t) * 1.5 * Math.random()); if (wallM) { wallM.color.copy(breath ? WALL_BLUE : heart ? WALL_GUT : marrow ? WALL_NRV : WALL_RED); wallM.emissive.copy(breath ? EM_BLUE : heart ? EM_GUT : marrow ? EM_NRV : EM_RED); wallM.emissiveIntensity = marrow ? 0.5 + 1.2 * Math.max(0, Math.sin(t * 13)) ** 8 : 0.5; } V.scene.fog.color.set(breath ? '#0C2236' : '#3A070C');
    V.light.intensity = 60 * (1 + (heart ? 0.8 * hb : 0));
    if (o.aim) Object.assign(o, o.aim());
    vcam.position.copy(o.pos); vcam.position.x += 0.06 * (chaos(t) ? Math.sin(t * 41) : 0); vcam.position.y += 0.06 * (chaos(t) ? Math.sin(t * 53) : 0) + 0.12 * zap(t); vcam.lookAt(o.at);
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
    if (s.form === 'xray') { f.diaG.visible = false; if (XF.heart) XF.heart.material.emissiveIntensity = 0.6 + 1.6 * Math.max(0, Math.sin(t * 7.5)) ** 6; f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.gas.forEach((g) => (g.visible = false)); f.kidneys.forEach((k) => (k.visible = false));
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

  const flash = (t) => { const k = zap(t); if (k < 0.02) return; ctx.save(); ctx.globalAlpha = 0.85 * k; ctx.fillStyle = '#E8F6FF'; ctx.fillRect(0, 0, W, H); ctx.restore(); };
  // 0 · 200 joules
  add({ id: 'S00', at: 0, note: 'inside the heart from frame 1: a white electric flash on "joules"; big "200 JOULES"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 2.0, 0.8)); blit(); flash(t);
    vignette(0.3 + 0.3 * zap(t), '120,200,255');
    pill('⚡ DEFIBRILLATOR', 540, 300, popIn(t), '#111', YEL, 64);
    if (t > T_200 - 0.15) bigText('200 JOULES', 560, popIn(t - T_200 + 0.15), YEL, 140, 1 + 0.08 * zap(t));
  } });
  cue(T_J, 'zip', { gain: 0.8 }); cue(T_J + 0.05, 'slam', { gain: 0.7 });

  // 1 · not a restart
  add({ id: 'S01', at: cut(1), note: 'inside: calm red vessel; "❌ IT DOESN\'T RESTART A STOPPED HEART"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 1.4, 0.6, [0.5, 0.4])); blit();
    vignette(0.3);
    if (t > T_NOT - 0.15) bigText('❌ MYTH', 560, popIn(t - T_NOT + 0.15), RED, 130);
    if (t > T_STOPPED - 0.2) pill("IT DOESN'T RESTART A STOPPED HEART", 540, 1180, popIn(t - T_STOPPED + 0.2), '#FFFFFF', DARK, 46);
  } });
  cue(T_NOT, 'thud', { gain: 0.6 });

  // 2 · chaos
  add({ id: 'S02', at: cut(2), note: 'inside: everything jitters and flickers chaotically (fibrillation)', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 1.2, 0.4, [0.45, 0.35])); blit();
    vignette(0.3 + 0.3 * Math.random(), '255,40,40');
    if (t > T_ARREST - 0.2) pill('🚨 CARDIAC ARREST', 540, 300, popIn(t - T_ARREST + 0.2), '#FFFFFF', 'rgba(190,16,24,0.95)', 60);
    if (t > T_CHAOS - 0.2) pill('〰️ THE HEART QUIVERS IN CHAOS', 540, 1180, popIn(t - T_CHAOS + 0.2), '#FFFFFF', DARK, 50);
  } });
  cue(L(2), 'sizzle', { dur: T_SHOCK - L(2), gain: 0.5 });

  // 3 · shock resets
  add({ id: 'S03', at: cut(3), note: 'inside: huge white shock flash, everything freezes for a beat', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 1.0, 0.6, [0.45, 0.35])); blit(); flash(t);
    if (t > T_SHOCK - 0.1) bigText('💥 RESET', 560, popIn(t - T_SHOCK + 0.1), YEL, 150);
  } });
  cue(T_SHOCK - 0.25, 'zip', { gain: 0.8 }); cue(T_SHOCK, 'slam', { gain: 0.9 });

  // 4 · pacemaker (x-ray)
  add({ id: 'S04', at: cut(4), note: 'studio: Blip flashes into x-ray, his heart glows with a steady beat; "YOUR NATURAL PACEMAKER RESTARTS THE BEAT"', draw(lt, d, t, blit) {
    showS(t, TWO(eio(lt / d))); blit();
    if (t > T_PACE - 0.2) pill("❤️ YOUR HEART'S OWN PACEMAKER", 540, 300, popIn(t - T_PACE + 0.2), '#111', YEL, 46);
    if (t > T_BEAT - 0.2) pill('…RESTARTS A NORMAL BEAT', 540, 1180, popIn(t - T_BEAT + 0.2), '#111', GRN, 56);
  } });
  cue(L(4) + 0.4, 'heartbeat', { dur: Le(4) - L(4), gain: 0.7 });

  // 5 · twist
  add({ id: 'S05', at: cut(5), note: 'studio: x-ray Blip flashes into human-Blip, host shocked; "🤯 THE TWIST" "FLATLINE? SHOCKING DOESN\'T WORK"', draw(lt, d, t, blit) {
    showS(t, TWO(eio(lt / d))); blit();
    pill('🤯 THE TWIST', 540, 300, popIn(t - T_TWIST + 0.1), '#FFFFFF', 'rgba(190,16,24,0.95)', 72);
    if (t > T_FLAT - 0.2) pill("📉 FLATLINE? SHOCKING DOESN'T WORK", 540, 1180, popIn(t - T_FLAT + 0.2), '#FFFFFF', DARK, 48);
  } });
  cue(T_TWIST, 'slam', { gain: 0.5 }); cue(T_FLAT, 'alarm', { dur: 0.8, gain: 0.3 });

  // 6 · did you know?
  add({ id: 'S06', at: cut(6), note: 'two-shot lowering: human-Blip pops back into little Blip; "DID YOU KNOW? 👇" ✅/❌; follow', draw(lt, d, t, blit) {
    const k7 = eio(seg(t, PLAN[2].t - 0.1, PLAN[2].t + 0.5)); showS(t, { pos: lerpV(V3(0.12, 1.0, 3.2), V3(0.14, 0.72, 2.6), k7), at: lerpV(V3(0.1, 0.88, 0), V3(0.14, 0.5, 0), k7) }); blit();
    pill('DID YOU KNOW THAT? 👇', 540, 300, popIn(t - L(6)), '#FFFFFF', 'rgba(190,16,24,0.95)', 58);
    if (t > T_YES - 0.1) { pill('✅ YES', 340, 1100, popIn(t - T_YES + 0.1), '#111', GRN, 64); pill('❌ NO', 740, 1100, popIn(t - T_YES), '#FFFFFF', RED, 64); }
    pill('FOLLOW FOR DAILY GLITCHES 💙', 540, 1230, popIn(t - L(6) - 0.4), '#FFFFFF', 'rgba(23,169,201,0.95)', 46);
  } });
  cue(L(6), 'pop'); cue(T_YES, 'pop');

  return { shots: S, cues: CUES };
}
