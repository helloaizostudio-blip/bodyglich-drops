import * as THREE from 'three';
import type { LegStyle, TopStyle } from './wardrobe';

/** Parts of a VRoid-style avatar that can be recoloured. '' keeps the original. */
export interface Look {
  hair: string;
  eyes: string;
  top: string;
  bottom: string;
  shoes: string;
  /** multiplied over the skin, so white = original */
  skin: string;
  /** accessories added on top of the model */
  headphones: boolean;
  buns: boolean;
  choker: boolean;
  /** glossy metallic sheen on the clothes */
  metallic: boolean;
  /** small, big-headed chibi body */
  chibi: boolean;
  /** physically-based materials and lighting instead of toon shading */
  realistic: boolean;
  /** wardrobe: which separate pieces she is wearing */
  wearCardigan: boolean;
  wearShorts: boolean;
  wearShoes: boolean;
  /** wardrobe: garments painted onto her body ('original' = the model's own) */
  paintTop: TopStyle;
  paintLegs: LegStyle;
  /** colours of the painted top, painted legwear and skirt ('' = a default that stands out from her skin) */
  paintTopColor: string;
  paintLegsColor: string;
  skirtColor: string;
  /** a skirt worn over her legs (a real mesh, generated to fit her waist) */
  skirt: SkirtStyle;
  /** an oversized hoodie worn over everything (generated meshes on her torso and arms) */
  hoodie: boolean;
  hoodieColor: string;
  /** body and face proportions; every value is -1..1 with 0 = the model's own shape */
  shape: BodyShape;
}

/** Defaults chosen to read clearly against skin and a pale backdrop. */
export const WARDROBE_DEFAULTS = { top: '#e85a94', legs: '#26262e', skirt: '#2c3558', hoodie: '#8f7ad6' };

export type SkirtStyle = 'none' | 'mini' | 'pleated' | 'long';

export interface BodyShape {
  height: number;
  head: number;
  shoulders: number;
  chest: number;
  hips: number;
  legs: number;
  limbs: number;
  eyes: number;
  eyeGap: number;
  cheeks: number;
  chin: number;
  faceWidth: number;
  /** 0 = crisp anime shading with outlines, 1 = soft gradients and no outlines */
  soft: number;
}

export const defaultShape: BodyShape = { height: 0, head: 0, shoulders: 0, chest: 0, hips: 0, legs: 0, limbs: 0, eyes: 0, eyeGap: 0, cheeks: 0, chin: 0, faceWidth: 0, soft: 0 };

export const defaultLook: Look = { hair: '', eyes: '', top: '', bottom: '', shoes: '', skin: '', headphones: false, buns: false, choker: false, metallic: false, chibi: false, realistic: false, wearCardigan: true, wearShorts: true, wearShoes: true, paintTop: 'original', paintLegs: 'original', paintTopColor: '', paintLegsColor: '', skirtColor: '', skirt: 'none', hoodie: false, hoodieColor: '', shape: { ...defaultShape } };
/** The look a fresh install starts with: pale blue bob with buns, blue eyes, white outfit, headphones. */
export const initialLook: Look = { ...defaultLook, hair: '#8cc3e6', eyes: '#3d86d8', top: '#f6f6fb', bottom: '#eceaf4', headphones: true, buns: true };
export type LookPart = 'hair' | 'eyes' | 'top' | 'bottom' | 'shoes' | 'skin';
/** Roughly the bundled model's own hair colour, for accessories when the hair is not recoloured. */
export const ORIGINAL_HAIR = '#6a4444';

/** Which materials belong to which part, by VRoid's material naming. */
export const PART_PATTERNS: Record<LookPart, RegExp> = {
  hair: /hair/i,
  eyes: /eyeiris/i,
  top: /tops|onepiece|accessory/i,
  bottom: /bottoms/i,
  shoes: /shoes/i,
  skin: /skin/i,
};

/**
 * Repaint a texture in `color` while keeping its shading and detail: each
 * pixel shades the target colour by how light it is relative to the
 * texture's average, so darker strands and folds stay darker and highlights
 * lift towards white.
 */
export function recolorImage(image: CanvasImageSource & { width: number; height: number }, color: string, maxSize = 1024): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const lightness = (i: number) => (Math.max(d[i], d[i + 1], d[i + 2]) + Math.min(d[i], d[i + 1], d[i + 2])) / 510;

  // Average lightness of the visible pixels.
  let sum = 0;
  let weight = 0;
  for (let i = 0; i < d.length; i += 16) {
    const a = d[i + 3] / 255;
    sum += lightness(i) * a;
    weight += a;
  }
  if (weight === 0) return canvas;
  const l0 = Math.min(0.97, Math.max(0.05, sum / weight));
  const headroom = Math.max(0.05, 1 / l0 - 1);
  // Canvas pixels are sRGB; THREE.Color parses hex into linear, so convert back.
  const [tr, tg, tb] = new THREE.Color(color).convertLinearToSRGB().toArray();

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const rel = lightness(i) / l0;
    if (rel <= 1) {
      const k = Math.pow(rel, 0.5);
      d[i] = tr * k * 255;
      d[i + 1] = tg * k * 255;
      d[i + 2] = tb * k * 255;
    } else {
      const t = Math.pow(Math.min(1, (rel - 1) / headroom), 0.8) * 0.55;
      d[i] = (tr + (1 - tr) * t) * 255;
      d[i + 1] = (tg + (1 - tg) * t) * 255;
      d[i + 2] = (tb + (1 - tb) * t) * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** A texture like `source` but showing `canvas`. */
export function textureFrom(source: THREE.Texture, canvas: HTMLCanvasElement): THREE.Texture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = source.colorSpace;
  tex.flipY = source.flipY;
  tex.wrapS = source.wrapS;
  tex.wrapT = source.wrapT;
  tex.minFilter = source.minFilter;
  tex.magFilter = source.magFilter;
  tex.anisotropy = source.anisotropy;
  tex.offset.copy(source.offset);
  tex.repeat.copy(source.repeat);
  tex.needsUpdate = true;
  return tex;
}
