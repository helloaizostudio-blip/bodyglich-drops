// Blocky humanoid built from boxes with a simple joint hierarchy.
import * as THREE from 'three';
import { mat } from './materials.js';
import { Face } from './face.js';
import { resolveLook } from './looks.js';

const BUILDS = {
  //       leg  legW  torsoH torsoW torsoD arm  armW head
  adult:  { L: 1.95, lw: 0.92, T: 1.95, tw: 2.0, td: 1.02, A: 1.9, aw: 0.82, H: 1.42 },
  stocky: { L: 1.85, lw: 0.98, T: 1.95, tw: 2.15, td: 1.25, A: 1.85, aw: 0.86, H: 1.42 },
  tall:   { L: 2.35, lw: 0.86, T: 2.25, tw: 1.9, td: 0.95, A: 2.25, aw: 0.76, H: 1.34 },
  kid:    { L: 1.35, lw: 0.86, T: 1.5, tw: 1.75, td: 0.95, A: 1.45, aw: 0.74, H: 1.5 },
};

const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
};

export class Character {
  constructor(id, lookIn) {
    this.id = id;
    const look = (this.look = resolveLook(lookIn, id));
    const B = (this.B = { ...BUILDS[look.build || 'adult'] });
    const g = id; // pop group
    const M = (c, o) => mat(c, g, o);
    const skin = M(look.skin), shirt = M(look.shirt), pants = M(look.pants), shoes = M(look.shoes || '#222'), sole = M(look.sole || '#eee');
    const hair = M(look.hair || '#222');

    this.root = new THREE.Group(); this.root.name = id;
    this.tilt = new THREE.Group(); this.root.add(this.tilt);
    this.hips = new THREE.Group(); this.hips.position.y = B.L; this.tilt.add(this.hips);

    // legs
    this.legs = {};
    for (const [side, sx] of [['L', 1], ['R', -1]]) {
      const piv = new THREE.Group(); piv.position.set(sx * (B.lw / 2 + 0.03), 0, 0);
      piv.add(box(B.lw, B.L - 0.28, B.lw * 1.02, pants, 0, -(B.L - 0.28) / 2, 0));
      piv.add(box(B.lw * 1.04, 0.2, B.lw * 1.3, shoes, 0, -B.L + 0.2 + 0.08, 0.1));
      piv.add(box(B.lw * 1.06, 0.1, B.lw * 1.34, sole, 0, -B.L + 0.05, 0.1));
      this.hips.add(piv); this.legs[side] = piv;
    }
    // kurta / skirt hangs from hips
    if (look.kurta) {
      const k = box(B.tw * 1.04, 1.0, B.td * 1.08, shirt, 0, -0.42, 0); k.name = 'kurta'; this.hips.add(k);
    }
    // torso
    this.torso = new THREE.Group(); this.hips.add(this.torso);
    this.torso.add(box(B.tw, B.T, B.td, shirt, 0, B.T / 2, 0));
    if (look.belt) this.torso.add(box(B.tw * 1.02, 0.16, B.td * 1.03, M(look.belt), 0, 0.1, 0));
    if (look.stripe) this.torso.add(box(B.tw * 1.01, 0.22, B.td * 1.01, M(look.shirt2 || '#fff'), 0, B.T * 0.55, 0));
    if (look.collar) {
      const cm = M(look.collarColor || look.shirt);
      for (const sx of [-1, 1]) { const c = box(0.42, 0.12, 0.3, cm, sx * 0.25, B.T - 0.02, B.td / 2 - 0.05); c.rotation.z = sx * 0.35; this.torso.add(c); }
    }
    if (look.hoodie) {
      this.torso.add(box(B.tw * 0.7, 0.5, 0.35, shirt, 0, B.T - 0.15, -B.td / 2 - 0.12)); // hood
      this.torso.add(box(B.tw * 0.6, 0.45, 0.06, M(look.shirt2 || '#fff'), 0, B.T * 0.35, B.td / 2 + 0.02)); // pocket
      for (const sx of [-1, 1]) this.torso.add(box(0.07, 0.5, 0.07, M(look.shirt2 || '#fff'), sx * 0.22, B.T - 0.35, B.td / 2 + 0.04)); // strings
    }
    if (look.dupatta) { const d = box(0.38, B.T * 1.25, B.td * 1.12, M(look.dupatta), 0.2, B.T * 0.52, 0); d.rotation.z = 0.62; this.torso.add(d); }
    if (look.suit) { // lapels + shirt front + tie
      this.torso.add(box(0.7, B.T * 0.55, 0.06, M(look.shirt2 || '#fff'), 0, B.T * 0.72, B.td / 2 + 0.01));
      if (look.tie) this.torso.add(box(0.2, B.T * 0.5, 0.08, M(look.tie), 0, B.T * 0.68, B.td / 2 + 0.04));
      for (const sx of [-1, 1]) { const l = box(0.32, B.T * 0.6, 0.08, M(look.shirt), sx * 0.38, B.T * 0.68, B.td / 2 + 0.05); l.rotation.z = -sx * 0.25; this.torso.add(l); }
      for (const y of [0.25, 0.45]) this.torso.add(box(0.12, 0.12, 0.06, M('#222'), 0.12, B.T * y, B.td / 2 + 0.03));
    }
    if (look.scarf) {
      this.torso.add(box(B.tw * 0.62, 0.36, B.td * 0.9, M(look.scarf), 0, B.T - 0.05, 0));
      const e = box(0.4, 1.0, 0.12, M(look.scarf), 0.35, B.T - 0.6, B.td / 2 + 0.08); e.rotation.z = 0.12; this.torso.add(e);
    }
    if (look.badge) this.torso.add(box(0.28, 0.32, 0.06, M('#c9b037', { emissive: '#3a2f00' }), 0.5, B.T * 0.72, B.td / 2 + 0.02));
    // neck + head
    this.neck = new THREE.Group(); this.neck.position.y = B.T; this.torso.add(this.neck);
    this.neck.add(box(0.55, 0.2, 0.55, skin, 0, 0.06, 0));
    const H = B.H, hw = H * 1.08, hh = H, hd = H * 0.97;
    this.headSize = [hw, hh, hd];
    this.face = new Face(look);
    const faceMat = mat('#ffffff', g, { map: this.face.tex });
    const head = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), [skin, skin, skin, skin, faceMat, skin]);
    head.position.y = 0.12 + hh / 2; head.castShadow = true; head.receiveShadow = true;
    this.head = head; this.neck.add(head);
    this.buildHair(look.hairStyle || 'short', hair, M, hw, hh, hd);
    // arms
    this.arms = {}; this.hands = {};
    for (const [side, sx] of [['L', 1], ['R', -1]]) {
      const piv = new THREE.Group(); piv.position.set(sx * (B.tw / 2 + B.aw / 2 + 0.02), B.T - 0.32, 0);
      const sleeveLen = look.sleeves === 'short' ? B.A * 0.42 : B.A * 0.86;
      piv.add(box(B.aw, sleeveLen, B.aw * 1.03, shirt, 0, 0.3 - sleeveLen / 2, 0));
      piv.add(box(B.aw * 0.92, B.A - sleeveLen, B.aw * 0.95, skin, 0, 0.3 - sleeveLen - (B.A - sleeveLen) / 2, 0));
      if (look.armband && side === 'L') piv.add(box(B.aw * 1.06, 0.22, B.aw * 1.08, M(look.armband), 0, -0.25, 0));
      const hand = new THREE.Object3D(); hand.position.set(0, 0.3 - B.A + 0.1, 0.12); piv.add(hand);
      this.torso.add(piv); this.arms[side] = piv; this.hands[side] = hand;
    }
    const s = look.scale || 1;
    this.root.scale.setScalar(s);
    this.height = (B.L + B.T + 0.12 + H) * s;
  }

  buildHair(style, hair, M, hw, hh, hd) {
    const top = hh / 2, add = (m) => { this.head.add(m); return m; };
    const look = this.look;
    if (style === 'bald') return;
    if (style !== 'cap' && style !== 'guardcap') {
      add(box(hw * 1.06, 0.28, hd * 1.06, hair, 0, top + 0.1, 0));
      add(box(hw * 1.06, hh * 0.75, 0.2, hair, 0, top - hh * 0.3, -hd / 2 - 0.06));
      for (const sx of [-1, 1]) add(box(0.14, hh * 0.45, hd * 0.8, hair, sx * (hw / 2 + 0.05), top - hh * 0.15, -0.08));
    }
    if (style === 'spiky') {
      const spikes = [[-0.45, 0.15, 0.3, -0.35], [0, 0.22, 0.38, 0.1], [0.42, 0.12, 0.28, 0.4], [-0.2, 0.18, -0.25, -0.2], [0.25, 0.16, -0.2, 0.3]];
      for (const [x, h, z, r] of spikes) { const b = add(box(0.42, 0.45 + h, 0.42, hair, x * hw, top + 0.35 + h / 2, z * hd)); b.rotation.z = r; b.rotation.x = -z * 0.6; }
      // fringe
      for (const [x, w, h] of [[-0.3, 0.5, 0.26], [0.05, 0.45, 0.2], [0.35, 0.4, 0.3]]) add(box(w, h, 0.14, hair, x * hw, top - h / 2 + 0.02, hd / 2 + 0.05));
    } else if (style === 'short') {
      add(box(hw * 1.06, 0.16, 0.14, hair, 0, top - 0.05, hd / 2 + 0.05));
    } else if (style === 'bun') {
      add(box(0.7, 0.6, 0.6, hair, 0, top + 0.15, -hd / 2 - 0.1));
      add(box(hw * 0.55, 0.22, 0.14, hair, -hw * 0.25, top - 0.06, hd / 2 + 0.05)).rotation.z = 0.12;
      add(box(hw * 0.5, 0.18, 0.14, hair, hw * 0.27, top - 0.05, hd / 2 + 0.05)).rotation.z = -0.1;
    } else if (style === 'long' || style === 'ponytail') {
      if (style === 'long') add(box(hw * 1.08, hh * 1.25, 0.3, hair, 0, top - hh * 0.75, -hd / 2 - 0.1));
      else { const p = add(box(0.4, 1.1, 0.35, hair, 0, top - 0.8, -hd / 2 - 0.25)); p.rotation.x = 0.25; }
      for (const sx of [-1, 1]) add(box(0.2, hh * 0.9, 0.35, hair, sx * (hw / 2 + 0.07), top - hh * 0.4, hd * 0.2));
      add(box(hw * 1.04, 0.18, 0.14, hair, 0, top - 0.06, hd / 2 + 0.05));
    } else if (style === 'cap') {
      const cm = M(look.cap || '#2a5bd7');
      add(box(hw * 1.1, 0.42, hd * 1.1, cm, 0, top + 0.12, 0));
      add(box(hw * 1.0, 0.08, 0.7, cm, 0, top + 0.0, hd / 2 + 0.32));
      add(box(0.24, 0.24, 0.08, M('#ffffff'), 0, top + 0.15, hd / 2 + 0.06));
      add(box(hw * 1.04, hh * 0.5, 0.18, hair, 0, top - hh * 0.3, -hd / 2 - 0.05));
      for (const sx of [-1, 1]) add(box(0.12, 0.35, 0.4, hair, sx * (hw / 2 + 0.05), top - 0.2, 0.15));
    } else if (style === 'tophat') {
      const hm = M(look.hat || '#1e1f23');
      add(box(hw * 1.5, 0.12, hd * 1.5, hm, 0, top + 0.06, 0));
      add(box(hw * 0.95, 1.5, hd * 0.95, hm, 0, top + 0.85, 0));
      add(box(hw * 0.97, 0.25, hd * 0.97, M(look.hatBand || '#555'), 0, top + 0.3, 0));
      add(box(hw * 1.06, hh * 0.45, 0.18, hair, 0, top - hh * 0.28, -hd / 2 - 0.05));
      for (const sx of [-1, 1]) add(box(0.12, 0.4, 0.5, hair, sx * (hw / 2 + 0.05), top - 0.25, 0.0));
    } else if (style === 'guardcap') {
      const cm = M(look.cap || '#3a3d44');
      add(box(hw * 1.12, 0.3, hd * 1.12, cm, 0, top + 0.08, 0));
      add(box(hw * 1.3, 0.22, hd * 1.3, cm, 0, top + 0.32, -0.05));
      add(box(hw * 0.95, 0.07, 0.55, M('#111'), 0, top - 0.04, hd / 2 + 0.25));
      add(box(0.3, 0.26, 0.06, M('#c9b037', { emissive: '#2a2000' }), 0, top + 0.28, hd / 2 + 0.33));
      add(box(hw * 1.04, hh * 0.35, 0.18, hair, 0, top - hh * 0.2, -hd / 2 - 0.05));
    }
  }

  // pose: see actions.js for fields
  apply(p) {
    const r = this.root;
    r.position.set(p.x, p.y, p.z);
    r.rotation.y = p.facing;
    this.tilt.rotation.set(p.tiltX || 0, 0, p.tiltZ || 0);
    this.hips.position.y = this.B.L + (p.hipY || 0);
    this.hips.rotation.set(0, p.hipYaw || 0, 0);
    this.torso.rotation.set(p.torsoX || 0, p.torsoY || 0, p.torsoZ || 0);
    this.neck.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0, 'YXZ');
    for (const s of ['L', 'R']) {
      const a = p['arm' + s], sx = s === 'L' ? 1 : -1;
      this.arms[s].rotation.set(-a.fwd, sx * (a.twist || 0), sx * a.out, 'XZY');
      const l = p['leg' + s];
      this.legs[s].rotation.set(-l.fwd, 0, sx * (l.out || 0));
    }
    this.face.update(p.face);
  }
  worldPoint(part = 'head', out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    if (part === 'head' || part === 'face') return this.head.localToWorld(out.set(0, 0, part === 'face' ? this.headSize[2] / 2 : 0));
    if (part === 'eyes') return this.head.localToWorld(out.set(0, 0.05, this.headSize[2] / 2));
    if (part === 'chest') return this.torso.localToWorld(out.set(0, this.B.T * 0.6, 0));
    if (part === 'handL' || part === 'handR') return this.hands[part.slice(-1)].localToWorld(out.set(0, 0, 0));
    if (part === 'feet') return this.root.localToWorld(out.set(0, 0, 0));
    return this.torso.localToWorld(out.set(0, this.B.T * 0.5, 0));
  }
}
