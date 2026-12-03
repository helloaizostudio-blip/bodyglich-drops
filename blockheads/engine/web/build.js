// Geometry helpers for sets and props.
import * as THREE from 'three';
import { mat } from './materials.js';

const geoCache = new Map();
function boxGeo(w, h, d) {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(k);
}
// Builder bound to a parent group and default pop group
export function builder(parent, group) {
  const api = {
    group,
    parent,
    box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
      const m = new THREE.Mesh(boxGeo(w, h, d), o.material || mat(color, o.group ?? api.group, o));
      m.position.set(x, y, z);
      if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
      m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
      (o.parent || api.parent).add(m);
      return m;
    },
    // box positioned by its bottom (y = floor)
    block(w, h, d, color, x, y, z, o) { return api.box(w, h, d, color, x, y + h / 2, z, o); },
    mesh(geo, color, x = 0, y = 0, z = 0, o = {}) {
      const m = new THREE.Mesh(geo, o.material || mat(color, o.group ?? api.group, o));
      m.position.set(x, y, z); m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true;
      (o.parent || api.parent).add(m); return m;
    },
    sub(name, x = 0, y = 0, z = 0, ry = 0, group) {
      const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); g.rotation.y = ry;
      (api.parent).add(g);
      return builder(g, group ?? api.group);
    },
  };
  return api;
}

export function textTexture(lines, o = {}) {
  const W = o.w || 512, H = o.h || 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = o.bg || '#ffffff'; x.fillRect(0, 0, W, H);
  if (o.border) { x.strokeStyle = o.border; x.lineWidth = W * 0.03; x.strokeRect(W * 0.03, H * 0.05, W * 0.94, H * 0.9); }
  x.fillStyle = o.fg || '#111'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const L = Array.isArray(lines) ? lines : [lines];
  const fs = o.size || Math.min(H / (L.length + 0.6), W / (Math.max(...L.map((s) => s.length)) * 0.62));
  x.font = `${o.weight || 900} ${fs}px ${o.font || 'Arial Black, Impact, sans-serif'}`;
  L.forEach((s, i) => x.fillText(s, W / 2, H / 2 + (i - (L.length - 1) / 2) * fs * 1.08));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function canvasTexture(W, H, draw, repeat) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  draw(c.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
