// 4 INSANE THINGS YOUR BODY IS DOING RIGHT NOW (Body Glitch countdown, loops). Inside a blood vessel from frame 1; #4 heart
// (pulsing flow, 100,000 counter), #3 kidneys (studio: Blip flashes to x-ray, kidneys glow, 140 L), #2 breaths (blue bubbles,
// 20,000+), #1 bone marrow (cells pouring in, 2,000,000/second); end: human-Blip -> Blip, yes/no, "PART 2 TOMORROW", loop.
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
  const T_NOW = Wd('Part', 0), T_FOUR = Wd('four', 0);
  const T_HEART = Wd('gut', 1), T_100K = Wd('rebuilds', 1);
  const T_KID = Wd('liver', 2), T_140 = Wd('hundred', 2);
  const T_BREATH = Wd('skin', 3), T_20K = Wd('thirty', 3);
  const T_ONE = Wd('one', 4), T_MARROW = Wd('nerves', 4), T_2M = Wd('four', 4), T_SEC = Wd('hour', 4);
  const T_KNOW = Wd('know', 5), T_YES = Wd('Yes', 5), T_PART = Wd('Part', 5);
  const T_RUSH = 1e9, T_BELOW = T_PART, T_TWIST = L(5);
  // ── inside the artery ─────────────────────────────────────────────────────
  const V = vessel(E), ZP = -7.5;
  const vcam = camera(42), RBCOL = new THREE.Color();
  let wallM = null; V.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.side === THREE.BackSide) wallM = o.material; });
  const WALL_RED = new THREE.Color('#B8283A'), WALL_BLUE = new THREE.Color('#C9A27E'), EM_RED = new THREE.Color('#5A0A14'), EM_BLUE = new THREE.Color('#3A2412'), WALL_GUT = new THREE.Color('#D9785A'), EM_GUT = new THREE.Color('#4A1A0A'), WALL_NRV = new THREE.Color('#6A3AB8'), EM_NRV = new THREE.Color('#2A0A5A');
  // flow speed and look per beat of the countdown
  function showV(t, o) {
    const hb = Math.max(0, Math.sin(t * 7.5)) ** 6;                                  // heartbeat pulse
    const heart = t > L(1) - 0.05 && t < L(2), breath = t > L(3) - 0.05 && t < L(4), marrow = t > L(4) - 0.05;
    const speed = heart ? 0.7 : marrow ? 4.0 : breath ? 0.6 : 0.9;
    showV.ft = (showV.ft ?? 0) + speed / 30; if (t < 0.02) showV.ft = 0;
    V.update(o.ft ?? t * speed, 0, breath ? 1 : 0, breath ? 0.6 : 0);
    V.scene.background.set(breath ? '#1A120A' : marrow ? '#0E0624' : '#2A0508'); if (wallM) { wallM.color.copy(breath ? WALL_BLUE : heart ? WALL_GUT : marrow ? WALL_NRV : WALL_RED); wallM.emissive.copy(breath ? EM_BLUE : heart ? EM_GUT : marrow ? EM_NRV : EM_RED); wallM.emissiveIntensity = marrow ? 0.5 + 1.2 * Math.max(0, Math.sin(t * 13)) ** 8 : 0.5; } V.scene.fog.color.set(breath ? '#0C2236' : '#3A070C');
    V.light.intensity = 60 * (1 + (heart ? 0.8 * hb : 0));
    if (o.aim) Object.assign(o, o.aim());
    vcam.position.copy(o.pos); vcam.lookAt(o.at);
    E.render(V.scene, vcam, { ...LOOK, focus: o.pos.distanceTo(o.at), aperture: 0.0016, bloom: 0.28, bloomThreshold: 0.88, exposure: 0.95 });
    return hb;
  }

  // ── studio (Blip + host) ──────────────────────────────────────────────────
  const ST = studio(E), host = new Host({}), blip = new Shifter({ forms: ['human', 'xray'] });
  ST.scene.add(host.group, blip.group);
  const HX = -0.25, BX = 0.3, BZ = 0.12, XF = blip.forms.xray, XH = XF.human;
  const PLAN = [{ t: L(2) + 0.2, form: 'xray', charge: 0.2 }, { t: L(5) + 0.1, form: 'human', charge: 0.15 }, { t: T_PART - 0.1, form: 'blip', charge: 0.2 }];
  Shifter.cues(PLAN, cue);
  const pathM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9BE7FF').multiplyScalar(3), transparent: true, depthWrite: false, depthTest: false }), dots = [];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), pathM); m.visible = false; m.renderOrder = 10; ST.scene.add(m); dots.push(m); }
  const REST = { shL: [4, 0, 9], shR: [4, 0, 9], elL: 16, elR: 16, smile: 0.5 };
  const POINT = { ...REST, shR: [62, -12, 48], elR: 14, head: [0, 22, 0], smile: 0.6, brow: [0.5, 0] };
  const SHOCK = { ...REST, shL: [30, 0, 40], shR: [30, 0, 40], elL: 95, elR: 95, brow: [1, 0.4], lid: -0.35, mouth: 0.55, smile: -0.2, spine: [-6, 0, 0], head: [6, 18, 0] };
  const act = track([{ t: 0, pose: POINT }, { t: L(5) - 0.05, d: 0.25, pose: SHOCK }, { t: T_PART - 0.05, d: 0.3, pose: { ...POINT, smile: 1 } }]);
  function showS(t, o) {
    blip.group.position.set(BX, 0, BZ); blip.group.rotation.set(0, -0.15, 0);
    const bq = { y: 0.06 * Math.abs(Math.sin(t * 6)), armR: 150 + 20 * Math.sin(t * 10), armL: 20, smile: 1, mouth: t > T_BELOW ? 0.5 : 0 };
    const s = blip.update(t, PLAN, { blip: bq }); blip.light.intensity *= 0.45; blip.flash.material.opacity *= 0.75;
    const f = blip.current, w = Math.sin(t * 2.2);
    if (s.form === 'xray') { f.diaG.visible = false; f.bladder.visible = false; f.ring.visible = false; f.larynx.visible = false; f.gas.forEach((g) => (g.visible = false)); f.kidneys.forEach((k) => { k.visible = true; if (k.material && 'emissiveIntensity' in k.material) k.material.emissiveIntensity = 0.5 + (t > T_KID ? 1.6 * Math.sin(t * 9) ** 2 : 0); });
      f.human.pose({ spine: [0, w * 2, 0], head: [-3, w * 3, 0], shL: [4, 0, 20], shR: [30, 0, 30], elL: 16, elR: 30 }); }
    if (s.form === 'human') { f.human.pose({ spine: [0, w * 2, 0], head: [-4, w * 3, 0], shL: [6, 0, 14], shR: [150, 0, 30], elL: 24, elR: 30 + 20 * Math.sin(t * 9) }); f.face.set({ smile: 1.1 }); }
    blip.group.updateMatrixWorld(true);
    const on = s.form === 'xray' && t > T_KID - 0.2 && t < L(3);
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

  const rank = (n, t0, t) => { if (t < t0 - 0.1) return; const a = popIn(t - t0 + 0.1); ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(150, 300); ctx.scale(a, a); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, 95, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 110px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('#' + n, 0, 8); ctx.restore(); };
  const count = (v, t0, t1, t) => Math.round(v * eio(seg(t, t0, t1))).toLocaleString('en-US');

  // 0 · right now: 4 things
  add({ id: 'S00', at: 0, note: 'inside a blood vessel from frame 1, cells streaming at camera; big red "4" + "INSANE THINGS RIGHT NOW"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 2.0, 0.6)); blit();
    vignette(0.3 + 0.2 * Math.sin(t * 7) ** 2);
    pill('👀 PART 2: YOUR BODY, RIGHT NOW', 540, 300, popIn(t), '#FFFFFF', 'rgba(190,16,24,0.95)', 50);
    if (t > T_FOUR - 0.15) bigText('4 MORE INSANE THINGS', 560, popIn(t - T_FOUR + 0.15), YEL, 84, 1 + 0.04 * Math.sin(t * 7));
  } });
  cue(0.05, 'whoosh', { gain: 0.6 }); cue(T_FOUR, 'slam', { gain: 0.6 });

  // 4 · heart
  add({ id: 'S01', at: cut(1), note: 'inside: flow surges with every heartbeat, light pulses; #4 badge; counter to 100,000 "HEARTBEATS A DAY"', draw(lt, d, t, blit) {
    const hb = showV(t, IN(eio(lt / d), 1.2, -0.6, [0.5, 0.4])); blit();
    vignette(0.2 + 0.35 * hb);
    rank(4, L(1), t);
    if (t > T_100K - 0.3) bigText('EVERY 3–5 DAYS', 560, popIn(t - T_100K + 0.3), '#FFFFFF', 110);
    if (t > T_HEART - 0.1) pill('🔄 YOUR GUT LINING REBUILDS ITSELF', 540, 1180, popIn(t - T_HEART + 0.1), '#FFFFFF', DARK, 46);
  } });
  cue(T_100K, 'pop');

  // 3 · kidneys (studio x-ray)
  add({ id: 'S02', at: cut(2), note: 'studio two-shot: Blip flashes into x-ray, both kidneys glow with rings of dots; #3; "140 L OF BLOOD CLEANED / DAY"', draw(lt, d, t, blit) {
    const s = showS(t, TWO(eio(lt / d))); blit();
    rank(3, L(2), t);
    if (t > T_140 - 0.4) bigText(count(500, T_140 - 0.3, Le(2), t) + '+', 380, popIn(t - T_140 + 0.3), YEL, 140);
    if (t > T_KID - 0.1) pill('🫀 JOBS YOUR LIVER DOES', 540, 1180, popIn(t - T_KID + 0.1), '#FFFFFF', DARK, 52);
  } });
  cue(T_KID, 'sparkle', { gain: 0.5 });

  // 2 · breaths (blue, bubbles)
  add({ id: 'S03', at: cut(3), note: 'inside, blue-tinted: oxygen bubbles drift past; #2; counter to 20,000+ "BREATHS A DAY"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 1.4, 0.2, [0.45, 0.35])); blit();
    vignette(0.3, '220,180,120');
    rank(2, L(3), t);
    if (t > T_20K - 0.3) bigText(count(30000, T_20K - 0.3, Le(3), t), 560, popIn(t - T_20K + 0.3), '#FFE6B0', 130);
    if (t > T_BREATH - 0.1) pill('🧴 SKIN CELLS SHED EVERY MINUTE', 540, 1180, popIn(t - T_BREATH + 0.1), '#FFFFFF', DARK, 48);
  } });
  cue(T_BREATH, 'inhale', { gain: 0.8 });

  // 1 · bone marrow
  add({ id: 'S04', at: cut(4), note: 'inside: a torrent of new red cells pours past; #1; counter to 2,000,000 "NEW BLOOD CELLS EVERY SECOND"', draw(lt, d, t, blit) {
    showV(t, IN(eio(lt / d), 0.8, -1.5, [0.4, 0.3])); blit();
    vignette(0.3 + 0.3 * Math.max(0, Math.sin(t * 13)) ** 8, '160,80,255');
    rank(1, L(4), t);
    if (t > T_2M - 0.4) bigText(count(400, T_2M - 0.3, Le(4), t) + '+ KM/H', 560, popIn(t - T_2M + 0.3), YEL, 120);
    if (t > T_MARROW - 0.1) pill('⚡ YOUR NERVE SIGNALS…', 540, 1100, popIn(t - T_MARROW + 0.1), '#FFFFFF', DARK, 58);
    if (t > T_SEC - 0.15) pill('…FASTER THAN A RACE CAR 🤯', 540, 1220, popIn(t - T_SEC + 0.15), '#111', YEL, 62);
  } });
  cue(T_ONE, 'slam', { gain: 0.7 }); cue(T_2M, 'whoosh', { gain: 0.8 });

  // end · did you know? part 2 + loop
  add({ id: 'S05', at: cut(5), note: 'studio two-shot: x-ray Blip flashes to human (host shocked), then pops back to little Blip; "DID YOU KNOW #1?" ✅ YES ❌ NO; "PART 2 TOMORROW 👉"; follow', draw(lt, d, t, blit) {
    const k7 = eio(seg(t, PLAN[2].t - 0.1, PLAN[2].t + 0.5)), s = showS(t, { pos: lerpV(V3(0.12, 1.0, 3.2), V3(0.14, 0.72, 2.6), k7), at: lerpV(V3(0.1, 0.88, 0), V3(0.14, 0.5, 0), k7) }); blit();
    pill('DID YOU KNOW #1? 👇', 540, 300, popIn(t - L(5)), '#FFFFFF', 'rgba(190,16,24,0.95)', 62);
    if (t > T_YES - 0.1) { pill('✅ YES', 340, 1100, popIn(t - T_YES + 0.1), '#111', GRN, 64); pill('❌ NO', 740, 1100, popIn(t - T_YES), '#FFFFFF', RED, 64); }
    if (t > T_PART - 0.1) pill('PART 3 SOON 👉 FOLLOW 💙', 540, 1230, popIn(t - T_PART + 0.1), '#FFFFFF', 'rgba(23,169,201,0.95)', 50);
  } });
  cue(L(5), 'pop'); cue(T_YES, 'pop'); cue(T_PART, 'pop');

  return { shots: S, cues: CUES };
}
