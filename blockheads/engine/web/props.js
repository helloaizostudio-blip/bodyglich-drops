// Prop builders. Each returns a THREE.Group whose origin is the grip / floor point.
import * as THREE from 'three';
import { builder, textTexture } from './build.js';
import { mat } from './materials.js';

export const PROP_TYPES = ['flower', 'balloon', 'crayonBox', 'crayon', 'paintCan', 'paintBrush', 'rainbow', 'siren', 'van', 'barrier', 'cone',
  'sign', 'megaphone', 'ball', 'autoRickshaw', 'book', 'bucket', 'kite'];

export function buildProp(type, id, P = {}) {
  const g = new THREE.Group(); g.name = id;
  const b = builder(g, id);
  const f = BUILDERS[type];
  if (!f) throw new Error('unknown prop type ' + type);
  f(b, P, g, id);
  return g;
}

const RAINBOW = ['#e8202a', '#f57f17', '#fbd113', '#2bb24c', '#1e7be0', '#6a2bc9'];

const BUILDERS = {
  flower(b, P) {
    const petal = P.color || '#ef1a2d';
    b.box(0.09, 1.2, 0.09, '#2f9a3a', 0, 0.25, 0);
    b.box(0.32, 0.08, 0.16, '#38b048', 0.14, 0.15, 0, { rz: 0.5 });
    b.box(0.28, 0.08, 0.15, '#38b048', -0.12, 0.4, 0, { rz: -0.5 });
    const head = b.sub('head', 0, 0.9, 0);
    head.box(0.22, 0.22, 0.22, P.center || '#ffd21a', 0, 0, 0.02, { emissive: '#3a2a00' });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const m = head.box(0.26, 0.2, 0.1, petal, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, { emissive: '#300005', ei: 1 });
      m.rotation.z = a;
    }
  },
  balloon(b, P) {
    const c = P.color || '#e8202a';
    const s = b.mesh(new THREE.IcosahedronGeometry(0.75, 1), c, 0, 3.2, 0, { flat: true });
    s.scale.set(1, 1.18, 1);
    b.box(0.18, 0.16, 0.18, c, 0, 2.35, 0);
    b.box(0.03, 2.3, 0.03, '#eeeeee', 0, 1.15, 0, { cast: false });
  },
  crayon(b, P) { crayon(b, P.color || '#1e7be0', 0, 0, 0); },
  crayonBox(b, P) {
    b.block(1.3, 0.9, 0.45, P.color || '#f5c518', 0, 0, 0);
    b.box(1.32, 0.35, 0.47, '#2bb24c', 0, 0.45, 0);
    RAINBOW.concat(['#ff5fa2', '#8b5a2b']).forEach((c, i) => crayon(b, c, -0.52 + i * 0.15, 0.55 + (i % 2) * 0.1, 0.0));
  },
  paintCan(b, P) {
    const c = P.color || '#1e7be0';
    b.mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.2, 10), '#b8bcc4', 0, 0.6, 0);
    b.mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.6, 10), c, 0, 0.6, 0);
    b.mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), c, 0, 1.22, 0);
    b.box(0.16, 0.35, 0.06, c, 0.3, 1.0, 0.53);
    b.box(0.12, 0.2, 0.05, c, -0.2, 0.95, 0.53);
    b.mesh(new THREE.TorusGeometry(0.4, 0.03, 4, 12, Math.PI), '#888', 0, 1.25, 0, { ry: 0 });
  },
  paintBrush(b, P) {
    b.box(0.12, 1.0, 0.12, '#c08a4a', 0, 0, 0);
    b.box(0.2, 0.2, 0.16, '#bbbbbb', 0, 0.58, 0);
    b.box(0.22, 0.3, 0.14, P.color || '#e8202a', 0, 0.82, 0);
  },
  rainbow(b, P) {
    const R = P.radius || 6, w = P.band || 0.55;
    RAINBOW.forEach((c, i) => {
      const m = b.mesh(new THREE.TorusGeometry(R - i * w, w * 0.52, 4, 40, Math.PI), c, 0, 0, 0, { emissive: c, ei: 0.25, cast: false });
      m.scale.z = 0.8;
    });
    for (const sx of [-1, 1]) {
      const cx = sx * (R - (RAINBOW.length * w) / 2);
      b.box(3.4, 1.4, 1.6, '#ffffff', cx, 0.4, 0); b.box(2.2, 1.2, 1.4, '#ffffff', cx + sx * 0.8, 1.1, 0.1); b.box(1.8, 1.0, 1.3, '#ffffff', cx - sx * 1.0, 0.9, -0.1);
    }
  },
  siren(b, P, g) {
    const h = P.height ?? 6;
    b.block(0.35, h, 0.35, '#5c5f66', 0, 0, 0);
    b.block(1.0, 0.25, 1.0, '#33363b', 0, h, 0);
    const lamp = b.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 8), P.color || '#ff1a1a', 0, h + 0.6, 0, { emissive: P.color || '#ff1a1a', ei: 1.6 });
    lamp.name = 'lamp';
    b.box(1.2, 0.08, 0.2, '#ffe0e0', 0, h + 0.6, 0.0, { emissive: '#ff6060', ei: 2, cast: false }).name = 'beam';
    b.mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 8), '#222', 0, h + 1.0, 0);
  },
  van(b, P) {
    const c = P.color || '#9a9da3';
    b.block(4.2, 3.0, 9.0, c, 0, 0.8, 0);
    b.block(4.0, 1.4, 2.2, '#2b2e33', 0, 2.4, 3.5); // windshield
    b.box(4.25, 0.5, 9.05, '#4a4d53', 0, 1.6, 0); // stripe
    for (const [x, z] of [[-1.9, 2.8], [1.9, 2.8], [-1.9, -2.8], [1.9, -2.8]]) b.mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.6, 10), '#151515', x, 0.8, z, { rz: Math.PI / 2 }).rotation.z = Math.PI / 2;
    b.block(2.4, 0.4, 0.8, '#222', 0, 3.8, 1.5);
    b.box(0.9, 0.35, 0.7, '#ff1a1a', -0.6, 4.35, 1.5, { emissive: '#ff1a1a', ei: 1.4 });
    b.box(0.9, 0.35, 0.7, '#1a4dff', 0.6, 4.35, 1.5, { emissive: '#1a4dff', ei: 1.4 });
    const t = textTexture('COLOUR CONTROL', { w: 512, h: 96, bg: '#d9dbe0', fg: '#1a1a1a' });
    for (const sx of [-1, 1]) { const m = b.box(0.05, 0.8, 5.0, '#ffffff', sx * 2.13, 2.3, -1.2, { map: t, cast: false }); m.rotation.y = sx > 0 ? 0 : Math.PI; }
  },
  barrier(b, P) {
    const L = P.length || 8;
    b.block(0.8, 2.2, 0.8, '#55585e', 0, 0, 0);
    const arm = b.sub('arm', 0, 1.9, 0);
    for (let i = 0; i < 8; i++) arm.box(L / 8, 0.32, 0.25, i % 2 ? '#e8e8e8' : '#d61f1f', 0.4 + (i + 0.5) * (L / 8), 0, 0);
  },
  cone(b) {
    b.block(1.0, 0.12, 1.0, '#222', 0, 0, 0);
    b.mesh(new THREE.ConeGeometry(0.42, 1.3, 6), '#ff6a13', 0, 0.75, 0);
    b.mesh(new THREE.CylinderGeometry(0.27, 0.32, 0.22, 6), '#ffffff', 0, 0.75, 0);
  },
  sign(b, P) {
    const h = P.height ?? 4.5, w = P.width || 3.6, hh = P.boardH || 2.0;
    b.block(0.22, h, 0.22, '#55585e', 0, 0, 0);
    const t = textTexture(P.text || ['NO', 'COLOURS'], { w: 512, h: Math.round((512 * hh) / w), bg: P.bg || '#e6e6e6', fg: P.fg || '#c01818', border: P.fg || '#c01818' });
    b.box(w, hh, 0.12, '#ffffff', 0, h - hh / 2 + 0.2, 0.15, { map: t });
  },
  megaphone(b) {
    const m = b.mesh(new THREE.CylinderGeometry(0.35, 0.12, 0.8, 8, 1, true), '#d9d9d9', 0, 0.2, 0.35, {});
    m.rotation.x = Math.PI / 2; m.material.side = THREE.DoubleSide;
    b.box(0.12, 0.35, 0.12, '#333', 0, 0, 0);
  },
  ball(b, P) { b.mesh(new THREE.IcosahedronGeometry(0.45, 1), P.color || '#ff3b3b', 0, 0.45, 0, { flat: true }); },
  book(b, P) { b.block(0.9, 0.18, 1.2, P.color || '#1e7be0', 0, 0, 0); b.block(0.84, 0.14, 1.12, '#f4f1e6', 0.04, 0.02, 0); },
  bucket(b, P) { b.mesh(new THREE.CylinderGeometry(0.6, 0.45, 1.0, 10), P.color || '#2bb24c', 0, 0.5, 0); },
  kite(b, P) {
    const k = b.mesh(new THREE.OctahedronGeometry(1.2, 0), P.color || '#ff3d7f', 0, 0, 0, { flat: true }); k.scale.set(1, 1.3, 0.15);
    b.box(0.04, 2.5, 0.04, '#eeeeee', 0, -2.4, 0, { cast: false });
  },
  autoRickshaw(b, P) {
    const c = P.color || '#2fa84f', top = P.top || '#f6c90e';
    b.block(3.2, 2.0, 4.8, c, 0, 0.8, -0.4);
    b.block(3.3, 0.35, 5.0, '#222', 0, 0.55, -0.4);
    b.block(3.4, 1.7, 4.4, top, 0, 2.8, -0.6);
    b.block(2.8, 1.2, 0.1, '#2b2e33', 0, 2.9, 1.65);
    b.block(1.0, 1.2, 1.4, c, 0, 0.8, 2.4);
    for (const [x, z] of [[-1.5, -2.0], [1.5, -2.0], [0, 2.6]]) { const w = b.mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 10), '#151515', x, 0.6, z); w.rotation.z = Math.PI / 2; }
  },
};

