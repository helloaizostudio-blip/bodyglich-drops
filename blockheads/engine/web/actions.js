// Pure-function actor evaluation: (actor spec, t) -> position/facing/pose/face. Deterministic.
import { clamp, lerp, smooth, deg, lerpAngle, ease, envelope, rng, hashStr, noise1, fbm1 } from './util.js';

export const ACTIONS = ['crouch', 'tremble', 'walk', 'run', 'turn', 'place', 'lookAt', 'point', 'wave', 'gesture', 'jump', 'sit', 'fall', 'flinch', 'hold', 'nod', 'shake', 'idle'];
export const GESTURES = ['explain', 'shrug', 'cheer', 'handsUp', 'crossArms', 'hips', 'facepalm', 'recoil', 'think', 'cover', 'beckon', 'stop', 'lookHands', 'fists', 'armsBehind'];

const v3 = (p) => (p.length === 2 ? [p[0], 0, p[1]] : [p[0], p[1], p[2]]);

export function prepActor(a, duration) {
  a.pos = v3(a.pos || [0, 0]);
  a.facingRad = deg(a.facing || 0);
  a.actions = (a.actions || []).map((x) => ({ ...x, t0: x.t0 ?? x.t ?? 0, t1: x.t1 ?? (x.t0 ?? x.t ?? 0) })).sort((x, y) => x.t0 - y.t0);
  // blink schedule
  const r = rng(hashStr(a.id) + 11);
  a.blinks = []; let bt = 0.4 + r() * 1.5;
  while (bt < duration + 5) { a.blinks.push(bt); bt += 2.0 + r() * 2.8; if (r() < 0.15) { a.blinks.push(bt - 1.7); } }
  a.blinks.sort((x, y) => x - y);
  a.phase = r() * 10;
  return a;
}

// ---------- pass 1: position + facing (locomotion) ----------
function pathOf(start, act) {
  const pts = [start, ...(act.path ? act.path.map(v3) : [v3(act.to)])];
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); seg.push(d); L += d; }
  return { pts, seg, L };
}
function along(P, s) {
  let acc = 0;
  for (let i = 0; i < P.seg.length; i++) {
    if (s <= acc + P.seg[i] || i === P.seg.length - 1) {
      const u = P.seg[i] > 0 ? clamp((s - acc) / P.seg[i]) : 1;
      const a = P.pts[i], b = P.pts[i + 1];
      return { p: [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)], dir: Math.atan2(b[0] - a[0], b[2] - a[2]) };
    }
    acc += P.seg[i];
  }
  return { p: P.pts[P.pts.length - 1], dir: 0 };
}
// trapezoid velocity profile -> distance travelled
function trap(u, D, L, ramp) {
  const r = Math.min(ramp, D / 3), v = L / (D - r);
  if (u <= 0) return { s: 0, v: 0, vmax: v };
  if (u >= D) return { s: L, v: 0, vmax: v };
  if (u < r) return { s: (v * u * u) / (2 * r), v: (v * u) / r, vmax: v };
  if (u < D - r) return { s: v * (r / 2 + (u - r)), v, vmax: v };
  return { s: L - (v * (D - u) * (D - u)) / (2 * r), v: (v * (D - u)) / r, vmax: v };
}

export function locomotion(a, t, ctx) {
  let pos = a.pos.slice(), facing = a.facingRad, loco = null;
  for (const act of a.actions) {
    if (act.t0 > t) break;
    if (act.type === 'place') { if (act.pos) pos = v3(act.pos); if (act.facing != null) facing = deg(act.facing); continue; }
    if (act.type === 'walk' || act.type === 'run') {
      const P = pathOf(pos, act), D = act.t1 - act.t0;
      const tr = trap(Math.min(t, act.t1) - act.t0, D, P.L, act.type === 'run' ? 0.3 : 0.35);
      const at = along(P, tr.s);
      const dir = along(P, Math.min(P.L, tr.s + 0.6)).dir;
      const f0 = facing;
      facing = lerpAngle(f0, dir, smooth(act.t0, act.t0 + 0.3, t));
      if (t >= act.t1) { pos = P.pts[P.pts.length - 1].slice(); facing = act.face != null ? deg(act.face) : along(P, P.L).dir; continue; }
      pos = at.p;
      loco = { type: act.type, dist: tr.s, speed: tr.v / Math.max(0.001, tr.vmax), scale: a._scale || 1 };
      continue;
    }
    if (act.type === 'turn') {
      let target = act.to != null && typeof act.to === 'number' ? deg(act.to) : null;
      if (target == null) { const tp = ctx.point(act.target ?? act.to, t, a.id); if (tp) target = Math.atan2(tp[0] - pos[0], tp[2] - pos[2]); }
      if (target != null) facing = lerpAngle(facing, target, ease(act.ease || 'inOutSine', (t - act.t0) / Math.max(0.001, act.t1 - act.t0)));
    }
  }
  return { pos, facing, loco };
}

