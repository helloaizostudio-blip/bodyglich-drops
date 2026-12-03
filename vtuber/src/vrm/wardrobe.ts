import * as THREE from 'three';
import { MToonMaterial } from '@pixiv/three-vrm';

/**
 * Wardrobe: real outfit changes for VRoid-style avatars.
 *
 * A VRoid model's body mesh is complete under its clothes, and tight
 * garments (camisole, tights) are simply painted on the body texture. So new
 * clothes can be made in code: work out where each texel of the body texture
 * sits on her body, then paint garments by body position ("torso up to the
 * collarbone", "legs down to the ankle"). Because they are part of the skin
 * mesh they bend with her automatically. Loose garments (hoodies, skirts)
 * need their own meshes and can't be made this way.
 */
export type TopStyle = 'original' | 'tank' | 'crop' | 'halter' | 'longsleeve';
export type LegStyle = 'original' | 'bare' | 'shorts' | 'leggings' | 'thighhighs';

/** Body landmarks in model space, measured from the T-pose skeleton. */
export interface BodyLandmarks {
  neckY: number;
  chestY: number;
  hipsY: number;
  legTopY: number;
  kneeY: number;
  ankleY: number;
  shoulderX: number;
  elbowX: number;
  wristX: number;
  /** +1 if the model faces +z, -1 if it faces -z */
  front: number;
}

export interface BodyPaintMap {
  size: number;
  /** x,y,z per texel (model space) */
  pos: Float32Array;
  valid: Uint8Array;
}

/** Rasterise the body mesh into texture space: which point of the body each texel shows. */
export function buildBodyPaintMap(geometries: THREE.BufferGeometry[], size = 1024): BodyPaintMap {
  const pos = new Float32Array(size * size * 3);
  const valid = new Uint8Array(size * size);
  for (const geo of geometries) {
    const P = geo.attributes.position as THREE.BufferAttribute;
    const UV = geo.attributes.uv as THREE.BufferAttribute | undefined;
    const index = geo.index;
    if (!UV || !index) continue;
    for (let t = 0; t < index.count; t += 3) {
      const ia = index.getX(t);
      const ib = index.getX(t + 1);
      const ic = index.getX(t + 2);
      const ax = UV.getX(ia) * size;
      const ay = UV.getY(ia) * size;
      const bx = UV.getX(ib) * size;
      const by = UV.getY(ib) * size;
      const cx = UV.getX(ic) * size;
      const cy = UV.getY(ic) * size;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
      const x1 = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx)));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
      const y1 = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5;
          const py = y + 0.5;
          const wa = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area;
          const wb = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area;
          const wc = 1 - wa - wb;
          if (wa < -0.02 || wb < -0.02 || wc < -0.02) continue;
          const o = (y * size + x) * 3;
          pos[o] = P.getX(ia) * wa + P.getX(ib) * wb + P.getX(ic) * wc;
          pos[o + 1] = P.getY(ia) * wa + P.getY(ib) * wb + P.getY(ic) * wc;
          pos[o + 2] = P.getZ(ia) * wa + P.getZ(ib) * wb + P.getZ(ic) * wc;
          valid[y * size + x] = 1;
        }
      }
    }
  }
  // Grow the islands a few texels so filtering at seams doesn't pick up unpainted pixels.
  for (let pass = 0; pass < 3; pass++) {
    const grown = valid.slice();
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const i = y * size + x;
        if (valid[i]) continue;
        for (const n of [i - 1, i + 1, i - size, i + size]) {
          if (!valid[n]) continue;
          pos[i * 3] = pos[n * 3];
          pos[i * 3 + 1] = pos[n * 3 + 1];
          pos[i * 3 + 2] = pos[n * 3 + 2];
          grown[i] = 1;
          break;
        }
      }
    }
    valid.set(grown);
  }
  return { size, pos, valid };
}

/** Inside-ness in metres → 0..1 coverage with a soft 4 mm edge. */
const cover = (d: number) => Math.min(1, Math.max(0, d / 0.007 + 0.5));

