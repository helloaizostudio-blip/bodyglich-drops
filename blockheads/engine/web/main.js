// Blockheads engine runtime: loads a timeline JSON, builds the world and exposes window.renderFrame(t).
import * as THREE from 'three';
import { GLOBAL, POP, popU } from './materials.js';
import { Character } from './character.js';
import { prepActor, locomotion, evalActor, talkValue } from './actions.js';
import { buildProp } from './props.js';
import { buildSet } from './sets.js';
import { evalShot, applyCamera, addShake } from './camera.js';
import { Post } from './post.js';
import { fxCone, fxLine, fxGlow } from './fx.js';
import { buildBurst, updateBurst } from './bursts.js';
import { clamp, lerp, lerp3, prog, envelope, deg, ease, smooth as smoothB, noise1 } from './util.js';
const shown = (sh, t) => !sh || (Array.isArray(sh[0]) ? sh.some((w) => t >= w[0] && t < w[1]) : t >= sh[0] && t < sh[1]);

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1080), H = +(Q.get('h') || 1920);

async function main() {
  const TL = Q.get('tl') ? await (await fetch(Q.get('tl'))).json() : window.__TIMELINE__;
  const fps = TL.fps || 30, duration = TL.duration || 8;
  const look = { exposure: 1.0, vignette: 0.32, grain: 0.03, bloom: 0.85, sat: 1.2, greyTint: [1.0, 1.0, 1.0], greyContrast: 1.1, greyLift: 0.0, ...(TL.look || {}) };
  const quality = { shadow: +(Q.get('shadow') || TL.render?.shadowMap || (W >= 1000 ? 2048 : 1024)), msaa: +(Q.get('msaa') ?? TL.render?.msaa ?? 4) };

  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 900);
  scene.add(camera);

  // lights
  const hemi = new THREE.HemisphereLight('#e8f1ff', '#8c7a62', 1.3); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(quality.shadow, quality.shadow);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight('#dfe8ff', 0.5); scene.add(fill); scene.add(fill.target);

  // sky dome (own pop uniform 'sky' drives a horizon->zenith colour wipe)
  const skyU = popU('sky');
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(TL.sky?.top || '#2f86e6') }, mid: { value: new THREE.Color(TL.sky?.mid || '#86c5ff') }, bot: { value: new THREE.Color(TL.sky?.horizon || '#ffe3b8') }, uPop: skyU },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top, mid, bot; uniform float uPop; varying vec3 vD;
      void main(){ float e = clamp(vD.y, 0.0, 1.0); vec3 c = mix(bot, mid, smoothstep(0.0, 0.18, e)); c = mix(c, top, smoothstep(0.15, 0.6, e));
        float w = uPop * 1.35; float m = 1.0 - smoothstep(w - 0.3, w, e + 0.02);
        gl_FragColor = vec4(c, clamp(m, 0.0, 1.0) * step(0.001, uPop)); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), skyMat); sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);
  scene.fog = new THREE.Fog('#d6dde4', 50, 200);

  // sets
  const setList = (TL.sets || [{ t: 0, id: 'street' }]).map((s) => (typeof s === 'string' ? { t: 0, id: s } : { t: s.t ?? 0, ...s }));
  const sets = {};
  for (const s of setList) {
    const key = s.key || s.id;
    if (!sets[key]) { sets[key] = buildSet(s.id, s.params || {}); sets[key].id = s.id; scene.add(sets[key].group); sets[key].group.visible = false; for (const n of sets[key].popAlways || []) popU(n).base = 1; }
  }
  // actors
  const chars = {}, actors = {};
  for (const a of TL.actors || []) {
    const c = new Character(a.id, a.look || {});
    chars[a.id] = c; scene.add(c.root);
    a._scale = c.look.scale || 1;
    actors[a.id] = prepActor(a, duration);
    popU(a.id).base = a.pop ? 1 : 0;
    if (a.noSpread) popU(a.id).sm.value = 0;
  }
  // props
  const props = {};
  for (const p of TL.props || []) {
    const g = buildProp(p.type, p.id, p.params || {});
    scene.add(g);
    g.traverse((o) => { if (o.name === 'beam') p._beam = o; if (o.name === 'arm') p._arm = o; });
    props[p.id] = { spec: p, g };
    popU(p.id).base = p.pop ? 1 : 0;
    if (p.noSpread) popU(p.id).sm.value = 0;
    for (const n of g.userData.popAlways || []) popU(n).base = 1;
  }
  for (const n of TL.noSpread || []) popU(n).sm.value = 0;
  // FX objects (zaps / glows / cones)
  const fxs = [];
  for (const f of TL.fx || []) {
    let m;
    if (f.type === 'zap') { m = new THREE.Group(); const core = fxLine(f.core || '#ffffff', f.intensity ?? 2.2); const glow = fxLine(f.color || '#ff2020', (f.intensity ?? 2.2) * 0.8); m.add(core, glow); m.userData = { core, glow }; }
    else if (f.type === 'cone') m = fxCone(1, 1, f.color || '#fff2c0', f.intensity ?? 0.6);
    else m = fxGlow(f.color || '#ff3030', f.intensity ?? 1, f.mode || 'glow');
    scene.add(m); fxs.push({ f, m });
  }
  const bursts = (TL.bursts || []).map((b, i) => { const B = buildBurst(b, i); scene.add(B.mesh); popU(B.group).base = b.pop ?? 1; if (b.noSpread) popU(B.group).sm.value = 0; return B; });
  const lights = (TL.lights || []).map((L) => {
    const l = L.type === 'point' ? new THREE.PointLight(L.color || '#ffd9a0', L.intensity ?? 20, L.distance ?? 30, L.decay ?? 1.5)
      : new THREE.SpotLight(L.color || '#fff4d6', L.intensity ?? 60, L.distance ?? 40, deg(L.angle ?? 22), L.penumbra ?? 0.5, L.decay ?? 1.2);
    scene.add(l); if (l.target) scene.add(l.target); return { L, l };
  });
  // indexes
  const faces = (TL.faces || []).slice().sort((a, b) => a.t0 - b.t0);
  const talk = TL.talk || [];
  const shots = (TL.shots || []).slice().sort((a, b) => a.t0 - b.t0);
  const pops = (TL.colourPop || TL.colorPop || []).slice().sort((a, b) => a.t0 - b.t0);
  const spreads = (TL.spread || []).slice().sort((a, b) => a.t0 - b.t0);
  const shakes = TL.shakes || [];
  const tints = TL.tints || [];
  const warp = TL.warp || null;
  const flashes = TL.flashes || [];

  const exprAt = (id, t) => { let e = null; for (const f of faces) { if (f.actor !== id || f.t0 > t) continue; if (f.t1 == null || t < f.t1) e = f.expr; } return e; };
  const talkAmount = (id, t) => {
    let best = { active: 0, mouth: 0 };
    for (const ev of talk) {
      if (ev.actor !== id || t < ev.t0 - 0.1 || t > ev.t1 + 0.1) continue;
      const a = envelope(t, ev.t0, ev.t1, 0.06, 0.08);
      if (a > best.active) best = { active: a, mouth: talkValue(ev, t) };
    }
    return best;
  };

  let L1 = {}, activeSet = null, activeEntry = null, setLook = {}, camApprox = null;
  const V = new THREE.Vector3();

  // reference resolver: precise once characters are posed
  function resolver(precise) {
    const R = (ref, t) => {
      if (ref == null) return [0, 0, 0];
      if (Array.isArray(ref)) return ref.length === 2 ? [ref[0], 0, ref[1]] : ref.slice();
      if (typeof ref === 'object') {
        const b = R(ref.ref, t); const o = ref.offset || [0, 0, 0];
        if (ref.local) { const id = String(ref.ref).split('.')[0]; const f = R.facing(id, t); const c = Math.cos(f), s = Math.sin(f); return [b[0] + o[0] * c + o[2] * s, b[1] + o[1], b[2] - o[0] * s + o[2] * c]; }
        return [b[0] + o[0], b[1] + o[1], b[2] + o[2]];
      }
      let s = String(ref);
      if (s === 'camera') return camApprox ? camApprox.pos.slice() : [0, 4, 20];
      if (s.startsWith('spot:')) { const sp = activeSet?.spots?.[s.slice(5)]; return sp ? sp.slice() : [0, 0, 0]; }
      if (s.startsWith('prop:')) s = s.slice(5);
      const [id, part = 'head'] = s.split('.');
      if (chars[id]) {
        if (precise) { chars[id].worldPoint(part, V); return [V.x, V.y, V.z]; }
        const l = L1[id], c = chars[id], h = c.height;
        const y = { head: 0.86, face: 0.86, eyes: 0.88, chest: 0.6, handL: 0.45, handR: 0.45, feet: 0 }[part] ?? 0.6;
        return [l.pos[0], l.pos[1] + h * y, l.pos[2]];
      }
      if (props[id]) { props[id].g.getWorldPosition(V); return [V.x, V.y + (props[id].spec.focusY || 0), V.z]; }
      return [0, 0, 0];
    };
    R.facing = (id, t) => (L1[id] ? L1[id].facing : 0);
    return R;
  }
  const Rapprox = resolver(false), Rprecise = resolver(true);

  function activeShot(t) { let s = shots[0]; for (const x of shots) if (x.t0 <= t) s = x; return s; }
  function cameraAt(t, R) {
    const s = activeShot(t);
    const c = s ? evalShot(s, t, R) : { pos: [0, 5, 20], target: [0, 3, 0], fov: 40, roll: 0 };
    for (const sh of shakes) { const e = envelope(t, sh.t0, sh.t1, 0.02, (sh.t1 - sh.t0) * 0.8); if (e > 0) addShake(c, t, (sh.amp ?? 0.3) * e, sh.freq ?? 4, 17); }
    return c;
  }

  function setActiveSet(t) {
    let cur = setList[0];
    for (const s of setList) if (s.t <= t) cur = s;
    const S = sets[cur.key || cur.id];
    if (cur === activeEntry) return;
    activeEntry = cur;
    for (const k in sets) sets[k].group.visible = sets[k] === S;
    activeSet = S;
    const Lg = { ...(S.light || {}), ...(cur.light || {}) };
    setLook = cur.look || {};
    const sk = { ...(TL.sky || {}), ...(cur.skyColors || {}) };
    skyMat.uniforms.top.value.set(sk.top || '#2f86e6'); skyMat.uniforms.mid.value.set(sk.mid || '#86c5ff'); skyMat.uniforms.bot.value.set(sk.horizon || '#ffe3b8');
    const c = S.center || [0, 0, 0];
    const sd = new THREE.Vector3(...(Lg.sun || [-25, 40, 20])).normalize();
    sun.position.set(c[0] + sd.x * 60, c[1] + sd.y * 60, c[2] + sd.z * 60); sun.target.position.set(...c);
    sun.intensity = Lg.sunI ?? 2.5; hemi.intensity = Lg.hemiI ?? 1.3; sun.castShadow = sun.intensity > 0.05;
    fill.position.set(c[0] - sd.x * 40, 20, c[2] + 40); fill.target.position.set(...c); fill.intensity = Lg.fillI ?? 0.45;
    const bnd = S.bounds || 30, sc = sun.shadow.camera;
    sc.left = -bnd; sc.right = bnd; sc.top = bnd; sc.bottom = -bnd; sc.near = 1; sc.far = 160; sc.updateProjectionMatrix();
    sun.shadow.needsUpdate = true;
    const f = cur.fog || S.fog || [50, 200];
    scene.fog.near = f[0]; scene.fog.far = f[1];
    scene.fog.color.set(cur.fogColor || TL.fogColor || '#d6dde4');
    sky.visible = cur.sky ?? S.sky ?? true;
  }

  function updatePops(t) {
    for (const [, u] of POP) u.value = u.base || 0;
    for (const ev of pops) {
      if (ev.t0 > t) break;
      const targets = Array.isArray(ev.target) ? ev.target : [ev.target];
      const k = prog(t, ev.t0, ev.t1 ?? ev.t0 + 0.5, ev.ease || 'inOutSine');
      for (const [name, u] of POP) {
        if (!targets.some((tg) => name === tg || name.startsWith(tg + '.') || (tg === 'set' && activeSet && name.startsWith(activeSet.id + '.')))) continue;
        u.value = lerp(ev.from ?? u.value, ev.to ?? 1, k);
      }
    }
    // world spread sphere
    let sp = null; for (const s of spreads) if (s.t0 <= t) sp = s;
    if (sp) {
      const o = Rprecise(sp.origin, t);
      GLOBAL.spreadO.value.set(...o);
      GLOBAL.spreadR.value = lerp(sp.from ?? 0, sp.to ?? 30, prog(t, sp.t0, sp.t1, sp.ease || 'inOutSine'));
      GLOBAL.spreadF.value = sp.feather ?? 4;
    } else GLOBAL.spreadR.value = -1;
  }

  function updateProps(t) {
    for (const id in props) {
      const { spec: p, g } = props[id];
      const show = shown(p.show, t);
      g.visible = show;
      if (!show) continue;
      let pos = p.pos ? (p.pos.length === 2 ? [p.pos[0], 0, p.pos[1]] : p.pos.slice()) : [0, 0, 0];
      let rot = (p.rot || [0, 0, 0]).map(deg), sc = p.scale ?? 1;
      if (p.keys && p.keys.length) {
        const K = p.keys; let i = 0; while (i < K.length - 1 && t >= K[i + 1].t) i++;
        const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
        const u = a === b || t < a.t ? (t < a.t ? 0 : 1) : ease(b.ease || 'inOutCubic', (t - a.t) / Math.max(0.001, b.t - a.t));
        const ap = a.pos ?? pos, bp = b.pos ?? ap;
        pos = lerp3(Rprecise(ap, t), Rprecise(bp, t), u);
        if (a.rot || b.rot) rot = lerp3(a.rot || b.rot, b.rot || a.rot, u).map(deg);
        if (a.scale != null || b.scale != null) sc = lerp(a.scale ?? b.scale, b.scale ?? a.scale, u);
      }
      let at = null; for (const e of p.attach || []) if (t >= e.t0 && t < (e.t1 ?? 1e9)) at = e;
      if (at && chars[at.actor]) {
        const c = chars[at.actor], hand = c.hands[at.hand || 'R'];
        c.root.updateMatrixWorld(true);
        const off = at.offset || [0, -0.05, 0.05];
        hand.localToWorld(V.set(...off));
        g.position.copy(V);
        if (at.upright !== false) g.rotation.set(deg(at.tilt || 0), L1[at.actor].facing + deg(at.yaw || 0), 0);
        else { hand.getWorldQuaternion(g.quaternion); g.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(at.rot || [90, 0, 0]).map(deg)))); }
        g.scale.setScalar(sc * (at.scale ?? 1));
      } else {
        g.position.set(...pos); g.rotation.set(...rot); g.scale.setScalar(Math.max(1e-4, sc));
      }
      if (p.spin) g.rotation.y += deg(p.spin) * t;
      if (p.bob) g.position.y += p.bob * Math.sin(t * 2.2 + (p.pos?.[0] || 0));
      if (p._beam) p._beam.rotation.y = t * (p.beamSpeed ?? 9);
      if (p._arm && p.params?.open != null) p._arm.rotation.z = deg(p.params.open);
      if (p._arm && p.keys) { let ang = null; for (const k of p.keys) if (k.arm != null && k.t <= t) ang = k; const nx = p.keys.find((k) => k.arm != null && k.t > t);
        if (ang && nx) ang = lerp(ang.arm, nx.arm, ease(nx.ease || 'inOutCubic', (t - ang.t) / (nx.t - ang.t))); else if (ang) ang = ang.arm; else if (nx) ang = nx.arm;
        if (ang != null) p._arm.rotation.z = deg(ang); }
      if (g.userData.update) g.userData.update(t, p, { R: Rprecise, camera });
    }
  }

  function warpT(t) {
    if (!warp) return t;
    for (let i = 0; i < warp.length - 1; i++) { const [a0, b0] = warp[i], [a1, b1] = warp[i + 1]; if (t >= a0 && t <= a1) return lerp(b0, b1, (t - a0) / (a1 - a0)); }
    return t;
  }
  function updateFx(t) {
    for (const { f, m } of fxs) {
      const on = t >= f.t0 && t < f.t1; m.visible = on; if (!on) continue;
      const env = envelope(t, f.t0, f.t1, f.fadeIn ?? 0.05, f.fadeOut ?? 0.12) * (f.flicker ? 0.75 + 0.25 * noise1(t * 40, 3) : 1) * (f.pulse ? 0.7 + 0.3 * Math.sin(t * f.pulse * 6.283) : 1);
      if (f.type === 'zap' || f.type === 'cone') {
        const a = Rprecise(f.from, t), b = Rprecise(f.to, t);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * (f.type === 'cone' ? (f.lengthMul ?? 1) : 1);
        m.position.set(...a); m.lookAt(b[0], b[1], b[2]);
        if (f.type === 'zap') {
          const w = (f.width ?? 0.08) * (0.8 + 0.4 * noise1(t * 60, 1));
          m.userData.core.scale.set(w, w, L); m.userData.glow.scale.set(w * 3.5, w * 3.5, L);
          m.userData.core.material.uniforms.intensity.value = (f.intensity ?? 2.2) * env; m.userData.glow.material.uniforms.intensity.value = (f.intensity ?? 2.2) * 0.8 * env;
        } else { const r = Math.tan(deg(f.angle ?? 18)) * L; m.scale.set(r, r, L); m.material.uniforms.intensity.value = (f.intensity ?? 0.6) * env; }
      } else {
        m.position.set(...Rprecise(f.at, t)); m.quaternion.copy(camera.quaternion);
        const sz = (f.size ?? 1) * (f.grow ? lerp(f.grow[0], f.grow[1], prog(t, f.t0, f.t1, 'outCubic')) : 1);
        m.scale.set(sz, sz, sz); m.material.uniforms.intensity.value = (f.intensity ?? 1) * env;
      }
    }
    for (const B of bursts) updateBurst(B, t, Rprecise);
    for (const { L, l } of lights) {
      const on = shown(L.show, t); l.visible = on; if (!on) continue;
      l.position.set(...Rprecise(L.pos || L.from, t));
      if (l.target && (L.target || L.to)) { l.target.position.set(...Rprecise(L.target || L.to, t)); l.target.updateMatrixWorld(); }
      let I = L.intensity ?? (L.type === 'point' ? 20 : 60);
      if (L.keys) { let a = null, b = null; for (const k of L.keys) { if (k.t <= t) a = k; else if (!b) b = k; } I = a && b ? lerp(a.i, b.i, (t - a.t) / (b.t - a.t)) : (a || b).i; }
      if (L.flicker) I *= 0.85 + 0.15 * noise1(t * 7, 5);
      l.intensity = I;
    }
  }
  function tintAt(t) {
    let amt = 0, col = [1, 0, 0];
    for (const ti of tints) { const e = envelope(t, ti.t0, ti.t1, ti.fadeIn ?? 0.15, ti.fadeOut ?? 0.3) * (ti.amount ?? 0.4) * (ti.pulse ? 0.55 + 0.45 * Math.sin((t - ti.t0) * ti.pulse * 6.283) : 1); if (e > amt) { amt = e; col = ti.color; } }
    return { tintAmt: amt, tint: col };
  }
  function renderFrame(tOut, frameIndex = Math.round(tOut * fps)) {
    const t = warpT(tOut);
    setActiveSet(t);
    // pass 1: locomotion
    L1 = {};
    for (const id in actors) L1[id] = locomotion(actors[id], t, { point: (r) => Rapprox(r, t) });
    for (const id in actors) {
      const a = actors[id];
      const vis = shown(a.show, t);
      chars[id].root.visible = vis;
    }
    camApprox = cameraAt(t, Rapprox);
    // pass 2: poses
    const ctx = {
      point: (r) => Rapprox(r, t), exprAt, talkAmount,
      build: (id) => ({ L: chars[id].B.L, scale: chars[id].look.scale || 1, height: chars[id].height }),
    };
    for (const id in actors) chars[id].apply(evalActor(actors[id], t, ctx, L1[id]));
    scene.updateMatrixWorld(true);
    updateProps(t);
    updatePops(t);
    if (activeSet && activeSet.update) activeSet.update(t);
    updateFx(t);
    // camera (precise) + whip/motion blur from angular velocity
    const c = cameraAt(t, Rprecise);
    applyCamera(camera, c, W, H);
    const dt = 1 / fps;
    const cp = cameraAt(Math.max(0, t - dt), Rprecise);
    const f0 = new THREE.Vector3(...c.target).sub(new THREE.Vector3(...c.pos)).normalize();
    const f1 = new THREE.Vector3(...cp.target).sub(new THREE.Vector3(...cp.pos)).normalize();
    const camQ = camera.quaternion.clone().invert();
    const l0 = f0.clone().applyQuaternion(camQ), l1 = f1.clone().applyQuaternion(camQ);
    const fovR = deg(c.fov);
    let bx = (Math.atan2(l1.x, -l1.z) - Math.atan2(l0.x, -l0.z)) / (fovR * (W / H)), by = (Math.atan2(l1.y, -l1.z) - Math.atan2(l0.y, -l0.z)) / fovR;
    const same = activeShot(t) === activeShot(Math.max(0, t - dt));
    const mb = (TL.motionBlur ?? 0.6) * (same ? 1 : 0);
    let blur = [bx * mb, by * mb];
    { const m = Math.hypot(blur[0], blur[1]); const k = smoothB(0.02, 0.045, m); blur = blur.map((v) => v * k); if (k <= 0) blur = [0, 0]; }
    blur = blur.map((v) => clamp(v, -0.12, 0.12));
    let flash = 0, flashColor = [1, 1, 1];
    for (const fl of flashes) { const v = envelope(t, fl.t0, fl.t1, 0.02, (fl.t1 - fl.t0) * 0.85) * (fl.amount ?? 0.8); if (v > flash) { flash = v; flashColor = fl.color || [1, 1, 1]; } }
    post.render(scene, camera, { ...look, ...setLook, ...(activeShot(t)?.look || {}), seed: (frameIndex % 97) * 0.37, blur, flash, flashColor, ...tintAt(t) });
  }

  const post = new Post(renderer, W, H, { msaa: quality.msaa });
  window.ENGINE = { W, H, fps, duration, ready: true };
  window.renderFrame = (t) => { renderFrame(t); return true; };
  window.grab = (q = 0.92) => canvas.toDataURL('image/jpeg', q);
  window.renderAndGrab = (t, q = 0.92) => { renderFrame(t); return canvas.toDataURL('image/jpeg', q); };
  window.grabPNG = () => canvas.toDataURL('image/png');
}
main().catch((e) => { window.ENGINE = { error: String(e && e.stack || e) }; console.error(e); });