// ---------- pass 2: pose ----------
const arm = (fwd = 0, out = 0.07, twist = 0) => ({ fwd, out, twist });
const blendA = (a, b, w) => { a.fwd = lerp(a.fwd, b.fwd, w); a.out = lerp(a.out, b.out, w); a.twist = lerp(a.twist || 0, b.twist || 0, w); };
const SET = (p, k, v, w) => { p[k] = lerp(p[k] || 0, v, w); };

export function evalActor(a, t, ctx, L1) {
  const { pos, facing, loco } = L1;
  const B = ctx.build(a.id); // {L, scale, height}
  const p = { x: pos[0], y: pos[1], z: pos[2], facing, hipY: 0, tiltX: 0, tiltZ: 0, torsoX: 0, torsoY: 0, torsoZ: 0, headX: 0, headY: 0, headZ: 0,
    armL: arm(), armR: arm(), legL: { fwd: 0, out: 0.0 }, legR: { fwd: 0, out: 0.0 }, grounded: true };
  const ph = a.phase;
  // idle breathing
  const br = Math.sin((t + ph) * 2 * Math.PI * 0.28);
  p.torsoX += 0.015 * br; p.headX -= 0.012 * br; p.armL.out += 0.025 * (br + 1); p.armR.out += 0.025 * (br + 1);
  p.hipY += 0.012 * br; p.headY += 0.06 * fbm1(t * 0.25 + ph, 3); p.headZ += 0.03 * fbm1(t * 0.2 + ph, 9);
  if (a.idle === 'nervous') { p.headY += 0.12 * noise1(t * 1.3 + ph); p.armL.fwd += 0.15; p.armR.fwd += 0.15; p.torsoX += 0.05; }
  if (a.idle === 'proud') { p.torsoX -= 0.06; p.headX -= 0.08; }
  // locomotion cycle
  if (loco && loco.speed > 0.001) {
    const run = loco.type === 'run';
    const stride = (run ? 3.4 : 2.4) * loco.scale;
    const phase = (loco.dist / stride) * 2 * Math.PI;
    const w = clamp(loco.speed * 1.5);
    const la = (run ? 0.95 : 0.55) * w, aa = (run ? 1.0 : 0.5) * w;
    p.legL.fwd = la * Math.sin(phase); p.legR.fwd = -la * Math.sin(phase);
    p.armL.fwd = -aa * Math.sin(phase) + (run ? 0.35 * w : 0); p.armR.fwd = aa * Math.sin(phase) + (run ? 0.35 * w : 0);
    if (run) { p.armL.out += 0.1; p.armR.out += 0.1; }
    p.torsoX += (run ? 0.28 : 0.06) * w; p.headX -= (run ? 0.18 : 0.03) * w;
    p.torsoY += 0.1 * w * Math.sin(phase); p.headY -= 0.08 * w * Math.sin(phase);
    p.hipY += (run ? 0.12 : 0.05) * w * Math.abs(Math.cos(phase)) * (run ? 1 : 0.6); // bounce (feet still planted by ground clamp)
  }
  // talk gestures
  const talk = ctx.talkAmount(a.id, t);
  if (talk.active > 0 && a.talkGesture !== 0) {
    const g = (a.talkGesture ?? 0.7) * talk.active;
    p.headX += 0.06 * g * (talk.mouth - 0.4); p.headY += 0.07 * g * noise1(t * 1.1 + ph, 5);
    p.armR.fwd += g * (0.35 + 0.25 * noise1(t * 1.7 + ph, 2)); p.armR.out += g * 0.12;
    p.armL.fwd += g * (0.12 + 0.12 * noise1(t * 1.3 + ph, 8));
  }
  // layered actions
  for (const act of a.actions) {
    if (act.t0 > t) break;
    const D = Math.max(0.001, act.t1 - act.t0), u = (t - act.t0) / D;
    const fade = Math.min(act.fade ?? 0.22, D / 3);
    const hold = ['sit', 'fall'].includes(act.type) && act.stay;
    const w = hold && t > act.t1 ? 1 : envelope(t, act.t0, act.t1, fade, fade);
    if (w <= 0) continue;
    applyAction(p, act, w, t, u, D, ctx, a, B);
  }
  // ground clamp: lowest foot touches the floor
  if (p.grounded) {
    const th = Math.min(Math.abs(p.legL.fwd), Math.abs(p.legR.fwd));
    p.hipY -= B.L * (1 - Math.cos(th));
  }
  // face
  p.face = faceState(a, t, ctx, talk, p);
  return p;
}