/** A darker band right at a garment's edge (a hem line), so pale clothes still read against skin. */
const trim = (coverage: number) => (coverage < 0.999 ? 0.62 : 1);

/** How much of a body point the chosen top covers (0..1). `d` > 0 means inside. */
function topCoverage(style: TopStyle, L: BodyLandmarks, x: number, y: number, z: number): number {
  const a = Math.abs(x);
  const frontSide = z * L.front > -0.01;
  const onArm = a > L.shoulderX + 0.02 && y > L.chestY - 0.04;
  const collar = L.neckY - 0.012;
  const waist = L.hipsY + 0.075;
  const scoop = (depth: number, width: number) => Math.hypot((a / width) * depth, y - collar) - depth; // > 0 outside the neckline
  switch (style) {
    case 'tank': {
      if (onArm) return 0;
      const strap = L.shoulderX - 0.012 - a + Math.max(0, L.chestY + 0.05 - y) * 0.9; // narrow straps over the shoulders
      return cover(Math.min(y - (waist - 0.03), collar + 0.004 - y, strap, scoop(0.06, 0.05)));
    }
    case 'crop': {
      if (onArm) return 0;
      const strap = L.shoulderX - 0.006 - a + Math.max(0, L.chestY + 0.05 - y) * 0.9;
      return cover(Math.min(y - (waist + 0.085), collar + 0.004 - y, strap, scoop(0.045, 0.05)));
    }
    case 'halter': {
      if (onArm) return 0;
      // A bodysuit: full below the bust, narrowing to a collar band at the neck, open shoulders and back.
      const bust = L.chestY + 0.045;
      const body = Math.min(y - (L.legTopY - 0.035 + a * 0.55), bust + 0.03 - y);
      const neckBand = Math.min(y - bust + 0.03, L.neckY + 0.03 - y, 0.03 + (L.neckY - y) * 0.42 - a);
      const collarBand = Math.min(y - (L.neckY - 0.02), L.neckY + 0.03 - y);
      const keyhole = frontSide ? Math.hypot(a / 0.02, (y - (bust + 0.012)) / 0.026) - 1 : 1; // > 0 outside the cut-out
      const upper = frontSide ? Math.max(neckBand, collarBand) : Math.max(collarBand, Math.min(y - bust + 0.03, bust + 0.05 - y));
      return cover(Math.min(Math.max(body, upper), keyhole * 0.02));
    }
    case 'longsleeve': {
      if (onArm) return cover(L.wristX - 0.015 - a);
      return cover(Math.min(y - (waist - 0.03), collar + 0.004 - y, scoop(0.035, 0.045)));
    }
    default:
      return 0;
  }
}

/** Coverage of the leg garment and of the briefs that always go with a repainted lower body. */
function legCoverage(style: LegStyle, L: BodyLandmarks, x: number, y: number): { garment: number; briefs: number } {
  const a = Math.abs(x);
  const waist = L.hipsY + 0.075;
  const thigh = L.legTopY - L.kneeY;
  const briefs = cover(Math.min(waist - y, y - (L.legTopY - 0.045 + a * 0.5)));
  switch (style) {
    case 'leggings':
      return { garment: cover(Math.min(waist - y, y - (L.ankleY + 0.035))), briefs: 0 };
    case 'shorts':
      return { garment: cover(Math.min(waist - y, y - (L.kneeY + thigh * 0.62))), briefs: 0 };
    case 'thighhighs':
      return { garment: cover(L.kneeY + thigh * 0.42 - y), briefs };
    case 'bare':
      return { garment: 0, briefs };
    default:
      return { garment: 0, briefs: 0 };
  }
}

export interface PaintOptions {
  top: TopStyle;
  legs: LegStyle;
  topColor: string;
  legColor: string;
}

/**
 * Paint the chosen garments over a copy of the body texture. Returns the new
 * texture canvas and a white-on-black mask of the painted cloth (used to keep
 * a metallic sheen off her skin).
 */
