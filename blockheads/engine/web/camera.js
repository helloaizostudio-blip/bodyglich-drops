// Shot / camera evaluation. All moves are pure functions of t.
import * as THREE from 'three';
import { clamp, lerp, lerp3, ease, deg, fbm1, smooth } from './util.js';

export const SHOT_TYPES = ['static', 'keys', 'dolly', 'crane', 'pan', 'tilt', 'pushIn', 'pullOut', 'orbit', 'whip', 'overShoulder', 'follow'];

// returns {pos:[3], target:[3], fov, roll, shift:[sx,sy]}
export function evalShot(s, t, R) {
  const D = Math.max(0.001, s.t1 - s.t0);
  const u = ease(s.ease || (s.type === 'whip' ? 'inOutQuart' : 'inOutSine'), (t - s.t0) / D);
  const fovA = s.fovFrom ?? s.fov ?? 40, fovB = s.fovTo ?? s.fov ?? 40;
  let out = { fov: lerp(fovA, fovB, u), roll: lerp(s.rollFrom ?? s.roll ?? 0, s.rollTo ?? s.roll ?? 0, u) };
  switch (s.type || 'static') {
    case 'static': out.pos = R(s.pos, t); out.target = R(s.target, t); break;
    case 'dolly': case 'crane':
      out.pos = lerp3(R(s.from, t), R(s.to, t), u);
      out.target = s.targetFrom ? lerp3(R(s.targetFrom, t), R(s.targetTo, t), u) : R(s.target, t);
      break;
    case 'pan': case 'tilt':
      out.pos = R(s.pos, t); out.target = lerp3(R(s.from, t), R(s.to, t), u); break;
    case 'whip': {
      out.pos = s.posTo ? lerp3(R(s.pos, t), R(s.posTo, t), u) : R(s.pos, t);
      const a = R(s.from, t), b = R(s.to, t);
      // rotate direction (not linear target lerp) so the swing is a real pan
      const p = out.pos;
      const da = new THREE.Vector3(a[0] - p[0], a[1] - p[1], a[2] - p[2]); const la = da.length(); da.normalize();
      const db = new THREE.Vector3(b[0] - p[0], b[1] - p[1], b[2] - p[2]); const lb = db.length(); db.normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(da, db);
      const qi = new THREE.Quaternion().slerp(q, u);
      const d = da.clone().applyQuaternion(qi).multiplyScalar(lerp(la, lb, u));
      out.target = [p[0] + d.x, p[1] + d.y, p[2] + d.z];
      break;
    }
    case 'pushIn': case 'pullOut': {
      const tgt = R(s.target || (s.actor + '.' + (s.part || 'face')), t);
      const f = R.facing(s.actor, t) + deg(s.yaw || 0);
      const pitch = deg(s.pitch ?? 5);
      const dist = lerp(s.from ?? 8, s.to ?? 3, u);
      out.pos = [tgt[0] + Math.sin(f) * Math.cos(pitch) * dist, tgt[1] + Math.sin(pitch) * dist, tgt[2] + Math.cos(f) * Math.cos(pitch) * dist];
      const off = s.aim || [0, 0, 0];
      out.target = [tgt[0] + off[0], tgt[1] + off[1], tgt[2] + off[2]];
      break;
    }
    case 'orbit': {
      const c = R(s.target, t);
      const base = s.actor ? R.facing(s.actor, t) : 0;
      const a = base + deg(lerp(s.from ?? 0, s.to ?? 90, u));
      const rad = lerp(s.radiusFrom ?? s.radius ?? 8, s.radiusTo ?? s.radius ?? 8, u);
      const h = lerp(s.heightFrom ?? s.height ?? 1, s.heightTo ?? s.height ?? 1, u);
      out.pos = [c[0] + Math.sin(a) * rad, c[1] + h, c[2] + Math.cos(a) * rad];
      out.target = c;
      break;
    }
    case 'overShoulder': {
      const A = R(s.actor + '.head', t), B = R(s.look + '.face', t);
      const dx = A[0] - B[0], dz = A[2] - B[2], L = Math.hypot(dx, dz) || 1;
      const bx = dx / L, bz = dz / L; // from look -> actor (behind actor)
      const side = s.side === 'L' ? -1 : 1;
      const back = lerp(s.distFrom ?? s.dist ?? 5, s.distTo ?? s.dist ?? 5, u), so = s.offset ?? 2.2;
      out.pos = [A[0] + bx * back - bz * so * side, A[1] + (s.height ?? 0.8), A[2] + bz * back + bx * so * side];
      out.target = [B[0], B[1] + (s.aimY ?? 0), B[2]];
      break;
    }
    case 'follow': {
      const a = R(s.actor + '.feet', t);
      const f = s.local ? R.facing(s.actor, t) : 0;
      const o = s.offset || [0, 4, 10];
      const c = Math.cos(f), sn = Math.sin(f);
      out.pos = [a[0] + o[0] * c + o[2] * sn, a[1] + o[1], a[2] - o[0] * sn + o[2] * c];
      const lo = s.look || [0, 3, 0];
      out.target = [a[0] + lo[0], a[1] + lo[1], a[2] + lo[2]];
      break;
    }
    case 'keys': default: {
      const K = s.keys || [];
      if (!K.length) { out.pos = [0, 5, 20]; out.target = [0, 3, 0]; break; }
      const kt = (k) => (k.t ?? s.t0);
      let i = 0; while (i < K.length - 1 && t >= kt(K[i + 1])) i++;
      const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
      const uu = a === b ? 1 : ease(b.ease || s.ease || 'inOutCubic', (t - kt(a)) / Math.max(0.001, kt(b) - kt(a)));
      out.pos = lerp3(R(a.pos, t), R(b.pos ?? a.pos, t), uu);
      out.target = lerp3(R(a.target, t), R(b.target ?? a.target, t), uu);
      out.fov = lerp(a.fov ?? s.fov ?? 40, b.fov ?? a.fov ?? s.fov ?? 40, uu);
      out.roll = lerp(a.roll ?? s.roll ?? 0, b.roll ?? a.roll ?? s.roll ?? 0, uu);
    }
  }
  out.shift = s.shift || [0, 0];
  // handheld shake
  const sh = s.shake === true ? { amp: 0.05 } : s.shake;
  if (sh) addShake(out, t, sh.amp ?? 0.05, sh.freq ?? 0.7, s.t0);
  return out;
}

export function addShake(out, t, amp, freq, seed = 0) {
  const k = 1.0;
  out.pos = [out.pos[0] + amp * fbm1(t * freq * 3, 1 + seed) * k, out.pos[1] + amp * fbm1(t * freq * 3, 2 + seed) * k, out.pos[2] + amp * 0.5 * fbm1(t * freq * 3, 3 + seed)];
  out.target = [out.target[0] + amp * 1.6 * fbm1(t * freq * 2.2, 4 + seed), out.target[1] + amp * 1.6 * fbm1(t * freq * 2.2, 5 + seed), out.target[2]];
  out.roll += amp * 6 * fbm1(t * freq * 1.5, 6 + seed);
}

export function applyCamera(cam, c, W, H) {
  cam.fov = c.fov; cam.position.set(...c.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(new THREE.Vector3(...c.target));
  if (c.roll) cam.rotateZ(deg(c.roll));
  if (c.shift && (c.shift[0] || c.shift[1])) cam.setViewOffset(W, H, -c.shift[0] * W, c.shift[1] * H, W, H); else cam.clearViewOffset();
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}
