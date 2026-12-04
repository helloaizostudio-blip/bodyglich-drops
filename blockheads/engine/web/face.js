// Procedural cartoon face drawn into a CanvasTexture on the front of the head cube.
import * as THREE from 'three';

export const EXPRESSIONS = ['grin', 'blank', 'wonder', 'teary', 'sadsmile', 'neutral', 'happy', 'sad', 'angry', 'shocked', 'scared', 'smirk', 'crying',
  'talking', 'determined', 'worried', 'laugh', 'sleepy', 'suspicious'];

// brow: [y offset (+ = up), inner tilt (+ = inner end up => sad/worried, - = angry)], eye: openness scale,
// pupil: size scale, lid: top lid cover 0..1, mouth: shape id, curve: smile(+)/frown(-)
const P = {
  neutral:    { brow: [0, 0], eye: 1, pupil: 1, lid: 0.05, mouth: 'line', curve: 0.25 },
  talking:    { brow: [0.02, 0], eye: 1, pupil: 1, lid: 0.05, mouth: 'line', curve: 0.2 },
  happy:      { brow: [0.05, 0.05], eye: 1, pupil: 1, lid: 0, mouth: 'grin', curve: 1, cheekSquint: 0.35 },
  laugh:      { brow: [0.07, 0.1], eye: 0, pupil: 1, lid: 0, mouth: 'grin', curve: 1, happyEyes: true },
  sad:        { brow: [0.02, 0.5], eye: 0.85, pupil: 1.05, lid: 0.25, mouth: 'frown', curve: -0.8 },
  angry:      { brow: [-0.06, -0.65], eye: 0.8, pupil: 0.95, lid: 0.35, mouth: 'teeth', curve: -0.5 },
  shocked:    { brow: [0.13, 0.15], eye: 1.35, pupil: 0.62, lid: 0, mouth: 'O', curve: 0 },
  scared:     { brow: [0.1, 0.6], eye: 1.25, pupil: 0.55, lid: 0, mouth: 'wobble', curve: -0.4 },
  smirk:      { brow: [0.02, 0], eye: 0.85, pupil: 1, lid: 0.35, mouth: 'smirk', curve: 0.6, browAsym: 0.1 },
  crying:     { brow: [0.03, 0.7], eye: 0.55, pupil: 1, lid: 0.35, mouth: 'cry', curve: -0.9, tears: true },
  determined: { brow: [-0.03, -0.35], eye: 0.9, pupil: 1, lid: 0.2, mouth: 'line', curve: -0.1 },
  worried:    { brow: [0.05, 0.5], eye: 1.05, pupil: 0.85, lid: 0.05, mouth: 'wobble', curve: -0.3 },
  sleepy:     { brow: [-0.02, 0.1], eye: 0.4, pupil: 1, lid: 0.6, mouth: 'line', curve: 0 },
  grin:       { brow: [-0.04, -0.55], eye: 0.75, pupil: 0.8, lid: 0.4, mouth: 'grinEvil', curve: 1, browAsym: 0.06 },
  blank:      { brow: [0, 0], eye: 0.9, pupil: 0.45, lid: 0.2, mouth: 'line', curve: 0, dull: true },
  wonder:     { brow: [0.1, 0.25], eye: 1.25, pupil: 1.15, lid: 0, mouth: 'O', curve: 0.3, sparkle: true },
  teary:      { brow: [0.03, 0.6], eye: 0.95, pupil: 1.1, lid: 0.2, mouth: 'frown', curve: -0.4, wet: true },
  sadsmile:   { brow: [0.03, 0.55], eye: 0.85, pupil: 1.1, lid: 0.25, mouth: 'line', curve: 0.55, wet: true },
  suspicious: { brow: [-0.02, -0.3], eye: 0.6, pupil: 1, lid: 0.45, mouth: 'line', curve: -0.15, browAsym: -0.08 },
};