function crayon(b, c, x, y, z) {
  b.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), c, x, y + 0.35, z);
  b.mesh(new THREE.ConeGeometry(0.06, 0.16, 6), c, x, y + 0.78, z);
}

// ---------------- episode assets ----------------
import { fxCone, fxGlow } from './fx.js';
import { deg as _deg, smooth as _smooth, clamp as _clamp, ease as _ease } from './util.js';
const _shown = (sh, t) => !sh || (Array.isArray(sh[0]) ? sh.some((w) => t >= w[0] && t < w[1]) : t >= sh[0] && t < sh[1]);
PROP_TYPES.push('drone', 'tower', 'muralWall', 'splat', 'photo', 'lever', 'flashlight', 'lamp', 'dustyBox', 'crayonStub', 'alarmLight', 'drawnFlower');

Object.assign(BUILDERS, {
  empty() {},
  drone(b, P, g, id) {
    const body = b.sub('body', 0, 0, 0);
    const dark = '#4a4d55', mid = '#6d717a';
    body.box(2.2, 0.8, 1.7, mid, 0, 0, 0);
    body.box(1.6, 0.35, 1.2, dark, 0, 0.55, -0.1);
    body.box(0.15, 0.6, 0.15, dark, 0.5, 0.95, -0.3); // antenna
    const rotors = [];
    for (const [x, z] of [[1.6, 1.1], [-1.6, 1.1], [1.6, -1.1], [-1.6, -1.1]]) {
      body.box(Math.abs(x) * 0.9, 0.18, 0.22, dark, x / 2, 0.15, z / 2, { ry: Math.atan2(z, x) * -1 });
      body.box(0.3, 0.35, 0.3, dark, x, 0.3, z);
      const r = body.sub('rotor', x, 0.52, z);
      r.box(1.7, 0.04, 0.22, '#2a2c31', 0, 0, 0, { cast: false }); r.box(0.22, 0.04, 1.7, '#2a2c31', 0, 0, 0, { cast: false });
      rotors.push(r.parent);
    }
    const sc = new THREE.Group(); sc.name = 'scanner'; sc.position.set(0, -0.15, 0.85); sc.rotation.order = 'YXZ'; g.add(sc);
    const eb = builder(sc, id + '.eye');
    eb.box(1.1, 1.1, 0.35, '#2a2c31', 0, 0, 0, { group: id });
    eb.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 16), '#ff1010', 0, 0, 0.2, { emissive: '#ff0000', ei: 2.5 }).rotation.x = Math.PI / 2;
    eb.mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 12), '#ffd0d0', 0, 0, 0.26, { emissive: '#ffffff', ei: 2 }).rotation.x = Math.PI / 2;
    const cone = fxCone(1, 1, P.beamColor || '#ff1a1a', P.beamI ?? 0.55); cone.name = 'cone'; sc.add(cone); cone.position.z = 0.3;
    const glow = fxGlow('#ff2020', P.glowI ?? 1.4); glow.position.z = 0.45; sc.add(glow);
    g.userData.popAlways = [id + '.eye'];
    const seed = id.length * 1.7;
    g.userData.update = (t, p, ctx) => {
      const Q = p.params || {};
      for (const r of rotors) r.rotation.y = t * 38;
      const bob = 0.18 * Math.sin(t * 2.1 + seed);
      body.parent.position.y = bob; sc.position.y = -0.15 + bob;
      body.parent.rotation.z = 0.05 * Math.sin(t * 1.3 + seed);
      const scan = Q.scan ? _deg(Q.scan) * Math.sin(t * (Q.scanFreq ?? 1.2) + seed) : 0;
      sc.rotation.y = scan + _deg(Q.yaw ?? 0); sc.rotation.x = _deg(Q.pitch ?? 35);
      let aim = Q.aim; for (const w of Q.aimAt || []) if (t >= w[0] && t < w[1]) aim = w[2];
      if (aim) { // point the scanner at a reference (world)
        const tp = ctx.R(aim, t); const v = new THREE.Vector3(...tp); sc.parent.worldToLocal(v); v.sub(sc.position);
        sc.rotation.y = Math.atan2(v.x, v.z); sc.rotation.x = -Math.atan2(v.y, Math.hypot(v.x, v.z));
      }
      const L = Q.beamLen ?? 16, rr = Math.tan(_deg(Q.beamAngle ?? 13)) * L;
      cone.scale.set(rr, rr, L); cone.visible = Q.beam !== false && _shown(Q.beamShow, t);
      const gs = 1.4 + 0.25 * Math.sin(t * 9); glow.scale.set(gs, gs, gs); glow.quaternion.copy(ctx.camera.quaternion); sc.updateMatrixWorld(); glow.quaternion.premultiply(sc.getWorldQuaternion(new THREE.Quaternion()).invert());
    };
  },
  tower(b, P) {
    const o = { nofog: true };
    const stone = '#a7abb3', dk = '#7c8089', glowC = '#eef4ff';
    let y = 0; const tiers = [[36, 22], [28, 26], [21, 30], [15, 34], [10, 30], [6, 22], [3, 14]];
    tiers.forEach(([w, h], i) => {
      b.block(w, h, w, i % 2 ? stone : dk, 0, y, 0, { ...o, cast: false });
      b.block(w + 1.2, 1.2, w + 1.2, '#ffffff', 0, y + h - 1.2, 0, { ...o, emissive: glowC, ei: 1.6, cast: false });
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) b.block(w * 0.08, h * 0.6, 0.4, '#ffffff', sx * w * (0.15 + k * 0.12), y + h * 0.2, w / 2 + 0.1, { ...o, emissive: '#dfe7f5', ei: 0.9, cast: false });
      y += h;
    });
    b.block(1.2, 26, 1.2, dk, 0, y, 0, { ...o, cast: false });
    b.box(4, 4, 4, '#ffffff', 0, y + 27, 0, { ...o, emissive: '#ffffff', ei: 3, cast: false });
  },
  muralWall(b, P, g, id) {
    const L = P.length || 12, H = P.height || 5.5;
    const tex = muralTexture(P.seed || 1, L, H);
    b.block(L, H, 0.8, '#ffffff', 0, 0, 0, { map: tex });
    b.block(L + 0.3, 0.4, 1.0, '#d8d2c4', 0, H, 0);
  },
  splat(b, P) {
    const cols = P.colors || [P.color || '#ff2a6d'];
    const r = rngLocal(P.seed || 3);
    const s = P.size || 2;
    for (let i = 0; i < 9; i++) {
      const c = cols[i % cols.length];
      const rad = s * (i === 0 ? 0.55 : 0.12 + r() * 0.22);
      const a = r() * Math.PI * 2, d = i === 0 ? 0 : s * (0.45 + r() * 0.45);
      const m = b.mesh(new THREE.CylinderGeometry(rad, rad, 0.06, 12), c, Math.cos(a) * d, Math.sin(a) * d, 0.03, { emissive: c, ei: 0.35, cast: false });
      m.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 3; i++) b.box(s * 0.12, s * (0.4 + r() * 0.5), 0.05, cols[0], (r() - 0.5) * s * 0.6, -s * 0.55, 0.03, { emissive: cols[0], ei: 0.35, cast: false });
  },
  photo(b, P) {
    const w = P.width || 2.4, h = P.height || 3.0;
    b.box(w + 0.35, h + 0.35, 0.18, '#c9a227', 0, 0, 0);
    const tex = photoTexture();
    b.box(w, h, 0.05, '#ffffff', 0, 0, 0.1, { map: tex, cast: false, emissive: '#000000' });
    if (P.stand) { b.box(0.15, P.stand, 0.15, '#3a3a3f', 0, -h / 2 - P.stand / 2, -0.3); b.box(1.6, 0.15, 1.2, '#3a3a3f', 0, -h / 2 - P.stand, -0.3); }
  },
  lever(b, P, g) {
    b.block(2.4, 3.2, 1.8, '#5a5d66', 0, 0, 0);
    b.block(2.6, 0.25, 2.0, '#3a3c42', 0, 3.2, 0);
    for (let i = 0; i < 4; i++) b.box(0.25, 0.25, 0.08, ['#ff3030', '#30ff60', '#3080ff', '#ffd030'][i], -0.75 + i * 0.5, 2.6, 0.92, { emissive: ['#ff3030', '#30ff60', '#3080ff', '#ffd030'][i], ei: 1.2 });
    const arm = b.sub('arm', 0, 3.4, 0);
    arm.box(0.25, 2.6, 0.25, '#2a2c31', 0, 1.3, 0);
    arm.box(0.7, 0.7, 0.7, '#c62020', 0, 2.7, 0);
    arm.box(0.9, 0.4, 0.9, '#3a3c42', 0, 0, 0);
  },
  flashlight(b) {
    b.mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), '#3a3f48', 0, 0, 0).rotation.x = Math.PI / 2;
    b.mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.25, 8), '#55595f', 0, 0, 0.45).rotation.x = Math.PI / 2;
    b.mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 8), '#fff6d8', 0, 0, 0.58, { emissive: '#fff4d0', ei: 2 }).rotation.x = Math.PI / 2;
  },
  lamp(b, P) {
    b.block(0.8, 0.15, 0.8, '#5a4a3a', 0, 0, 0);
    b.block(0.12, 1.2, 0.12, '#5a4a3a', 0, 0.15, 0);
    b.mesh(new THREE.CylinderGeometry(0.45, 0.7, 0.8, 8), '#ffd27a', 0, 1.6, 0, { emissive: '#ffb340', ei: P.ei ?? 1.4 });
  },
  dustyBox(b) {
    b.block(1.8, 1.0, 1.3, '#9c7a52', 0, 0, 0);
    b.box(1.84, 0.12, 0.3, '#8a6a45', 0, 0.98, 0.5, { rx: -0.5 });
    b.box(1.84, 0.12, 0.3, '#8a6a45', 0, 0.98, -0.5, { rx: 0.5 });
    for (let i = 0; i < 5; i++) b.box(0.3, 0.02, 0.25, '#c9c3b8', -0.6 + i * 0.3, 1.0, (i % 2 - 0.5) * 0.4, { cast: false });
  },
  crayonStub(b, P) {
    const c = P.color || '#ff1a1a';
    b.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 6), c, 0, 0.1, 0, { emissive: c, ei: 0.4 });
    b.mesh(new THREE.ConeGeometry(0.07, 0.08, 6), c, 0, 0.24, 0, { emissive: c, ei: 0.4 });
  },
  alarmLight(b, P, g, id) {
    b.box(0.9, 0.2, 0.9, '#333', 0, 0, 0);
    b.mesh(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#ff1010', 0, 0.1, 0, { emissive: '#ff0000', ei: 2.2 });
    b.box(0.9, 0.06, 0.12, '#ffd0d0', 0, 0.3, 0, { emissive: '#ff6060', ei: 3, cast: false }).name = 'beam';
    g.userData.popAlways = [id];
  },
  drawnFlower(b, P, g, id) {
    // a crayon drawing on a wall (faces +z). Grows stroke by stroke between params.grow[0..1]
    const red = P.color || '#ff1a2d', green = '#2fbf4a';
    const stem = b.sub('stem', 0, 0, 0); stem.box(0.12, 1.8, 0.04, green, 0, 0.9, 0, { emissive: green, ei: 0.3, cast: false });
    const leafL = b.sub('leafL', -0.05, 0.6, 0); leafL.box(0.55, 0.16, 0.04, green, -0.25, 0, 0, { rz: -0.5, emissive: green, ei: 0.3, cast: false });
    const leafR = b.sub('leafR', 0.05, 1.0, 0); leafR.box(0.5, 0.15, 0.04, green, 0.24, 0, 0, { rz: 0.5, emissive: green, ei: 0.3, cast: false });
    const head = b.sub('head', 0, 1.95, 0.01);
    const petals = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 2;
      const pv = head.sub('petal', 0, 0, 0); pv.parent.rotation.z = 0;
      const m = pv.mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 12), red, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, { emissive: red, ei: 0.5, cast: false });
      m.rotation.x = Math.PI / 2; m.scale.set(1, 1, 0.7);
      petals.push(pv.parent);
    }
    const c = head.sub('center', 0, 0, 0.03); c.mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12), '#ffd21a', 0, 0, 0, { emissive: '#ffb000', ei: 0.6, cast: false }).rotation.x = Math.PI / 2;
    const parts = [stem.parent, leafL.parent, leafR.parent, ...petals, c.parent];
    g.userData.popAlways = [id];
    g.userData.update = (t, p) => {
      const [a, z] = (p.params && p.params.grow) || [0, 0.001];
      const u = _clamp((t - a) / (z - a));
      // stem grows first (0-0.3), leaves (0.3-0.45), petals one by one (0.45-0.9), centre last
      stem.parent.scale.set(1, Math.max(1e-3, _ease('outCubic', _clamp(u / 0.3))), 1);
      leafL.parent.scale.setScalar(Math.max(1e-3, _ease('outBack', _clamp((u - 0.3) / 0.08))));
      leafR.parent.scale.setScalar(Math.max(1e-3, _ease('outBack', _clamp((u - 0.37) / 0.08))));
      petals.forEach((pp, i) => pp.scale.setScalar(Math.max(1e-3, _ease('outBack', _clamp((u - 0.45 - i * 0.07) / 0.09)))));
      c.parent.scale.setScalar(Math.max(1e-3, _ease('outBack', _clamp((u - 0.9) / 0.1))));
    };
  },
});

