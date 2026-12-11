// Set builders. Each set is authored in full colour; the post shader greys it out unless popped.
// Pop groups inside a set are named "<set>.<part>" (e.g. street.houses, street.house3, home.sofa).
import * as THREE from 'three';
import { builder, textTexture, canvasTexture } from './build.js';
import { buildProp } from './props.js';
import { rng } from './util.js';
import { installPop, popU } from './materials.js';

export const SET_TYPES = ['street', 'home', 'classroom', 'checkpoint', 'void'];

export function buildSet(id, P = {}) {
  const root = new THREE.Group(); root.name = 'set:' + id;
  const f = SETS[id];
  if (!f) throw new Error('unknown set ' + id);
  const info = f(root, { ...P, __mat: { installPop, popU } });
  return { group: root, ...info };
}

const tree = (b, x, z, s = 1, r = Math.random) => {
  const t = b.sub('tree', x, 0, z, r() * 3);
  t.block(0.7 * s, 4.2 * s, 0.7 * s, '#6b4a2b', 0, 0, 0);
  const greens = ['#3f8f3a', '#4ea544', '#2f7a34'];
  t.box(3.6 * s, 2.0 * s, 3.6 * s, greens[0], 0, 4.8 * s, 0);
  t.box(2.6 * s, 1.6 * s, 2.6 * s, greens[1], 0.3 * s, 6.3 * s, -0.2 * s);
  t.box(1.4 * s, 1.0 * s, 1.4 * s, greens[2], -0.2 * s, 7.4 * s, 0.2 * s);
  return t;
};

function house(b, x, z, side, w, floors, color, r, idx) {
  // side: +1 house on +x side facing -x (towards road), -1 on -x side facing +x
  const g = b.sub('house' + idx, x, 0, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, 'street.house' + idx);
  const H = floors * 6.2, D = 12;
  g.block(w, H, D, color, 0, 0, -D / 2);
  // trim bands per floor
  const trim = ['#ffffff', '#f0e6d2', '#e8e8e8'][idx % 3];
  for (let f = 1; f <= floors; f++) g.box(w + 0.3, 0.35, D + 0.3, trim, 0, f * 6.2 - 0.1, -D / 2);
  g.block(w + 0.2, 0.9, D + 0.2, trim, 0, H, -D / 2); // parapet
  g.block(w - 0.6, 0.9, D - 0.6, color, 0, H + 0.01, -D / 2); // inner (fake roof)
  // water tank
  if (r() < 0.8) { const t = g.mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.8, 10), '#1e1e1e', w * 0.25 * (r() < 0.5 ? -1 : 1), H + 1.8, -D * 0.6); }
  // door (ground floor)
  const dx = (r() - 0.5) * w * 0.4;
  g.block(2.4, 4.6, 0.3, '#7a4a28', dx, 0, 0.1);
  g.block(2.9, 0.4, 0.4, trim, dx, 4.6, 0.12);
  g.block(3.2, 0.3, 1.4, '#9a958a', dx, 0, 0.6); // step
  // windows
  for (let f = 0; f < floors; f++) {
    const y = f * 6.2 + (f === 0 ? 2.2 : 2.0);
    const xs = f === 0 ? [dx > 0 ? -w * 0.28 : w * 0.28] : [-w * 0.27, w * 0.27];
    for (const wx of xs) {
      g.block(2.4, 2.4, 0.2, '#2c3440', wx, y, 0.05);
      g.block(2.8, 0.3, 0.5, trim, wx, y - 0.3, 0.15);
      g.block(0.12, 2.4, 0.25, '#888', wx, y, 0.12);
      g.block(2.4, 0.12, 0.25, '#888', wx, y + 1.2, 0.12);
      // shutters/awning
      g.box(3.0, 0.25, 1.0, ['#d9534f', '#2a9d8f', '#e9c46a', '#264653'][(idx + f) % 4], wx, y + 2.7, 0.5, { rx: 0.35 });
    }
    if (f > 0) { // balcony
      g.block(w * 0.55, 0.3, 1.6, trim, 0, f * 6.2, 0.8);
      for (let i = 0; i < 7; i++) g.block(0.12, 1.1, 0.12, '#444', -w * 0.26 + (i * w * 0.52) / 6, f * 6.2 + 0.3, 1.5);
      g.block(w * 0.55, 0.12, 0.14, '#444', 0, f * 6.2 + 1.4, 1.5);
    }
  }
  // shop sign on some ground floors
  if (r() < 0.5) {
    const names = [['KIRANA', 'STORE'], ['CHAI', 'CORNER'], ['MOBILE', 'REPAIR'], ['SWEETS'], ['TAILOR']];
    const t = textTexture(names[idx % names.length], { w: 512, h: 160, bg: ['#ffcc00', '#ff6b35', '#3ec1d3', '#ff3f6c'][idx % 4], fg: '#1a1a1a' });
    g.box(w * 0.7, 1.4, 0.2, '#fff', 0, 5.0, 0.3, { map: t, cast: false });
  }
  return H;
}

