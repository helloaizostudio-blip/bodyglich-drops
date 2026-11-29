import * as THREE from 'three';
import { MToonMaterial } from '@pixiv/three-vrm';

/** Head measurements in character space (+z forward, metres). */
export interface HeadShape {
  halfWidth: number;
  top: number;
  earY: number;
  centerZ: number;
}

const toon = (color: string, shade: string) => {
  const m = new MToonMaterial({ color: new THREE.Color(color), shadeColorFactor: new THREE.Color(shade) });
  m.shadingToonyFactor = 0.6;
  m.shadingShiftFactor = -0.1;
  return m;
};

/** Over-ear headphones: white shells, a grey ring and a glowing pink light on each cup. */
export function buildHeadphones(h: HeadShape): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Headphones';
  const shell = toon('#f7f7fb', '#c3c6d6');
  const ring = toon('#b9bfce', '#7c8296');
  const dark = toon('#2c2b38', '#17161f');
  const led = new THREE.MeshBasicMaterial({ color: '#ff5fa0', toneMapped: false });

  const r = h.halfWidth + 0.014;
  const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 12, 48, Math.PI), shell);
  band.scale.set(1, (h.top + 0.014 - h.earY) / r, 1.6);
  g.add(band);
  for (const s of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(s * r, -0.004, 0);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.039, 0.034, 36), shell);
    body.rotation.z = Math.PI / 2;
    cup.add(body);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.005, 12, 36), ring);
    rim.rotation.y = Math.PI / 2;
    rim.position.x = s * 0.018;
    cup.add(rim);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.005, 28), dark);
    core.rotation.z = Math.PI / 2;
    core.position.x = s * 0.0175;
    cup.add(core);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 12, 8), led);
    light.position.set(s * 0.02, 0.017, 0.013);
    cup.add(light);
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 10, 30), dark);
    pad.rotation.y = Math.PI / 2;
    pad.position.x = -s * 0.012;
    cup.add(pad);
    g.add(cup);
  }
  g.position.set(0, h.earY, h.centerZ - 0.004);
  g.rotation.x = -0.1;
  return g;
}

/** Two small hair buns on top of the head. `material` is shared so they follow the hair colour. */
export function buildBuns(h: HeadShape, material: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.name = 'HairBuns';
  const geo = new THREE.SphereGeometry(0.031, 28, 20);
  for (const s of [-1, 1]) {
    const bun = new THREE.Mesh(geo, material);
    bun.position.set(s * h.halfWidth * 0.64, h.top - 0.03, h.centerZ - 0.035);
    bun.scale.set(1, 0.9, 0.95);
    g.add(bun);
    // a small tie at the base
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.005, 8, 24), material);
    tie.position.set(s * h.halfWidth * 0.58, h.top - 0.05, h.centerZ - 0.032);
    tie.rotation.set(Math.PI / 2, s * 0.35, 0);
    g.add(tie);
  }
  return g;
}

export function bunMaterial(color: string): MToonMaterial {
  const c = new THREE.Color(color).multiplyScalar(0.82);
  const m = toon('#' + c.getHexString(), '#' + c.clone().multiplyScalar(0.55).getHexString());
  m.parametricRimColorFactor = c.clone().lerp(new THREE.Color('#ffffff'), 0.5).multiplyScalar(0.6);
  m.parametricRimFresnelPowerFactor = 3;
  m.parametricRimLiftFactor = 0;
  return m;
}

export function disposeGroup(g: THREE.Object3D) {
  const mats = new Set<THREE.Material>();
  const geos = new Set<THREE.BufferGeometry>();
  g.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    geos.add(mesh.geometry);
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) mats.add(m);
  });
  geos.forEach((x) => x.dispose());
  mats.forEach((x) => x.dispose());
  g.removeFromParent();
}