export class Face {
  constructor(look) {
    this.look = look;
    this.size = 256;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = this.size;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    this.key = '';
  }
  // state: {expr, blink 0..1 (1 closed), mouth 0..1 open, gx, gy (-1..1 gaze)}
  update(st) {
    const q = (v, n) => Math.round(v * n) / n;
    const key = [st.expr, q(st.blink, 4), q(st.mouth, 6), q(st.gx, 5), q(st.gy, 5), q(st.tearT || 0, 8)].join('|');
    if (key === this.key) return;
    this.key = key;
    this.draw(st);
    this.tex.needsUpdate = true;
  }
  draw(st) {
    const c = this.ctx, S = this.size, L = this.look;
    const p = P[st.expr] || P.neutral;
    c.fillStyle = L.skin; c.fillRect(0, 0, S, S);
    const ink = '#1d1a1a';
    // cheeks blush
    if (L.blush) {
      c.fillStyle = 'rgba(240,110,110,0.45)';
      ell(c, S * 0.2, S * 0.64, S * 0.075, S * 0.04); c.fill();
      ell(c, S * 0.8, S * 0.64, S * 0.075, S * 0.04); c.fill();
    }
    if (L.freckles) {
      c.fillStyle = 'rgba(120,70,40,0.55)';
      for (const [x, y] of [[0.18, 0.6], [0.23, 0.63], [0.2, 0.66], [0.77, 0.6], [0.82, 0.63], [0.8, 0.66]]) { ell(c, x * S, y * S, 3.2, 3.2); c.fill(); }
    }
    // eyes
    const ey = S * 0.47, ex = S * 0.25, ew = S * 0.095, eh = S * 0.12 * p.eye;
    const open = (1 - st.blink);
    for (const side of [-1, 1]) {
      const cx = S / 2 + side * ex;
      if (p.happyEyes || open < 0.18) {
        // closed / happy arcs
        c.strokeStyle = ink; c.lineWidth = S * 0.03; c.lineCap = 'round';
        c.beginPath();
        if (p.happyEyes) c.arc(cx, ey + S * 0.02, ew, Math.PI * 1.1, Math.PI * 1.9);
        else if (p.tears) c.arc(cx, ey - S * 0.02, ew * 0.9, Math.PI * 0.15, Math.PI * 0.85);
        else { c.moveTo(cx - ew, ey); c.quadraticCurveTo(cx, ey + S * 0.025, cx + ew, ey); }
        c.stroke();
        continue;
      }
      const h = eh * Math.max(0.15, open);
      // sclera
      c.fillStyle = '#fbfbf7'; ell(c, cx, ey, ew, h); c.fill();
      c.lineWidth = S * 0.016; c.strokeStyle = ink; c.stroke();
      // pupil
      c.save(); ell(c, cx, ey, ew, h); c.clip();
      const pr = ew * 0.62 * p.pupil;
      const px = cx + st.gx * ew * 0.35, py = ey + st.gy * h * 0.3 + (p.pupil < 0.8 ? 0 : h * 0.08);
      c.fillStyle = L.eyeColor || '#2a1d17'; ell(c, px, py, pr, pr * 1.18); c.fill();
      c.fillStyle = '#060606'; ell(c, px, py, pr * 0.55, pr * 0.65); c.fill();
      c.fillStyle = '#ffffff'; ell(c, px - pr * 0.35, py - pr * 0.45, pr * 0.28, pr * 0.28); c.fill();
      if (p.sparkle) { c.fillStyle = '#ffffff'; ell(c, px + pr * 0.4, py + pr * 0.35, pr * 0.16, pr * 0.16); c.fill(); ell(c, px - pr * 0.1, py + pr * 0.1, pr * 0.08, pr * 0.08); c.fill(); }
      if (p.wet) { c.fillStyle = 'rgba(160,210,255,0.85)'; ell(c, cx, ey + h * 0.75, ew * 0.8, h * 0.25); c.fill(); }
      if (p.dull) { c.fillStyle = 'rgba(200,200,200,0.55)'; ell(c, cx, ey, ew, h); c.fill(); }
      c.restore();
      // eyelid (skin) from top
      const lid = Math.max(p.lid, st.blink * 0.9);
      if (lid > 0.01) {
        c.fillStyle = L.skin;
        const ang = (p.brow[1] < 0 ? -1 : p.brow[1] > 0.3 ? 1 : 0) * side * h * 0.35;
        c.beginPath();
        c.moveTo(cx - ew * 1.2, ey - h * 1.2);
        c.lineTo(cx + ew * 1.2, ey - h * 1.2);
        c.lineTo(cx + ew * 1.2, ey - h + 2 * h * lid - ang);
        c.lineTo(cx - ew * 1.2, ey - h + 2 * h * lid + ang);
        c.closePath(); c.fill();
        c.strokeStyle = ink; c.lineWidth = S * 0.016;
        c.beginPath(); c.moveTo(cx - ew, ey - h + 2 * h * lid + ang * 0.8); c.lineTo(cx + ew, ey - h + 2 * h * lid - ang * 0.8); c.stroke();
      }
      if (p.cheekSquint) { c.fillStyle = L.skin; ell(c, cx, ey + h * 1.25, ew * 1.3, h * 0.55); c.fill(); }
      // lashes
      if (L.lashes) {
        c.strokeStyle = ink; c.lineWidth = S * 0.014;
        c.beginPath(); c.moveTo(cx + side * ew * 0.85, ey - h * 0.55); c.lineTo(cx + side * ew * 1.25, ey - h * 0.95); c.stroke();
      }
    }
    // tears
    if (p.tears) {
      const tt = st.tearT || 0;
      c.fillStyle = 'rgba(90,170,255,0.92)';
      for (const side of [-1, 1]) {
        const cx = S / 2 + side * ex;
        c.fillRect(cx - S * 0.025, ey + S * 0.03, S * 0.05, S * 0.36);
        const dy = ((tt + (side > 0 ? 0.5 : 0)) % 1) * S * 0.3;
        ell(c, cx, ey + S * 0.1 + dy, S * 0.035, S * 0.045); c.fill();
      }
    }
    // brows
    const by = S * 0.29 - p.brow[0] * S;
    c.strokeStyle = L.browColor || ink; c.lineCap = 'round'; c.lineWidth = S * 0.042;
    for (const side of [-1, 1]) {
      const cx = S / 2 + side * ex;
      const tilt = p.brow[1] * S * 0.07;
      const asym = (p.browAsym || 0) * S * (side > 0 ? 1 : 0);
      c.beginPath();
      c.moveTo(cx - side * ew * 1.15, by - tilt - asym); // inner end
      c.lineTo(cx + side * ew * 1.15, by + tilt * 0.4 - asym * 0.6);
      c.stroke();
    }
    // accessories under mouth layer
    if (L.moustache === 'thin') {
      c.strokeStyle = L.hair || '#222'; c.lineWidth = S * 0.025; c.lineCap = 'round';
      c.beginPath(); c.moveTo(S * 0.5, S * 0.665); c.quadraticCurveTo(S * 0.38, S * 0.63, S * 0.27, S * 0.6); c.stroke();
      c.beginPath(); c.moveTo(S * 0.5, S * 0.665); c.quadraticCurveTo(S * 0.62, S * 0.63, S * 0.73, S * 0.6); c.stroke();
    } else if (L.moustache) {
      c.fillStyle = L.hair || '#222';
      c.beginPath();
      c.moveTo(S * 0.5, S * 0.655);
      c.quadraticCurveTo(S * 0.36, S * 0.61, S * 0.3, S * 0.69);
      c.quadraticCurveTo(S * 0.4, S * 0.67, S * 0.5, S * 0.69);
      c.quadraticCurveTo(S * 0.6, S * 0.67, S * 0.7, S * 0.69);
      c.quadraticCurveTo(S * 0.64, S * 0.61, S * 0.5, S * 0.655);
      c.fill();
    }
    // mouth
    this.mouth(c, S, p, st.mouth, ink, L);
    if (L.bindi) { c.fillStyle = '#d0142c'; ell(c, S / 2, S * 0.3, S * 0.022, S * 0.022); c.fill(); }
    if (L.glasses) {
      c.strokeStyle = '#151515'; c.lineWidth = S * 0.02;
      for (const side of [-1, 1]) { c.strokeRect(S / 2 + side * ex - ew * 1.45, ey - S * 0.11, ew * 2.9, S * 0.21); }
      c.beginPath(); c.moveTo(S / 2 - ex + ew * 1.45, ey - S * 0.04); c.lineTo(S / 2 + ex - ew * 1.45, ey - S * 0.04); c.stroke();
    }
    if (L.shades) {
      c.fillStyle = '#0b0b0d';
      c.beginPath(); c.roundRect(S * 0.1, ey - S * 0.09, S * 0.8, S * 0.15, S * 0.04); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(S * 0.18, ey - S * 0.06, S * 0.12, S * 0.025); c.fillRect(S * 0.6, ey - S * 0.06, S * 0.12, S * 0.025);
    }
  }
  mouth(c, S, p, open, ink, L) {
    const mx = S / 2, my = S * 0.74, mw = S * 0.15;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const lip = L.lip || '#7a2b2b';
    const inner = '#3a1014';
    if (p.mouth === 'grinEvil') {
      const w = mw * 1.45, h = S * (0.06 + 0.08 * open);
      c.fillStyle = '#fbfbf5'; c.strokeStyle = ink; c.lineWidth = S * 0.022;
      c.beginPath(); c.moveTo(mx - w, my - S * 0.05); c.quadraticCurveTo(mx, my + h * 0.2, mx + w, my - S * 0.07);
      c.quadraticCurveTo(mx + w * 0.5, my + h * 1.4, mx, my + h * 1.2); c.quadraticCurveTo(mx - w * 0.6, my + h * 1.2, mx - w, my - S * 0.05);
      c.fill(); c.stroke();
      c.lineWidth = S * 0.01; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(mx + i * w * 0.25, my - S * 0.02); c.lineTo(mx + i * w * 0.25, my + h * 0.9); c.stroke(); }
      return;
    }
    if (open > 0.08 || ['grin', 'O', 'teeth', 'cry'].includes(p.mouth)) {
      let w = mw, h = S * (0.03 + 0.13 * open);
      if (p.mouth === 'O') { w = mw * 0.55; h = S * (0.1 + 0.05 * open); }
      if (p.mouth === 'grin') { w = mw * 1.25; h = S * (0.07 + 0.08 * open); }
      if (p.mouth === 'cry') { w = mw * 1.1; h = S * (0.06 + 0.07 * open); }
      if (p.mouth === 'teeth' || p.mouth === 'wobble') { w = mw * 1.1; h = S * (0.04 + 0.1 * open); }
      c.fillStyle = inner; c.strokeStyle = ink; c.lineWidth = S * 0.022;
      c.beginPath();
      if (p.mouth === 'grin') { // D shape
        c.moveTo(mx - w, my - h * 0.35); c.lineTo(mx + w, my - h * 0.35);
        c.quadraticCurveTo(mx + w, my + h * 1.1, mx, my + h * 1.1);
        c.quadraticCurveTo(mx - w, my + h * 1.1, mx - w, my - h * 0.35);
      } else if (p.mouth === 'cry' || p.mouth === 'frown') { // upside-down D
        c.moveTo(mx - w, my + h * 0.6); c.quadraticCurveTo(mx - w, my - h * 0.9, mx, my - h * 0.9);
        c.quadraticCurveTo(mx + w, my - h * 0.9, mx + w, my + h * 0.6); c.closePath();
      } else {
        const curve = p.curve * S * 0.03;
        c.ellipse(mx, my + curve * 0.3, w * (p.mouth === 'O' ? 1 : 0.85), h, 0, 0, Math.PI * 2);
      }
      c.fill(); c.stroke();
      // teeth / tongue
      c.save(); c.clip();
      if (p.mouth === 'grin' || p.mouth === 'teeth' || p.mouth === 'wobble') { c.fillStyle = '#fbfbf5'; c.fillRect(mx - w, my - h * 1.2, w * 2, h * (p.mouth === 'grin' ? 0.75 : 0.7)); }
      if (p.mouth === 'teeth' && open < 0.3) { c.fillRect(mx - w, my - h, w * 2, h * 2); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(mx - w, my); c.lineTo(mx + w, my); c.stroke(); }
      c.fillStyle = '#d0505a'; ell(c, mx, my + h * 0.9, w * 0.55, h * 0.45); c.fill();
      c.restore();
      return;
    }
    // closed mouths
    c.strokeStyle = ink; c.lineWidth = S * 0.026;
    c.beginPath();
    if (p.mouth === 'smirk') {
      c.moveTo(mx - mw * 0.8, my + S * 0.005); c.quadraticCurveTo(mx + mw * 0.2, my + S * 0.03, mx + mw * 0.95, my - S * 0.045);
    } else if (p.mouth === 'wobble') {
      c.moveTo(mx - mw, my); for (let i = 1; i <= 6; i++) c.lineTo(mx - mw + (2 * mw * i) / 6, my + (i % 2 ? -1 : 1) * S * 0.015);
    } else {
      const k = p.curve * S * 0.07;
      c.moveTo(mx - mw, my - k * 0.3); c.quadraticCurveTo(mx, my + k, mx + mw, my - k * 0.3);
    }
    c.stroke();
  }
}
function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); }