function localDir(p, tp, B) {
  // direction from character chest to target in character-local frame
  const cx = p.x, cy = p.y + B.height * 0.62, cz = p.z;
  const dx = tp[0] - cx, dy = tp[1] - cy, dz = tp[2] - cz;
  const c = Math.cos(-p.facing), s = Math.sin(-p.facing);
  const lx = dx * c + dz * s, lz = -dx * s + dz * c;
  return { yaw: Math.atan2(lx, lz), pitch: Math.atan2(dy, Math.hypot(lx, lz)) };
}

function applyAction(p, act, w, t, u, D, ctx, a, B) {
  const side = act.hand || 'R', A = 'arm' + side, O = side === 'R' ? 'armL' : 'armR', sgn = side === 'L' ? 1 : -1;
  switch (act.type) {
    case 'lookAt': {
      const tp = ctx.point(act.target, t, a.id); if (!tp) break;
      const d = localDir(p, tp, B);
      const yaw = clamp(d.yaw, -1.3, 1.3), pitch = clamp(d.pitch, -0.6, 0.6);
      SET(p, 'headY', yaw * 0.7, w); SET(p, 'torsoY', yaw * 0.3, w); SET(p, 'headX', -pitch * 0.85, w);
      p._gaze = { x: clamp(-yaw * 1.2) * w, y: clamp(-pitch * 1.5, -1, 1) * w };
      break;
    }
    case 'point': {
      const tp = act.target ? ctx.point(act.target, t, a.id) : null;
      const d = tp ? localDir(p, tp, B) : { yaw: 0, pitch: 0.1 };
      const yaw = clamp(d.yaw, -1.2, 1.2);
      blendA(p[A], { fwd: Math.PI / 2 + clamp(d.pitch, -0.6, 0.9), out: side === 'L' ? yaw : -yaw, twist: 0 }, w);
      SET(p, 'headY', clamp(d.yaw, -1, 1) * 0.6, w); SET(p, 'torsoY', yaw * 0.25, w);
      break;
    }
    case 'wave': {
      const osc = Math.sin((t - act.t0) * 2 * Math.PI * 2.2);
      blendA(p[A], { fwd: 0.25, out: 2.55 + 0.32 * osc, twist: 0 }, w);
      SET(p, 'torsoZ', sgn * -0.05, w); SET(p, 'headZ', sgn * 0.08, w);
      break;
    }
    case 'hold': {
      const P = { low: [0.45, 0.05], front: [1.25, 0.0], up: [2.75, -0.15], offer: [1.4, -0.25], chest: [1.0, -0.45], show: [2.05, -0.25] }[act.pose || 'front'] || [1.2, 0];
      const bob = act.pose === 'up' ? 0.06 * Math.sin(t * 5) : 0;
      blendA(p[A], { fwd: P[0] + bob, out: P[1], twist: 0 }, w);
      break;
    }
    case 'jump': {
      const h = act.height ?? 1.6;
      let y = 0, crouch = 0;
      if (u < 0.22) crouch = smooth(0, 0.22, u);
      else if (u < 0.82) { const k = (u - 0.22) / 0.6; y = h * 4 * k * (1 - k); crouch = 1 - smooth(0.22, 0.32, u); }
      else crouch = 1 - smooth(0.82, 1, u);
      p.y += y; p.hipY -= 0.45 * crouch * w;
      p.legL.fwd += 0.5 * crouch * w; p.legR.fwd += 0.5 * crouch * w; // knees-ish
      p.torsoX += 0.35 * crouch * w;
      const air = y > 0 ? 1 : 0;
      blendA(p.armL, { fwd: air ? 2.6 : -0.5 * crouch, out: 0.4, twist: 0 }, w * (air ? 1 : crouch));
      blendA(p.armR, { fwd: air ? 2.6 : -0.5 * crouch, out: 0.4, twist: 0 }, w * (air ? 1 : crouch));
      if (air) { p.legL.fwd = lerp(p.legL.fwd, 0.35, w); p.legR.fwd = lerp(p.legR.fwd, -0.15, w); }
      p.grounded = y <= 0;
      break;
    }
    case 'sit': {
      const seat = (act.seatY ?? 1.4) / (B.scale || 1);
      const k = ease('inOutCubic', clamp((t - act.t0) / Math.min(0.6, D / 2)));
      p.hipY = lerp(p.hipY, seat - B.L, k * w);
      p.legL.fwd = lerp(p.legL.fwd, Math.PI / 2, k * w); p.legR.fwd = lerp(p.legR.fwd, Math.PI / 2, k * w);
      p.torsoX = lerp(p.torsoX, -0.05, k * w);
      blendA(p.armL, { fwd: 0.5, out: 0.12 }, k * w * 0.7); blendA(p.armR, { fwd: 0.5, out: 0.12 }, k * w * 0.7);
      p.grounded = false;
      break;
    }
    case 'fall': {
      const dir = act.dir === 'forward' ? 1 : -1;
      const down = ease('outBounce', clamp(u / 0.45));
      const up = act.getUp ? smooth(0.75, 1, u) : 0;
      const k = down * (1 - up);
      p.tiltX = dir * (Math.PI / 2) * k; p.y += 0.5 * k;
      blendA(p.armL, { fwd: dir > 0 ? 2.8 : 0.4, out: 1.3 }, k); blendA(p.armR, { fwd: dir > 0 ? 2.8 : 0.4, out: 1.3 }, k);
      p.legL.fwd += 0.25 * k; p.legR.fwd -= 0.1 * k; p.headX -= 0.25 * k * dir;
      p.grounded = k < 0.05;
      break;
    }
    case 'flinch': {
      const e = (t - act.t0) < 0.08 ? smooth(0, 0.08, t - act.t0) : 1;
      const k = w * e;
      SET(p, 'torsoX', -0.32, k); SET(p, 'headX', -0.25, k); p.hipY -= 0.18 * k;
      blendA(p.armL, { fwd: 1.9, out: -0.35, twist: 0 }, k); blendA(p.armR, { fwd: 1.9, out: -0.35, twist: 0 }, k);
      p.z -= 0; p.headY += 0.1 * k * Math.sin(t * 40) * (1 - u);
      break;
    }
    case 'crouch': {
      const k = w * ease('inOutCubic', clamp((t - act.t0) / 0.4));
      p.legL.fwd = lerp(p.legL.fwd, act.depth ?? 1.0, k); p.legR.fwd = lerp(p.legR.fwd, (act.depth ?? 1.0) * 0.8, k);
      SET(p, 'torsoX', 0.55, k); SET(p, 'headX', -0.35, k);
      break;
    }
    case 'tremble': { const a = (act.amount ?? 1) * w; p.headY += 0.05 * a * Math.sin(t * 47); p.headZ += 0.04 * a * Math.sin(t * 39); p.torsoZ += 0.02 * a * Math.sin(t * 43); break; }
    case 'nod': { p.headX += 0.22 * w * Math.sin((t - act.t0) * 2 * Math.PI * 2); break; }
    case 'shake': { p.headY += 0.35 * w * Math.sin((t - act.t0) * 2 * Math.PI * 2.5); break; }
    case 'gesture': gesture(p, act, w, t, u, sgn, A, O); break;
    default: break;
  }
}

