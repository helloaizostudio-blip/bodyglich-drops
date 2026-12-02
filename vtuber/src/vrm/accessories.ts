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

  // Cups press into the hair at ear level rather than floating outside it.
  const r = h.halfWidth - 0.006;
  const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 12, 48, Math.PI), shell);
  band.scale.set(1, (h.top + 0.01 - h.earY) / r, 1.5);
  g.add(band);
  for (const s of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(s * r, 0, 0);
    cup.scale.setScalar(0.78);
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
  g.position.set(0, h.earY, h.centerZ - 0.012);
  g.rotation.x = -0.08;
  return g;
}

/** A chrome-like matcap: bright bands on a dark sphere, added on top of a material for a metallic sheen. */
let matcap: THREE.CanvasTexture | null = null;
export function metalMatcap(): THREE.CanvasTexture {
  if (matcap) return matcap;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 256);
  const base = g.createRadialGradient(100, 80, 10, 128, 128, 128);
  base.addColorStop(0, '#ffffff');
  base.addColorStop(0.25, '#9aa4bd');
  base.addColorStop(0.55, '#2a2f44');
  base.addColorStop(0.8, '#8f9bb8');
  base.addColorStop(1, '#10121c');
  g.fillStyle = base;
  g.beginPath();
  g.arc(128, 128, 128, 0, Math.PI * 2);
  g.fill();
  // a soft horizon band and a pink bounce from below, like a neon-lit room
  const band = g.createLinearGradient(0, 0, 0, 256);
  band.addColorStop(0.0, 'rgba(255,255,255,0)');
  band.addColorStop(0.42, 'rgba(255,255,255,0.45)');
  band.addColorStop(0.5, 'rgba(255,255,255,0)');
  band.addColorStop(0.82, 'rgba(255,120,200,0.35)');
  band.addColorStop(1, 'rgba(255,120,200,0)');
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = band;
  g.beginPath();
  g.arc(128, 128, 128, 0, Math.PI * 2);
  g.fill();
  matcap = new THREE.CanvasTexture(c);
  matcap.colorSpace = THREE.SRGBColorSpace;
  return matcap;
}

/** A metal choker with a small ring at the front. Built around the origin; `radius` is the neck radius. */
export function buildChoker(radius: number): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Choker';
  const metal = toon('#3a3d4a', '#191a22');
  metal.matcapTexture = metalMatcap();
  metal.matcapFactor = new THREE.Color(1, 1, 1);
  const bandGeo = new THREE.CylinderGeometry(radius, radius * 1.03, 0.017, 40, 1, true);
  const band = new THREE.Mesh(bandGeo, metal);
  metal.side = THREE.DoubleSide;
  g.add(band);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 8, 20), metal);
  ring.position.set(0, -0.012, radius + 0.002);
  g.add(ring);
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

export interface HoodieSpec {
  /** torso shell, in the spine bone's frame: bottom/top heights, half-widths, depth centre */
  bottom: number;
  top: number;
  rx: number;
  rz: number;
  cz: number;
  shoulderX: number;
  /** +1 if she faces +z, -1 if -z */
  front: number;
  /** each arm bone's direction and length, in that bone's frame */
  upperArm: Record<'left' | 'right', THREE.Vector3>;
  lowerArm: Record<'left' | 'right', THREE.Vector3>;
  /** neck base in the chest bone's frame */
  neck: THREE.Vector3;
}

/**
 * An oversized hoodie built from simple pieces that ride on her bones: a
 * roomy torso shell on the spine, a tapered sleeve on each arm bone with
 * rounded shoulders and elbows, wide cuffs past the wrists, and a hood
 * resting behind her neck.
 */