export function paintBody(image: CanvasImageSource & { width: number; height: number }, map: BodyPaintMap, L: BodyLandmarks, opts: PaintOptions) {
  const N = map.size;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, N, N);
  const img = ctx.getImageData(0, 0, N, N);
  const d = img.data;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskCanvas.height = N;
  const mctx = maskCanvas.getContext('2d')!;
  const mimg = mctx.createImageData(N, N);
  const md = mimg.data;

  // Skin tone: average of the forearms, which are always bare in the source texture.
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let sn = 0;
  for (let i = 0; i < N * N; i += 7) {
    if (!map.valid[i]) continue;
    const a = Math.abs(map.pos[i * 3]);
    if (a > L.elbowX + 0.04 && a < L.wristX - 0.04) {
      sr += d[i * 4];
      sg += d[i * 4 + 1];
      sb += d[i * 4 + 2];
      sn++;
    }
  }
  const skin = sn ? [sr / sn, sg / sn, sb / sn] : [255, 226, 214];
  const rgb = (hex: string) => new THREE.Color(hex).convertLinearToSRGB().toArray().map((v) => v * 255);
  const topRgb = rgb(opts.topColor);
  const legRgb = rgb(opts.legColor);
  const repaintTop = opts.top !== 'original';
  const repaintLegs = opts.legs !== 'original';
  const waist = L.hipsY + 0.075;

  for (let i = 0; i < N * N; i++) {
    const o = i * 4;
    md[o + 3] = 255;
    if (!map.valid[i]) continue;
    const x = map.pos[i * 3];
    const y = map.pos[i * 3 + 1];
    const z = map.pos[i * 3 + 2];
    const a = Math.abs(x);
    const onArm = a > L.shoulderX + 0.02 && y > L.chestY - 0.04;
    const hand = a > L.wristX - 0.01;
    if (hand) continue; // never touch the hands
    let r = d[o];
    let g = d[o + 1];
    let b = d[o + 2];
    let cloth = 0;
    const upper = y >= waist || onArm;
    if (upper && repaintTop && y < L.neckY + 0.06) {
      // skin first (replaces the painted camisole), then the new top
      r = skin[0];
      g = skin[1];
      b = skin[2];
    }
    if (!upper && repaintLegs) {
      r = skin[0];
      g = skin[1];
      b = skin[2];
      const { garment, briefs } = legCoverage(opts.legs, L, x, y);
      const c = Math.max(garment, briefs);
      const k = trim(c);
      r += (legRgb[0] * k - r) * c;
      g += (legRgb[1] * k - g) * c;
      b += (legRgb[2] * k - b) * c;
      cloth = c;
    }
    if (repaintTop && y < L.neckY + 0.06) {
      const c = topCoverage(opts.top, L, x, y, z);
      const k = trim(c);
      r += (topRgb[0] * k - r) * c;
      g += (topRgb[1] * k - g) * c;
      b += (topRgb[2] * k - b) * c;
      cloth = Math.max(cloth, c);
    }
    d[o] = r;
    d[o + 1] = g;
    d[o + 2] = b;
    d[o + 3] = 255;
    md[o] = md[o + 1] = md[o + 2] = cloth * 255;
  }
  ctx.putImageData(img, 0, 0);
  mctx.putImageData(mimg, 0, 0);
  return { canvas, mask: maskCanvas };
}

/**
 * Grow a soft garment from her own body: copy the part of the skin mesh the
 * garment covers, weld its seams, push it outward, widen it for an oversized
 * fit and relax it so it drapes instead of clinging. The copy keeps the
 * body's skin weights, so it is bound to the same skeleton and bends with
 * her like real clothing (no stiff pieces, no gaps at the joints).
 */