function gesture(p, act, w, t, u, sgn, A, O) {
  const s = act.style || 'explain', tt = t - act.t0;
  switch (s) {
    case 'explain': blendA(p[A], { fwd: 1.0 + 0.25 * Math.sin(tt * 6), out: -0.15 + 0.1 * Math.sin(tt * 4) }, w); break;
    case 'shrug': blendA(p.armL, { fwd: 0.6, out: 0.7 }, w); blendA(p.armR, { fwd: 0.6, out: 0.7 }, w); SET(p, 'headZ', 0.18, w); p.hipY += 0.05 * w; break;
    case 'cheer': {
      const b = 0.15 * Math.sin(tt * 10);
      blendA(p.armL, { fwd: 0.2, out: 2.75 + b }, w); blendA(p.armR, { fwd: 0.2, out: 2.75 - b }, w); SET(p, 'headX', -0.2, w); break;
    }
    case 'handsUp': blendA(p.armL, { fwd: 0.2, out: 2.6 }, w); blendA(p.armR, { fwd: 0.2, out: 2.6 }, w); SET(p, 'torsoX', -0.08, w); break;
    case 'crossArms': blendA(p.armL, { fwd: 1.45, out: -0.9 }, w); blendA(p.armR, { fwd: 1.3, out: -0.9 }, w); SET(p, 'torsoX', -0.05, w); break;
    case 'hips': blendA(p.armL, { fwd: -0.15, out: 0.75, twist: 0.4 }, w); blendA(p.armR, { fwd: -0.15, out: 0.75, twist: 0.4 }, w); break;
    case 'facepalm': blendA(p[A], { fwd: 2.4, out: -0.55 }, w); SET(p, 'headX', 0.3, w); break;
    case 'recoil': {
      const k = w * (tt < 0.1 ? smooth(0, 0.1, tt) : 1);
      SET(p, 'torsoX', -0.3, k); SET(p, 'headX', -0.2, k);
      blendA(p.armL, { fwd: 0.9, out: 1.1 }, k); blendA(p.armR, { fwd: 0.9, out: 1.1 }, k); p.hipY += 0.12 * k * Math.max(0, 1 - tt * 3);
      break;
    }
    case 'think': blendA(p[A], { fwd: 2.2, out: -0.6 }, w); SET(p, 'headZ', 0.12, w); SET(p, 'headX', -0.1, w); break;
    case 'cover': blendA(p.armL, { fwd: 2.35, out: -0.42 }, w); blendA(p.armR, { fwd: 2.35, out: -0.42 }, w); break;
    case 'beckon': blendA(p[A], { fwd: 1.3 + 0.35 * Math.sin(tt * 9), out: -0.1 }, w); break;
    case 'stop': blendA(p[A], { fwd: 1.6, out: 0.0, twist: 0 }, w); SET(p, 'torsoX', -0.05, w); break;
    case 'lookHands': blendA(p.armL, { fwd: 1.25, out: -0.28 }, w); blendA(p.armR, { fwd: 1.25, out: -0.28 }, w); SET(p, 'headX', 0.45, w); SET(p, 'torsoX', 0.08, w); break;
    case 'fists': blendA(p.armL, { fwd: 0.25, out: 0.25 }, w); blendA(p.armR, { fwd: 0.25, out: 0.25 }, w); SET(p, 'torsoX', 0.1, w); SET(p, 'headX', 0.08, w); break;
    case 'armsBehind': blendA(p.armL, { fwd: -0.45, out: -0.1 }, w); blendA(p.armR, { fwd: -0.45, out: -0.1 }, w); SET(p, 'torsoX', -0.06, w); break;
  }
}