function sky(b, P) { /* sky is global (see main) */ }

const SETS = {
  void(root) {
    const b = builder(root, 'void');
    b.box(200, 1, 200, '#b0b0b0', 0, -0.5, 0, { cast: false });
    return { light: { sun: [20, 40, 25], sunI: 2.4, hemiI: 1.3 }, fog: [60, 220], sky: true, bounds: 30 };
  },

  street(root, P) {
    const r = rng(P.seed || 7);
    const b = builder(root, 'street.ground');
    b.box(400, 1, 400, '#9a9a82', 0, -0.5, 0, { cast: false });
    const road = builder(root, 'street.road');
    road.box(12, 0.1, 260, '#5b5e66', 0, 0.05, -60, { cast: false });
    for (let z = 60; z > -180; z -= 7) road.box(0.35, 0.03, 3.2, '#f2c94c', 0, 0.12, z, { cast: false });
    const walk = builder(root, 'street.sidewalk');
    for (const sx of [-1, 1]) {
      walk.box(4.2, 0.35, 260, '#bdb6a6', sx * 8.1, 0.175, -60, { cast: false });
      // painted kerb (alternating) — a classic Indian street detail
      for (let z = 60; z > -180; z -= 2) walk.box(0.3, 0.42, 1.0, (Math.round(z / 2) % 2) ? '#111111' : '#f5d000', sx * 6.05, 0.21, z, { cast: false });
    }
    const colors = ['#f4a6c0', '#7fd1c7', '#ffd166', '#b5e48c', '#f79d65', '#a0c4ff', '#ffadad', '#cdb4db', '#9bf6ff', '#fdffb6'];
    let idx = 0;
    for (const sx of [-1, 1]) {
      let z = 40;
      while (z > -150) {
        const w = 11 + Math.floor(r() * 5);
        const floors = 1 + Math.floor(r() * 3);
        house(b, sx * 10.4, z - w / 2, sx, w, floors, colors[idx % colors.length], r, idx);
        idx++;
        z -= w + 0.6 + r() * 1.5;
      }
    }
    const trees = builder(root, 'street.trees');
    for (const sx of [-1, 1]) for (let z = 30 + sx * 6; z > -140; z -= 18 + r() * 8) tree(trees, sx * 8.6, z, 0.9 + r() * 0.3, r);
    // electric poles + wires
    const poles = builder(root, 'street.poles');
    const pz = []; for (let z = 36; z > -150; z -= 24) pz.push(z);
    for (const z of pz) {
      poles.block(0.35, 13, 0.35, '#6b6e74', -9.4, 0, z);
      poles.box(3.0, 0.25, 0.25, '#55585e', -9.4, 12.2, z);
      poles.box(0.5, 0.8, 0.5, '#888', -9.8, 11.0, z); // transformer-ish
      poles.box(1.6, 0.2, 0.3, '#55585e', -8.6, 9.6, z); // lamp arm
      poles.box(0.7, 0.25, 0.5, '#fff6c8', -7.9, 9.45, z, { emissive: '#fff2b0', ei: 0.6 });
    }
    for (let i = 0; i < pz.length - 1; i++) for (const dx of [-1.2, 0, 1.2]) {
      const len = pz[i] - pz[i + 1];
      poles.box(0.05, 0.05, len, '#1a1a1a', -9.4 + dx, 12.0 - (dx === 0 ? 0.6 : 0), pz[i] - len / 2, { cast: false });
    }
    // clouds
    const cl = builder(root, 'street.clouds');
    for (let i = 0; i < 9; i++) {
      const cx = -70 + r() * 140, cy = 45 + r() * 30, cz = -120 - r() * 60;
      cl.box(14, 4, 6, '#ffffff', cx, cy, cz, { cast: false }); cl.box(9, 4, 5, '#ffffff', cx + 4, cy + 2.5, cz + 0.5, { cast: false }); cl.box(8, 3, 5, '#ffffff', cx - 5, cy + 1.5, cz - 0.5, { cast: false });
    }
    // street furniture
    const misc = builder(root, 'street.misc');
    const auto = buildProp('autoRickshaw', 'street.auto'); auto.position.set(-4.2, 0, -26); auto.rotation.y = 0.1; root.add(auto);
    const scooter = misc.sub('scooter', 4.0, 0, -40, 0.2);
    scooter.block(0.6, 1.0, 2.6, '#e63946', 0, 0.4, 0); scooter.block(0.5, 1.4, 0.4, '#e63946', 0, 0.6, 1.1); scooter.block(1.3, 0.12, 0.12, '#222', 0, 2.0, 1.1);
    for (const z of [-1.0, 1.1]) { const w = scooter.mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), '#151515', 0, 0.45, z); w.rotation.z = Math.PI / 2; }
    misc.block(1.6, 1.6, 1.2, '#2a6fd6', 7.2, 0.35, -12); // dustbin/box
    return {
      light: { sun: [-28, 42, 22], sunI: 2.6, hemiI: 1.25 },
      fog: [45, 190], sky: true, bounds: 38, center: [0, 0, -8],
      spots: { road: [0, 0, 0], sidewalkL: [-8, 0.35, 0], sidewalkR: [8, 0.35, 0] },
    };
  },

  home(root, P) {
    const W = 26, D = 22, H = 11;
    const b = builder(root, 'home.room');
    const floorTex = canvasTexture(256, 256, (x, w, h) => { x.fillStyle = '#e8e2d4'; x.fillRect(0, 0, w, h); x.fillStyle = '#cfc6b2'; x.fillRect(0, 0, w / 2, h / 2); x.fillRect(w / 2, h / 2, w / 2, h / 2); x.strokeStyle = '#a89f8c'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); }, [W / 4, D / 4]);
    b.box(W, 0.4, D, '#ffffff', 0, -0.2, 0, { map: floorTex, cast: false });
    const wall = P.wall || '#7fc8b8', wall2 = P.wall2 || '#f2d48a';
    const walls = builder(root, 'home.walls');
    walls.box(W, H, 0.4, wall, 0, H / 2, -D / 2, { cast: false });
    walls.box(0.4, H, D, wall2, -W / 2, H / 2, 0, { cast: false });
    walls.box(0.4, H, D, wall2, W / 2, H / 2, 0, { cast: false });
    walls.box(W, 0.4, D, '#f4f1ea', 0, H, 0, { cast: false, receive: false });
    walls.box(W, 0.6, 0.5, '#e9e3d6', 0, 0.3, -D / 2 + 0.2, { cast: false }); // skirting
    // window on left wall
    const win = builder(root, 'home.window');
    win.box(0.2, 4.2, 6.2, '#cfe8ff', -W / 2 + 0.25, 5.4, -2, { emissive: '#bfe0ff', ei: 1.1, cast: false, group: 'sky' });
    for (let i = -2; i <= 2; i++) win.box(0.3, 4.2, 0.12, '#444', -W / 2 + 0.35, 5.4, -2 + i * 1.25, { cast: false });
    win.box(0.3, 0.3, 6.8, '#f5f5f5', -W / 2 + 0.4, 3.2, -2, { cast: false });
    for (const sz of [-1, 1]) win.box(0.3, 5.0, 1.4, '#c0392b', -W / 2 + 0.6, 5.6, -2 + sz * 3.6, { cast: false }); // curtains
    // door on right wall
    const door = builder(root, 'home.door');
    door.box(0.3, 7.2, 3.6, '#8a5a32', W / 2 - 0.25, 3.6, 3, { cast: false });
    door.box(0.4, 7.6, 0.3, '#f0e6d2', W / 2 - 0.3, 3.8, 1.1, { cast: false }); door.box(0.4, 7.6, 0.3, '#f0e6d2', W / 2 - 0.3, 3.8, 4.9, { cast: false });
    door.box(0.4, 0.3, 4.1, '#f0e6d2', W / 2 - 0.3, 7.5, 3, { cast: false });
    door.box(0.5, 0.2, 0.5, '#d4af37', W / 2 - 0.45, 3.6, 1.8, { cast: false });
    // sofa
    const sofa = builder(root, 'home.sofa');
    const sc = P.sofa || '#8e2c3a';
    sofa.block(10, 1.4, 3.4, sc, 0, 0, -D / 2 + 3.2);
    sofa.block(10, 2.6, 1.0, sc, 0, 1.4, -D / 2 + 1.9);
    for (const sx of [-1, 1]) sofa.block(1.0, 2.2, 3.4, sc, sx * 5.3, 0, -D / 2 + 3.2);
    for (const sx of [-1, 0, 1]) sofa.block(3.0, 0.5, 2.6, '#a83d4c', sx * 3.1, 1.4, -D / 2 + 3.5);
    sofa.box(1.3, 1.3, 0.5, '#f4c430', -3.6, 2.6, -D / 2 + 2.7, { rz: 0.2 }); sofa.box(1.3, 1.3, 0.5, '#2a9d8f', 3.6, 2.6, -D / 2 + 2.7, { rz: -0.2 });
    // coffee table + rug
    const tbl = builder(root, 'home.table');
    tbl.box(12, 0.06, 7, '#d4a373', 0, 0.03, -1.5, { cast: false });
    tbl.block(5, 0.3, 2.6, '#7a4a28', 0, 1.3, -1.2);
    for (const [x, z] of [[-2.2, -2.3], [2.2, -2.3], [-2.2, -0.1], [2.2, -0.1]]) tbl.block(0.3, 1.3, 0.3, '#5c3a1e', x, 0, z);
    tbl.block(0.8, 0.5, 0.8, '#e9e9e9', -1.2, 1.6, -1.2); // cup-ish
    // TV unit opposite sofa? place on back-right wall facing room is odd; put TV on front side (towards camera) low
    const tv = builder(root, 'home.tv');
    tv.block(2.0, 1.8, 7, '#7a4a28', -W / 2 + 1.2, 0, 6);
    tv.block(0.4, 3.4, 6, '#111111', -W / 2 + 0.9, 2.4, 6);
    tv.box(0.05, 3.0, 5.6, '#2b3a55', -W / 2 + 1.12, 4.1, 6, { emissive: '#3a5a8a', ei: 0.6 });
    // wall decor: clock, photo frame, calendar
    const deco = builder(root, 'home.decor');
    deco.mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.15, 16), '#ffffff', -6, 8.2, -D / 2 + 0.3, { cast: false }).rotation.x = Math.PI / 2;
    deco.box(0.1, 0.7, 0.05, '#111', -6, 8.4, -D / 2 + 0.42, { cast: false }); deco.box(0.5, 0.1, 0.05, '#111', -5.8, 8.2, -D / 2 + 0.42, { cast: false });
    deco.box(3.2, 2.2, 0.2, '#c9a227', 3.5, 7.6, -D / 2 + 0.3, { cast: false }); deco.box(2.8, 1.8, 0.1, '#6d8fb5', 3.5, 7.6, -D / 2 + 0.42, { cast: false });
    deco.box(1.4, 2.0, 0.1, '#ffffff', 8.5, 6.8, -D / 2 + 0.3, { cast: false }); deco.box(1.4, 0.4, 0.12, '#e63946', 8.5, 7.6, -D / 2 + 0.32, { cast: false });
    // ceiling fan
    const fan = builder(root, 'home.fan');
    fan.box(0.2, 1.2, 0.2, '#ddd', 0, H - 0.6, -1, { cast: false }); fan.box(0.8, 0.35, 0.8, '#e8e8e8', 0, H - 1.3, -1, { cast: false });
    for (let i = 0; i < 3; i++) fan.box(3.6, 0.06, 0.6, '#e8e8e8', Math.cos(i * 2.094) * 1.9, H - 1.35, -1 + Math.sin(i * 2.094) * 1.9, { ry: -i * 2.094, cast: false });
    // tubelight
    walls.box(4, 0.25, 0.25, '#ffffff', 0, H - 1.0, -D / 2 + 0.4, { emissive: '#ffffff', ei: 1.5, cast: false });
    // plant
    const plant = builder(root, 'home.plant');
    plant.block(1.2, 1.4, 1.2, '#b5653a', 10.5, 0, -8.5); plant.box(1.6, 2.2, 1.6, '#3f8f3a', 10.5, 2.6, -8.5); plant.box(1.0, 1.2, 1.0, '#4ea544', 10.7, 4.1, -8.3);
    return {
      light: { sun: [-30, 26, 14], sunI: 2.2, hemiI: 1.6 }, fog: [40, 120], sky: false, bounds: 18, center: [0, 0, 0],
      spots: { sofa: [0, 0, -D / 2 + 3.4], sofaL: [-3.1, 0, -D / 2 + 3.4], sofaR: [3.1, 0, -D / 2 + 3.4], door: [W / 2 - 2, 0, 3], window: [-W / 2 + 2, 0, -2], tv: [-W / 2 + 4, 0, 6], table: [0, 0, -1.2], center: [0, 0, 2] },
    };
  },

  classroom(root, P) {
    const W = 30, D = 28, H = 12;
    const b = builder(root, 'classroom.room');
    const floorTex = canvasTexture(128, 128, (x, w, h) => { x.fillStyle = '#c9c2b5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a9a294'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); }, [W / 3, D / 3]);
    b.box(W, 0.4, D, '#ffffff', 0, -0.2, 0, { map: floorTex, cast: false });
    const walls = builder(root, 'classroom.walls');
    walls.box(W, H, 0.4, P.wall || '#e8d9a8', 0, H / 2, -D / 2, { cast: false });
    walls.box(0.4, H, D, P.wall2 || '#bfd8c2', -W / 2, H / 2, 0, { cast: false });
    walls.box(0.4, H, D, P.wall2 || '#bfd8c2', W / 2, H / 2, 0, { cast: false });
    walls.box(W, 0.4, D, '#f4f1ea', 0, H, 0, { cast: false, receive: false });
    walls.box(W, H, 0.4, P.wall || '#e8d9a8', 0, H / 2, D / 2, { cast: false });
    walls.box(W, 3.0, 0.42, '#8fb39a', 0, 1.5, -D / 2 + 0.02, { cast: false }); // dado band
    // blackboard
    const bb = builder(root, 'classroom.board');
    const lines = P.board || ['RULE 1:', 'NO COLOURS'];
    const tex = textTexture(lines, { w: 1024, h: 420, bg: '#1f4a35', fg: '#f2f2ea', font: 'Comic Sans MS, Chalkboard, cursive', weight: 700 });
    bb.box(14, 5.6, 0.3, '#6b4a2b', 0, 6.4, -D / 2 + 0.3, { cast: false });
    bb.box(13.2, 5.0, 0.1, '#ffffff', 0, 6.4, -D / 2 + 0.5, { map: tex, cast: false });
    bb.box(13, 0.25, 0.6, '#6b4a2b', 0, 3.7, -D / 2 + 0.6, { cast: false });
    // teacher desk
    const td = builder(root, 'classroom.teacherDesk');
    td.block(6, 3.0, 2.6, '#8b5a2b', -6, 0, -D / 2 + 5);
    td.block(6.3, 0.25, 2.9, '#6b4423', -6, 3.0, -D / 2 + 5);
    td.block(1.2, 0.5, 0.9, '#1e7be0', -7.5, 3.25, -D / 2 + 5); // book
    // student desks (bench style) 3 cols x 3 rows
    const desks = builder(root, 'classroom.desks');
    const spots = {};
    let k = 0;
    for (let row = 0; row < 3; row++) for (let col = -1; col <= 1; col++) {
      const x = col * 8.5, z = -D / 2 + 11 + row * 5.5;
      desks.block(6.4, 0.25, 2.0, '#c08a55', x, 2.6, z - 1.2);
      desks.block(6.4, 2.6, 0.2, '#b07a48', x, 0, z - 2.1);
      for (const sx of [-1, 1]) desks.block(0.25, 2.6, 2.0, '#8a5a34', x + sx * 3.0, 0, z - 1.2);
      desks.block(6.4, 0.25, 1.3, '#c08a55', x, 1.3, z + 0.6); // bench
      for (const sx of [-1, 1]) desks.block(0.25, 1.3, 1.3, '#8a5a34', x + sx * 3.0, 0, z + 0.6);
      spots['desk' + (++k)] = [x, 0, z + 0.6];
    }
    // windows on left
    const win = builder(root, 'classroom.windows');
    for (const z of [-6, 2, 10]) {
      win.box(0.2, 4.0, 5.0, '#cfe8ff', -W / 2 + 0.25, 6.5, z, { emissive: '#bfe0ff', ei: 1.1, cast: false, group: 'sky' });
      win.box(0.3, 4.0, 0.2, '#555', -W / 2 + 0.35, 6.5, z, { cast: false }); win.box(0.3, 0.2, 5.0, '#555', -W / 2 + 0.35, 6.5, z, { cast: false });
    }
    // posters (good pop targets)
    const posters = builder(root, 'classroom.posters');
    const pc = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a'];
    pc.forEach((c, i) => posters.box(0.1, 2.6, 2.0, c, W / 2 - 0.25, 7, -9 + i * 4.2, { cast: false }));
    // fans + tubelights
    const fans = builder(root, 'classroom.fans');
    for (const fx of [-7, 7]) {
      fans.box(0.2, 1.2, 0.2, '#ddd', fx, H - 0.6, 0, { cast: false }); fans.box(0.8, 0.35, 0.8, '#e8e8e8', fx, H - 1.3, 0, { cast: false });
      for (let i = 0; i < 3; i++) fans.box(3.6, 0.06, 0.6, '#e8e8e8', fx + Math.cos(i * 2.094) * 1.9, H - 1.35, Math.sin(i * 2.094) * 1.9, { ry: -i * 2.094, cast: false });
    }
    walls.box(5, 0.25, 0.25, '#ffffff', 9, H - 1.0, -D / 2 + 0.4, { emissive: '#ffffff', ei: 1.5, cast: false });
    // door right front
    const door = builder(root, 'classroom.door');
    door.box(0.3, 7.4, 4.0, '#6b8e9b', W / 2 - 0.25, 3.7, 9, { cast: false });
    spots.board = [0, 0, -D / 2 + 3]; spots.teacher = [-6, 0, -D / 2 + 7.5]; spots.door = [W / 2 - 2, 0, 9];
    return { light: { sun: [-30, 30, 8], sunI: 2.3, hemiI: 1.6 }, fog: [45, 130], sky: false, bounds: 20, center: [0, 0, 0], spots };
  },

  checkpoint(root, P) {
    const r = rng(P.seed || 3);
    const b = builder(root, 'checkpoint.ground');
    const tex = canvasTexture(128, 128, (x, w, h) => { x.fillStyle = '#9a9b9e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#7e7f83'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); }, [60, 60]);
    b.box(400, 1, 400, '#ffffff', 0, -0.5, 0, { map: tex, cast: false });
    b.box(14, 0.06, 200, '#46484d', 0, 0.03, -40, { cast: false });
    for (let z = 40; z > -140; z -= 6) b.box(13, 0.03, 0.5, '#e8e8e8', 0, 0.07, z, { cast: false }); // zebra-ish
    // grey blocky ministry buildings
    const bl = builder(root, 'checkpoint.buildings');
    for (const sx of [-1, 1]) for (let z = 10; z > -130; z -= 22) {
      const h = 14 + Math.floor(r() * 3) * 6;
      bl.block(16, h, 18, '#8d9096', sx * 20, 0, z);
      for (let y = 3; y < h - 2; y += 5) for (let wz = -6; wz <= 6; wz += 4) bl.box(0.3, 2.2, 2.0, '#3b3e44', sx * 11.9, y + 1, z + wz, { cast: false });
      bl.block(16.4, 0.6, 18.4, '#6e7177', sx * 20, h, z);
    }
    // booth
    const booth = builder(root, 'checkpoint.booth');
    booth.block(5, 6, 5, '#7d8087', 10, 0, 6); booth.block(5.6, 0.5, 5.6, '#4c4f55', 10, 6, 6); booth.box(0.2, 2.2, 3.6, '#2c3440', 7.45, 3.6, 6, { cast: false });
    const banner = textTexture(['COLOUR-FREE', 'ZONE'], { w: 512, h: 256, bg: '#3a3d44', fg: '#e8e8e8', border: '#e8e8e8' });
    booth.box(4.6, 2.2, 0.2, '#fff', 10, 7.6, 8.6, { map: banner, cast: false });
    const bar = buildProp('barrier', 'checkpoint.barrier', { length: 9 }); bar.position.set(7, 0, 2); bar.rotation.y = Math.PI; root.add(bar);
    for (const [x, z] of [[-8, 12], [8.5, -10]]) { const s = buildProp('siren', 'siren' + x, { height: 7 }); s.position.set(x, 0, z); root.add(s); }
    const van = buildProp('van', 'checkpoint.van'); van.position.set(-8.5, 0, -14); van.rotation.y = 0.25; root.add(van);
    for (let i = 0; i < 5; i++) { const c = buildProp('cone', 'checkpoint.cone' + i); c.position.set(-5 + i * 2.5, 0, 9); root.add(c); }
    const sg = buildProp('sign', 'checkpoint.sign', { text: ['COLOURS', 'BANNED'] }); sg.position.set(-9, 0, 4); sg.rotation.y = 0.5; root.add(sg);
    return { light: { sun: [-22, 36, 26], sunI: 2.1, hemiI: 1.15 }, fog: [30, 150], sky: true, bounds: 34, center: [0, 0, 0],
      spots: { gate: [4, 0, 2], booth: [10, 0, 9], van: [-8.5, 0, -10] } };
  },
};