export function buildHoodieShell(sources: THREE.SkinnedMesh[], L: BodyLandmarks, color: string): THREE.SkinnedMesh | null {
  // End at the hips: below that her body splits into two legs and the cloth would too.
  const hem = L.legTopY - 0.035;
  const collar = L.neckY + 0.004;
  const cuff = L.wristX + 0.012;
  const onArm = (x: number, y: number) => Math.abs(x) > L.shoulderX + 0.02 && y > L.chestY - 0.04;
  const inside = (x: number, y: number) => (onArm(x, y) ? Math.abs(x) < cuff : y > hem && y < collar);

  const pos: number[] = [];
  const skinIndex: number[] = [];
  const skinWeight: number[] = [];
  const index: number[] = [];
  const weld: number[] = []; // vertex → welded id
  const weldKey = new Map<string, number>();
  let src: THREE.SkinnedMesh | null = null;

  for (const mesh of sources) {
    const g = mesh.geometry;
    const P = g.attributes.position as THREE.BufferAttribute;
    const SI = g.attributes.skinIndex as THREE.BufferAttribute | undefined;
    const SW = g.attributes.skinWeight as THREE.BufferAttribute | undefined;
    if (!g.index || !SI || !SW) continue;
    src ??= mesh;
    const remap = new Map<number, number>();
    const take = (i: number) => {
      let n = remap.get(i);
      if (n != null) return n;
      n = pos.length / 3;
      const x = P.getX(i);
      const y = P.getY(i);
      const z = P.getZ(i);
      pos.push(x, y, z);
      skinIndex.push(SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i));
      skinWeight.push(SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i));
      const key = `${Math.round(x * 5000)},${Math.round(y * 5000)},${Math.round(z * 5000)}`;
      let w = weldKey.get(key);
      if (w == null) {
        w = weldKey.size;
        weldKey.set(key, w);
      }
      weld.push(w);
      remap.set(i, n);
      return n;
    };
    for (let t = 0; t < g.index.count; t += 3) {
      const a = g.index.getX(t);
      const b = g.index.getX(t + 1);
      const c = g.index.getX(t + 2);
      // Take every triangle that touches the garment; points outside are pulled back to the edge
      // below, which gives a straight hem, cuffs and collar instead of a ragged one.
      if (!inside(P.getX(a), P.getY(a)) && !inside(P.getX(b), P.getY(b)) && !inside(P.getX(c), P.getY(c))) continue;
      // skip the hands and anything far outside
      if ([a, b, c].some((i) => Math.abs(P.getX(i)) > cuff + 0.03 || P.getY(i) > collar + 0.03 || (!onArm(P.getX(i), P.getY(i)) && P.getY(i) < hem - 0.05))) continue;
      index.push(take(a), take(b), take(c));
    }
  }
  if (!src || !index.length) return null;

  // Work on welded points so UV seams don't open up when the surface moves.
  const W = weldKey.size;
  const wp = new Float32Array(W * 3);
  const rest = new Float32Array(W * 3);
  for (let i = 0; i < weld.length; i++) {
    const w = weld[i] * 3;
    let x = pos[i * 3];
    let y = pos[i * 3 + 1];
    // clamp to the garment's edges
    if (onArm(x, y)) x = Math.sign(x) * Math.min(Math.abs(x), cuff);
    else y = Math.min(collar, Math.max(hem, y));
    wp[w] = rest[w] = x;
    wp[w + 1] = rest[w + 1] = y;
    wp[w + 2] = rest[w + 2] = pos[i * 3 + 2];
  }
  const neighbours: Set<number>[] = Array.from({ length: W }, () => new Set<number>());
  for (let t = 0; t < index.length; t += 3) {
    const a = weld[index[t]];
    const b = weld[index[t + 1]];
    const c = weld[index[t + 2]];
    neighbours[a].add(b).add(c);
    neighbours[b].add(a).add(c);
    neighbours[c].add(a).add(b);
  }
  const normals = new Float32Array(W * 3);
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();
  const computeNormals = () => {
    normals.fill(0);
    for (let t = 0; t < index.length; t += 3) {
      const a = weld[index[t]] * 3;
      const b = weld[index[t + 1]] * 3;
      const c = weld[index[t + 2]] * 3;
      e1.set(wp[b] - wp[a], wp[b + 1] - wp[a + 1], wp[b + 2] - wp[a + 2]);
      e2.set(wp[c] - wp[a], wp[c + 1] - wp[a + 1], wp[c + 2] - wp[a + 2]);
      fn.crossVectors(e1, e2);
      for (const v of [a, b, c]) {
        normals[v] += fn.x;
        normals[v + 1] += fn.y;
        normals[v + 2] += fn.z;
      }
    }
    for (let i = 0; i < W; i++) {
      const l = Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]) || 1;
      normals[i * 3] /= l;
      normals[i * 3 + 1] /= l;
      normals[i * 3 + 2] /= l;
    }
  };

  // Depth centre of the torso, to widen the body around.
  let zSum = 0;
  let zN = 0;
  for (let i = 0; i < W; i++) {
    if (!onArm(rest[i * 3], rest[i * 3 + 1])) {
      zSum += rest[i * 3 + 2];
      zN++;
    }
  }
  const cz = zN ? zSum / zN : 0;
  const torsoSpan = Math.max(0.05, collar - hem);

  computeNormals();
  for (let i = 0; i < W; i++) {
    const o = i * 3;
    const arm = onArm(rest[o], rest[o + 1]);
    // looser towards the hem and the cuffs
    const down = arm ? Math.min(1, Math.max(0, (Math.abs(rest[o]) - L.shoulderX) / Math.max(0.05, cuff - L.shoulderX))) : Math.min(1, Math.max(0, (collar - rest[o + 1]) / torsoSpan));
    const puff = arm ? 0.024 + 0.02 * down : 0.034 + 0.03 * down;
    wp[o] += normals[o] * puff;
    wp[o + 1] += normals[o + 1] * puff;
    wp[o + 2] += normals[o + 2] * puff;
    if (!arm) {
      wp[o] *= 1 + 0.17 * down;
      wp[o + 2] = cz + (wp[o + 2] - cz) * (1 + 0.26 * down);
    } else {
      // sleeves hang a little: widen across the arm, not along it
      wp[o + 1] -= 0.006 * down;
    }
  }
  // Relax: average each point with its neighbours so the cloth drapes over her shape.
  const tmp = new Float32Array(W * 3);
  for (let pass = 0; pass < 26; pass++) {
    for (let i = 0; i < W; i++) {
      const nb = neighbours[i];
      let x = 0;
      let y = 0;
      let z = 0;
      for (const j of nb) {
        x += wp[j * 3];
        y += wp[j * 3 + 1];
        z += wp[j * 3 + 2];
      }
      const n = nb.size || 1;
      const o = i * 3;
      // keep open edges (hem, cuffs, collar) from shrinking inward too far
      const k = nb.size < 5 ? 0.15 : 0.5;
      tmp[o] = wp[o] + (x / n - wp[o]) * k;
      tmp[o + 1] = wp[o + 1] + (y / n - wp[o + 1]) * k;
      tmp[o + 2] = wp[o + 2] + (z / n - wp[o + 2]) * k;
    }
    wp.set(tmp);
  }
  // Drape: real cloth hangs from the widest point above it instead of following every curve.
  // Per height slice, find how far the cloth reaches (side, front, back), carry the largest
  // reach downward, and push the torso out to that smooth outline.
  {
    const bins = 64;
    const binOf = (y: number) => Math.min(bins - 1, Math.max(0, Math.floor(((collar - y) / torsoSpan) * bins)));
    const reachX = new Float32Array(bins);
    const reachF = new Float32Array(bins);
    const reachB = new Float32Array(bins);
    for (let i = 0; i < W; i++) {
      const o = i * 3;
      if (onArm(rest[o], rest[o + 1])) continue;
      const b = binOf(wp[o + 1]);
      const dz = (wp[o + 2] - cz) * L.front;
      reachX[b] = Math.max(reachX[b], Math.abs(wp[o]));
      if (dz > 0) reachF[b] = Math.max(reachF[b], dz);
      else reachB[b] = Math.max(reachB[b], -dz);
    }
    for (const reach of [reachX, reachF, reachB]) {
      for (let b = 1; b < bins; b++) reach[b] = Math.max(reach[b], reach[b - 1] * 0.995); // hang straight down
      for (let pass = 0; pass < 3; pass++) for (let b = 1; b < bins - 1; b++) reach[b] = (reach[b - 1] + reach[b] * 2 + reach[b + 1]) / 4;
    }
    for (let i = 0; i < W; i++) {
      const o = i * 3;
      if (onArm(rest[o], rest[o + 1])) continue;
      const y = wp[o + 1];
      const b = binOf(y);
      // fade the effect out towards the collar so the neckline stays fitted
      const fade = Math.min(1, Math.max(0, (collar - 0.025 - y) / 0.09));
      if (fade <= 0) continue;
      const dz = (wp[o + 2] - cz) * L.front;
      const rx = reachX[b] + 0.012;
      const rz = (dz > 0 ? reachF[b] : reachB[b]) + 0.012;
      // a rounded-box outline (flatter front and back than an ellipse) so nothing pokes through
      const q = Math.pow(Math.pow(Math.abs(wp[o]) / rx, 4) + Math.pow(Math.abs(dz) / rz, 4), 0.25);
      if (q >= 1 || q < 1e-4) continue;
      const k = 1 + (1 / q - 1) * fade;
      wp[o] *= k;
      wp[o + 2] = cz + dz * k * L.front;
    }
    // soften the result a little
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < W; i++) {
        const nb = neighbours[i];
        let x = 0;
        let y = 0;
        let z = 0;
        for (const j of nb) {
          x += wp[j * 3];
          y += wp[j * 3 + 1];
          z += wp[j * 3 + 2];
        }
        const n = nb.size || 1;
        const o = i * 3;
        const k = nb.size < 5 ? 0.1 : 0.35;
        tmp[o] = wp[o] + (x / n - wp[o]) * k;
        tmp[o + 1] = wp[o + 1] + (y / n - wp[o + 1]) * k;
        tmp[o + 2] = wp[o + 2] + (z / n - wp[o + 2]) * k;
      }
      wp.set(tmp);
    }
  }
  // Relaxing shrinks the surface: push it back out so it never dips under her skin.
  computeNormals();
  for (let i = 0; i < W; i++) {
    const o = i * 3;
    const arm = onArm(rest[o], rest[o + 1]);
    const d = (wp[o] - rest[o]) * normals[o] + (wp[o + 1] - rest[o + 1]) * normals[o + 1] + (wp[o + 2] - rest[o + 2]) * normals[o + 2];
    if (!arm) continue; // the torso is already outside her body from the drape step
    const want = 0.02;
    if (d < want) {
      wp[o] += normals[o] * (want - d);
      wp[o + 1] += normals[o + 1] * (want - d);
      wp[o + 2] += normals[o + 2] * (want - d);
    }
  }
  // Straight edges: hem and cuffs end on a clean line.
  for (let i = 0; i < W; i++) {
    const o = i * 3;
    if (onArm(rest[o], rest[o + 1])) {
      if (Math.abs(rest[o]) >= cuff - 1e-5) wp[o] = Math.sign(rest[o]) * (cuff + 0.004);
    } else if (rest[o + 1] <= hem + 1e-5) {
      wp[o + 1] = hem;
    }
  }
  computeNormals();

  const count = weld.length;
  const outPos = new Float32Array(count * 3);
  const outNor = new Float32Array(count * 3);
  const outCol = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const w = weld[i] * 3;
    outPos.set([wp[w], wp[w + 1], wp[w + 2]], i * 3);
    outNor.set([normals[w], normals[w + 1], normals[w + 2]], i * 3);
    // ribbed bands at the hem, cuffs and collar
    const arm = onArm(rest[w], rest[w + 1]);
    const edge = arm ? cuff - Math.abs(rest[w]) : Math.min(rest[w + 1] - hem, collar - rest[w + 1]);
    const shade = edge < 0.028 ? 0.74 : 1;
    outCol.set([shade, shade, shade], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(outNor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(outCol, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
  geo.setIndex(index);

  const c = new THREE.Color(color);
  const mat = new MToonMaterial({ color: c, shadeColorFactor: c.clone().multiplyScalar(0.68) });
  mat.shadingToonyFactor = 0.45;
  mat.shadingShiftFactor = -0.05;
  mat.vertexColors = true;
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.name = 'Hoodie';
  mesh.frustumCulled = false;
  mesh.bind(src.skeleton, src.bindMatrix);
  return mesh;
}