export function buildHoodie(spec: HoodieSpec, color: string) {
  const c = new THREE.Color(color);
  const cloth = toon('#' + c.getHexString(), '#' + c.clone().multiplyScalar(0.66).getHexString());
  cloth.side = THREE.DoubleSide;
  const rib = toon('#' + c.clone().multiplyScalar(0.82).getHexString(), '#' + c.clone().multiplyScalar(0.55).getHexString());
  const cord = toon('#f6f6fb', '#c3c6d6');

  // --- torso
  const around = 48;
  const rows = 16;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows; // 0 hem → 1 collar
    const y = spec.bottom + (spec.top - spec.bottom) * t;
    // hem tucks in, body balloons out, shoulders slope in to the collar
    const hem = 0.86 + 0.14 * Math.min(1, t / 0.12);
    const shoulder = t > 0.72 ? 1 - Math.pow((t - 0.72) / 0.28, 1.7) * 0.72 : 1;
    const wide = (spec.rx * 1.3 + (spec.shoulderX * 1.12 - spec.rx * 1.3) * Math.max(0, (t - 0.5) / 0.5)) * hem * shoulder;
    const deep = spec.rz * 1.5 * hem * (t > 0.72 ? 1 - Math.pow((t - 0.72) / 0.28, 1.7) * 0.6 : 1);
    for (let a = 0; a <= around; a++) {
      const th = (a / around) * Math.PI * 2;
      pos.push(Math.sin(th) * wide, y, spec.cz + Math.cos(th) * deep);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let a = 0; a < around; a++) {
      const i = r * (around + 1) + a;
      idx.push(i, i + around + 1, i + 1, i + 1, i + around + 1, i + around + 2);
    }
  }
  const torsoGeo = new THREE.BufferGeometry();
  torsoGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  torsoGeo.setIndex(idx);
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Group();
  torso.add(new THREE.Mesh(torsoGeo, cloth));
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 10, 48), rib);
  band.rotation.x = Math.PI / 2;
  band.scale.set(spec.rx * 1.3 * 0.86, spec.rz * 1.5 * 0.86, 1);
  band.position.set(0, spec.bottom, spec.cz);
  torso.add(band);
  // kangaroo pocket and drawstrings on the front
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(spec.rx * 1.3, 0.07, 0.012), rib);
  pocket.position.set(0, spec.bottom + (spec.top - spec.bottom) * 0.26, spec.cz + spec.front * spec.rz * 1.45);
  torso.add(pocket);
  for (const s of [-1, 1]) {
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.09, 6), cord);
    string.position.set(s * 0.022, spec.top - 0.1, spec.cz + spec.front * spec.rz * 1.32);
    torso.add(string);
  }

  // --- sleeves: a tapered tube along each arm bone, with a ball at the joint
  const up = new THREE.Vector3(0, 1, 0);
  const sleeve = (dir: THREE.Vector3, r0: number, r1: number, extend: number, ball: number, cuff: boolean) => {
    const g = new THREE.Group();
    const len = dir.length() * extend;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 20, 1, true), cloth);
    tube.position.y = len / 2;
    g.add(tube);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(ball, 18, 14), cloth);
    g.add(joint);
    if (cuff) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r1, 0.011, 8, 22), rib);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = len;
      g.add(ring);
    }
    g.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    return g;
  };
  const arms = {} as Record<'leftUpperArm' | 'rightUpperArm' | 'leftLowerArm' | 'rightLowerArm', THREE.Group>;
  for (const side of ['left', 'right'] as const) {
    arms[`${side}UpperArm`] = sleeve(spec.upperArm[side], 0.058, 0.05, 1.02, 0.06, false);
    arms[`${side}LowerArm`] = sleeve(spec.lowerArm[side], 0.05, 0.056, 1.1, 0.052, true);
  }

  // --- hood resting behind the neck
  const hood = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.036, 14, 32, Math.PI * 1.3), cloth);
  hood.rotation.set(Math.PI / 2 + spec.front * 0.45, 0, Math.PI * 0.85);
  hood.position.copy(spec.neck).add(new THREE.Vector3(0, -0.005, -spec.front * 0.04));
  return { torso, arms, hood };
}

export interface WaistShape {
  /** waist height and the body's half-width / half-depth / depth centre there (model space) */
  y: number;
  rx: number;
  rz: number;
  cz: number;
  /** the same at her widest point between waist and leg tops */
  hipRx: number;
  hipRz: number;
  /** how far down the skirt may go for each style */
  legTopY: number;
  kneeY: number;
}

/** A skirt generated to fit her waist: a flared, pleated shell hanging from the hips. */
export function buildSkirt(style: 'mini' | 'pleated' | 'long', w: WaistShape, color: string): THREE.Mesh {
  const spec = {
    mini: { hem: w.legTopY - 0.17, flare: 0.5, pleats: 12, amp: 0.035 },
    pleated: { hem: w.legTopY - 0.24, flare: 0.72, pleats: 18, amp: 0.07 },
    long: { hem: w.kneeY - 0.2, flare: 0.85, pleats: 10, amp: 0.03 },
  }[style];
  const around = 96;
  const rows = 14;
  const pos: number[] = [];
  const idx: number[] = [];
  const top = w.y + 0.012;
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    const y = top + (spec.hem - top) * t;
    // Snug at the waist, easing out over the hips, then flaring to the hem.
    const overHips = Math.min(1, (top - y) / Math.max(0.02, top - w.legTopY));
    const ease = overHips * overHips * (3 - 2 * overHips);
    const below = Math.max(0, (w.legTopY - y) / Math.max(0.02, w.legTopY - spec.hem));
    const flare = 1 + spec.flare * 0.5 * ease + spec.flare * Math.pow(below, 0.9);
    const rx = (w.rx * 1.03 + (w.hipRx * 1.05 - w.rx * 1.03) * ease) * flare;
    const rz = (w.rz * 1.06 + (w.hipRz * 1.1 - w.rz * 1.06) * ease) * flare;
    for (let a = 0; a <= around; a++) {
      const th = (a / around) * Math.PI * 2;
      const pleat = 1 + spec.amp * Math.sin(th * spec.pleats) * Math.min(1, t * 1.6);
      pos.push(Math.sin(th) * rx * pleat, y, w.cz + Math.cos(th) * rz * pleat);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let a = 0; a < around; a++) {
      const i = r * (around + 1) + a;
      idx.push(i, i + around + 1, i + 1, i + 1, i + around + 1, i + around + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const c = new THREE.Color(color);
  const mat = toon('#' + c.getHexString(), '#' + c.clone().multiplyScalar(0.62).getHexString());
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'Skirt';
  mesh.frustumCulled = false;
  return mesh;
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
