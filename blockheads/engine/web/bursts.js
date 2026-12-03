// Deterministic particle bursts (instanced cubes): paint splashes, glass shards, jar explosions, sparkles.
import * as THREE from 'three';
import { installPop, popU } from './materials.js';
import { rng, clamp, smooth } from './util.js';

const RAINBOW = ['#ff1f3d', '#ff7b00', '#ffd400', '#2fd04a', '#1e8cff', '#7a3cff', '#ff4fb8', '#00d6c8'];

export function buildBurst(b, idx) {
  const n = b.count ?? 60, r = rng(1000 + idx * 7919 + (b.seed || 0));
  const group = b.id || `burst${idx}`;
  const geo = b.shape === 'shard' ? new THREE.TetrahedronGeometry(0.7) : new THREE.BoxGeometry(1, 1, 1);
  const m = b.emissive === false ? new THREE.MeshLambertMaterial({ color: '#ffffff' }) : new THREE.MeshBasicMaterial({ color: '#ffffff' });
  installPop(m, popU(group));
  const mesh = new THREE.InstancedMesh(geo, m, n);
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.visible = false;
  const cols = b.colors === 'rainbow' || !b.colors ? RAINBOW : Array.isArray(b.colors) ? b.colors : [b.colors];
  const dir = new THREE.Vector3(...(b.dir || [0, 1, 0])).normalize();
  const P = [];
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    // random direction mixed between dir and a random unit vector
    const u = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    const d = dir.clone().multiplyScalar(1 - (b.spread ?? 0.8)).add(u.multiplyScalar(b.spread ?? 0.8)).normalize();
    const sp = (b.speed ?? 8) * (1 - (b.speedVar ?? 0.5) * r());
    P.push({ v: d.multiplyScalar(sp), size: (b.size ?? 0.25) * (0.5 + r()), spin: new THREE.Vector3(r() * 12, r() * 12, r() * 12), delay: r() * (b.stagger ?? 0.06), life: (b.life ?? 1.6) * (0.7 + 0.5 * r()), off: new THREE.Vector3((r() - 0.5) * (b.radius ?? 0.2), (r() - 0.5) * (b.radius ?? 0.2), (r() - 0.5) * (b.radius ?? 0.2)) });
    c.set(cols[Math.floor(r() * cols.length)]); mesh.setColorAt(i, c);
  }
  mesh.instanceColor.needsUpdate = true;
  return { b, mesh, P, group };
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3();
export function updateBurst(B, t, R) {
  const b = B.b, tt = t - b.t0, maxLife = (b.life ?? 1.6) * 1.25 + (b.stagger ?? 0.06);
  if (tt < 0 || tt > maxLife || (b.show && t >= b.show)) { B.mesh.visible = false; return; }
  B.mesh.visible = true;
  const o = R(b.origin, t), g = b.gravity ?? -18, drag = b.drag ?? 0.6, floor = b.floor === undefined ? 0 : b.floor;
  B.P.forEach((p, i) => {
    const tau = Math.max(0, tt - p.delay);
    const k = drag > 0 ? (1 - Math.exp(-drag * tau)) / drag : tau;
    V.set(o[0] + p.off.x + p.v.x * k, o[1] + p.off.y + p.v.y * k + 0.5 * g * tau * tau, o[2] + p.off.z + p.v.z * k);
    if (floor !== null && V.y < floor + p.size * 0.5) V.y = floor + p.size * 0.5;
    const s = tau <= 0 ? 0 : p.size * (1 - smooth(p.life * 0.6, p.life, tau)) * clamp(tau * 20);
    E.set(p.spin.x * tau, p.spin.y * tau, p.spin.z * tau); Q.setFromEuler(E); S.set(s, s, s);
    M.compose(V, Q, S); B.mesh.setMatrixAt(i, M);
  });
  B.mesh.instanceMatrix.needsUpdate = true;
}
