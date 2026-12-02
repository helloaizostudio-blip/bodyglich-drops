import * as THREE from 'three';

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