// ---------------- episode sets ----------------
SET_TYPES.push('bedroom', 'towerHall');
Object.assign(SETS, {
  bedroom(root, P) {
    const W = 20, D = 18, H = 10;
    const b = builder(root, 'bedroom.room');
    const floorTex = canvasTexture(128, 128, (x, w, h) => { x.fillStyle = '#8a6a4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a5c3e'; for (let i = 0; i < 4; i++) x.fillRect(0, i * 32, w, 3); }, [W / 4, D / 4]);
    b.box(W, 0.4, D, '#ffffff', 0, -0.2, 0, { map: floorTex, cast: false });
    const walls = builder(root, 'bedroom.walls');
    const wc = P.wall || '#6f86b8';
    // back wall with a window opening (x -3..3, y 3.5..8)
    walls.box(W / 2 - 3, H, 0.4, wc, -(3 + (W / 2 - 3) / 2), H / 2, -D / 2, { cast: false });
    walls.box(W / 2 - 3, H, 0.4, wc, (3 + (W / 2 - 3) / 2), H / 2, -D / 2, { cast: false });
    walls.box(6, 3.5, 0.4, wc, 0, 1.75, -D / 2, { cast: false });
    walls.box(6, H - 8, 0.4, wc, 0, 8 + (H - 8) / 2, -D / 2, { cast: false });
    walls.box(0.4, H, D, '#7a8fbf', -W / 2, H / 2, 0, { cast: false });
    walls.box(0.4, H, D, '#7a8fbf', W / 2, H / 2, 0, { cast: false });
    walls.box(W, 0.4, D, '#e8e4dc', 0, H, 0, { cast: false, receive: false });
    walls.box(W, H, 0.4, wc, 0, H / 2, D / 2, { cast: false });
    // window frame, bars, curtains
    const win = builder(root, 'bedroom.window');
    win.box(6.4, 0.3, 0.6, '#e8e8e8', 0, 3.4, -D / 2 + 0.1, { cast: false }); win.box(6.4, 0.3, 0.6, '#e8e8e8', 0, 8.1, -D / 2 + 0.1, { cast: false });
    for (const x of [-3.1, 0, 3.1]) win.box(0.25, 4.6, 0.5, '#e8e8e8', x, 5.75, -D / 2 + 0.1, { cast: false });
    for (const sx of [-1, 1]) win.box(1.6, 6.0, 0.25, '#3b6fd8', sx * 4.0, 5.8, -D / 2 + 0.45, { cast: false });
    // outside skyline (night)
    const out = builder(root, 'bedroom.outside');
    const r = rng(5);
    for (let i = 0; i < 14; i++) { const h = 6 + r() * 14; out.block(6 + r() * 6, h, 6, ['#556070', '#606a7a', '#4a5262'][i % 3], -40 + i * 6.5, -2, -45 - r() * 25, { cast: false }); }
    for (let i = 0; i < 25; i++) out.box(0.8, 0.8, 0.1, '#ffd98a', -40 + r() * 80, 1 + r() * 12, -44.5 - r() * 3, { emissive: '#ffcc66', ei: 1.0, cast: false });
    // bed (right side), raised so there is space under it
    const bed = builder(root, 'bedroom.bed');
    bed.block(5.5, 0.5, 9, '#6b4a2b', 6.6, 1.2, -3.5);
    for (const [x, z] of [[4.1, 0.8], [9.1, 0.8], [4.1, -7.8], [9.1, -7.8]]) bed.block(0.4, 1.2, 0.4, '#5a3c22', x, 0, z);
    bed.block(5.5, 3.2, 0.5, '#6b4a2b', 6.6, 0, -8.1);
    bed.block(5.2, 0.8, 8.6, '#e8e8f0', 6.6, 1.7, -3.5);
    bed.block(5.3, 0.5, 5.5, '#4a7ad8', 6.6, 2.5, -1.9); // blanket
    bed.block(1.0, 0.25, 6.0, '#4a7ad8', 4.1, 1.3, -1.9, { cast: false }); // blanket hanging
    bed.block(3.2, 0.6, 1.6, '#ffffff', 6.6, 2.5, -6.8); // pillow
    // bedside table
    bed.block(1.8, 2.2, 1.6, '#7a5232', 2.4, 0, -7.4);
    // desk + chair + wardrobe
    const f = builder(root, 'bedroom.furniture');
    f.block(5, 0.3, 2.4, '#8b5a2b', -6.5, 2.8, -7.4); for (const [x, z] of [[-8.7, -8.3], [-4.3, -8.3], [-8.7, -6.5], [-4.3, -6.5]]) f.block(0.3, 2.8, 0.3, '#6b4423', x, 0, z);
    f.block(1.8, 0.3, 1.8, '#c0392b', -6.5, 1.6, -5.3); f.block(1.8, 2.0, 0.3, '#c0392b', -6.5, 1.9, -4.4);
    f.block(3.6, 8, 2.4, '#7a5838', -8.1, 0, 4); f.box(0.06, 7, 0.05, '#3a2a1a', -6.28, 4, 4, { cast: false });
    // posters
    const po = builder(root, 'bedroom.posters');
    po.box(2.2, 3, 0.1, '#ff7b00', -6.5, 6.4, -D / 2 + 0.3, { cast: false }); po.box(1.6, 1.6, 0.12, '#ffd400', -6.5, 6.6, -D / 2 + 0.33, { cast: false });
    po.box(0.1, 2.6, 2.0, '#1ec8ff', W / 2 - 0.25, 6.4, 4, { cast: false });
    // door (left wall front)
    const door = builder(root, 'bedroom.door');
    door.box(0.3, 7.2, 3.4, '#8a5a32', -W / 2 + 0.25, 3.6, -1.5, { cast: false });
    door.box(0.5, 0.2, 0.5, '#d4af37', -W / 2 + 0.45, 3.6, -0.2, { cast: false });
    // rug
    f.box(7, 0.05, 5, '#b84a6a', 0, 0.03, 1, { cast: false });
    return { light: { sun: [-8, 22, -40], sunI: 0.35, hemiI: 0.35, fillI: 0.12 }, fog: [40, 160], sky: true, bounds: 16, center: [0, 0, -2],
      spots: { bed: [6.6, 0, -3.5], underBed: [3.2, 0, -2.5], door: [-W / 2 + 2, 0, -1.5], window: [0, 0, -D / 2 + 2], desk: [-6.5, 0, -5], lamp: [2.4, 2.2, -7.4] } };
  },

  towerHall(root, P) {
    const b = builder(root, 'towerHall.room');
    const tex = canvasTexture(128, 128, (x, w, h) => { x.fillStyle = '#3b3550'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a2540'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4); x.fillStyle = '#4a4466'; x.fillRect(10, 10, 8, 8); x.fillRect(w - 18, h - 18, 8, 8); }, [24, 24]);
    b.box(100, 0.4, 100, '#ffffff', 0, -0.2, 0, { map: tex, cast: false });
    const walls = builder(root, 'towerHall.walls');
    walls.box(80, 60, 1, '#2c2a40', 0, 30, -30, { cast: false });
    walls.box(1, 60, 80, '#332f4a', -36, 30, 0, { cast: false });
    walls.box(1, 60, 80, '#332f4a', 36, 30, 0, { cast: false });
    // machine frame + jars (instanced)
    const mach = builder(root, 'towerHall.machine');
    mach.box(62, 38, 2, '#4b4f5c', 0, 21, -28.5, { cast: false });
    const jarGeo = new THREE.BoxGeometry(0.62, 0.82, 0.5);
    const jm = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const { installPop, popU } = P.__mat;
    installPop(jm, popU('towerHall.jars'));
    const banks = [];
    const addBank = (cols, rows, ox, oy, oz, ry) => banks.push({ cols, rows, ox, oy, oz, ry });
    addBank(64, 36, -27.2, 4.2, -27.3, 0);
    addBank(26, 30, -33.6, 4.2, -18, Math.PI / 2.6);
    addBank(26, 30, 33.6, 4.2, -18, -Math.PI / 2.6);
    let n = 0; for (const k of banks) n += k.cols * k.rows;
    const jars = new THREE.InstancedMesh(jarGeo, jm, n); jars.frustumCulled = false;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), rr = rng(11);
    let i = 0;
    for (const k of banks) {
      const rot = new THREE.Matrix4().makeRotationY(k.ry);
      for (let cx = 0; cx < k.cols; cx++) for (let cy = 0; cy < k.rows; cy++) {
        const v = new THREE.Vector3(cx * 0.86, cy * 0.92, 0).applyMatrix4(rot).add(new THREE.Vector3(k.ox, k.oy, k.oz));
        m4.compose(v, q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k.ry), new THREE.Vector3(1, 1, 1));
        jars.setMatrixAt(i, m4);
        c.setHSL(rr(), 0.95, 0.45 + rr() * 0.2); jars.setColorAt(i, c); i++;
      }
    }
    root.add(jars);
    // side bank backing
    for (const sx of [-1, 1]) { const m = mach.box(24, 30, 1.2, '#4b4f5c', sx * 28.8, 18, -12.5, { cast: false }); m.rotation.y = -sx * Math.PI / 2.6 + (sx > 0 ? 0 : 0); }
    // shelves bars
    for (let y = 4; y <= 37; y += 0.92 * 6) mach.box(58, 0.18, 1.2, '#2a2c33', 0, y - 0.55, -27, { cast: false });
    // pipes
    const pipes = builder(root, 'towerHall.pipes');
    const pc = ['#d94a4a', '#e0a020', '#3aa860', '#3a7ad8', '#9a4ad8'];
    for (let k = 0; k < 10; k++) { const x = -30 + k * 6.6; const m = pipes.mesh(new THREE.CylinderGeometry(0.6, 0.6, 22, 10), pc[k % 5], x, 49, -27.5, { cast: false }); }
    for (let k = 0; k < 4; k++) pipes.mesh(new THREE.CylinderGeometry(0.9, 0.9, 70, 10), pc[(k + 2) % 5], 0, 43 + k * 3.2, -26.5, { cast: false }).rotation.z = Math.PI / 2;
    // catwalk in front of machine
    const cw = builder(root, 'towerHall.catwalk');
    cw.box(56, 0.35, 3.2, '#5a5e68', 0, 12, -24.8);
    for (let x = -27; x <= 27; x += 3) cw.box(0.15, 1.6, 0.15, '#3a3c44', x, 12.9, -23.3);
    cw.box(56, 0.15, 0.15, '#3a3c44', 0, 13.7, -23.3);
    for (const sx of [-1, 1]) for (let s = 0; s < 12; s++) cw.box(3, 0.3, 1.2, '#5a5e68', sx * 30, 1 + s, -12 - s * 1.0);
    // dark alcove (mayor entrance)
    walls.box(8, 14, 2, '#15141e', -20, 7, -29.2, { cast: false });
    const update = (t) => {
      const T = P.shatterT ?? 1e9;
      jars.visible = t < T;
    };
    return { light: { sun: [10, 40, 30], sunI: 0.9, hemiI: 0.55, fillI: 0.25 }, fog: [60, 160], sky: false, bounds: 40, center: [0, 0, -8], update, popAlways: ['towerHall.jars'],
      spots: { entrance: [0, 0, 20], center: [0, 0, 2], dais: [0, 1.45, -12], lever: [-3.5, 1.45, -12.5], photo: [6, 1.45, -12], alcove: [-20, 0, -26] } };
  },
});