function rngLocal(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function muralTexture(seed, L, H) {
  const W = 512, Hh = Math.round((512 * H) / L);
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
  const r = rngLocal(seed);
  const pal = ['#ff2a6d', '#ffb000', '#1ec8ff', '#3ddc5a', '#8c4bff', '#ff6b1a', '#ffe13d'];
  x.fillStyle = pal[Math.floor(r() * pal.length)]; x.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 6; i++) { x.fillStyle = pal[Math.floor(r() * pal.length)]; x.fillRect(0, (i * Hh) / 6 + r() * 10, W, Hh / 14); }
  for (let i = 0; i < 7; i++) {
    const cx = r() * W, cy = r() * Hh, rad = 20 + r() * 50, col = pal[Math.floor(r() * pal.length)];
    if (r() < 0.5) { // flower
      x.fillStyle = col; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * rad * 0.6, cy + Math.sin(a) * rad * 0.6, rad * 0.45, 0, 7); x.fill(); }
      x.fillStyle = '#ffe13d'; x.beginPath(); x.arc(cx, cy, rad * 0.35, 0, 7); x.fill();
    } else { // sun / swirl
      x.strokeStyle = col; x.lineWidth = 10; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, rad * 0.5, 0, 7); x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function photoTexture() {
  const W = 256, H = 320; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const bands = ['#ff3b3b', '#ff9a1f', '#ffe23d', '#4fd65a', '#3aa0ff', '#8a4dff'];
  bands.forEach((b, i) => { x.fillStyle = b; x.fillRect(0, (i * H) / 6, W, H / 6 + 1); });
  x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, 0, W, H);
  // blocky girl
  x.fillStyle = '#e94f8a'; x.fillRect(58, 205, 140, 115); // dress
  x.fillStyle = '#ffffff'; x.fillRect(110, 205, 36, 30);
  x.fillStyle = '#d9a07a'; x.fillRect(73, 85, 110, 110); // head
  x.fillStyle = '#2a1a14'; x.fillRect(66, 70, 124, 30); x.fillRect(66, 70, 18, 90); x.fillRect(172, 70, 18, 90); // hair
  x.fillRect(40, 95, 26, 50); x.fillRect(190, 95, 26, 50); // pigtails
  x.fillStyle = '#ffd400'; x.fillRect(176, 66, 26, 18); // hair clip
  x.fillStyle = '#1d1a1a'; x.beginPath(); x.ellipse(105, 135, 9, 12, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(152, 135, 9, 12, 0, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.fillRect(101, 129, 4, 4); x.fillRect(148, 129, 4, 4);
  x.fillStyle = 'rgba(240,110,110,0.6)'; x.beginPath(); x.ellipse(92, 160, 10, 6, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(165, 160, 10, 6, 0, 0, 7); x.fill();
  x.strokeStyle = '#3a1014'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(128, 160, 20, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