function faceState(a, t, ctx, talk, p) {
  let expr = ctx.exprAt(a.id, t) || a.expr || 'neutral';
  let blink = 0;
  if (!['shocked', 'scared', 'laugh'].includes(expr)) for (const b of a.blinks) { if (b > t + 0.2) break; const d = Math.abs(t - b); if (d < 0.09) blink = Math.max(blink, 1 - d / 0.09); }
  const g = p._gaze || { x: 0, y: 0 };
  return { expr, blink, mouth: talk.mouth * talk.active, gx: g.x, gy: g.y, tearT: (t * 0.9) % 1 };
}

// mouth openness from talk events: procedural syllables or an amplitude array
export function talkValue(ev, t) {
  const tt = t - ev.t0;
  if (ev.amp && ev.amp.length) {
    const fps = ev.ampFps || 30; const i = Math.floor(tt * fps);
    const v = ev.amp[clamp(i, 0, ev.amp.length - 1)] || 0;
    const mx = ev._ampMax || (ev._ampMax = Math.max(1e-6, ...ev.amp));
    return clamp((v / mx) * 1.2);
  }
  const rate = ev.rate || 7.5;
  const syl = 0.5 + 0.5 * Math.sin(tt * rate * Math.PI * 2 * (1 + 0.15 * noise1(tt * 1.7, 4)));
  const gap = smooth(-0.35, 0.1, noise1(tt * 2.2, 13)); // pauses between words
  return clamp(Math.pow(syl, 0.8) * gap * (0.75 + 0.25 * noise1(tt * 5, 21)));
}
