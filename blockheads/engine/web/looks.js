// Cast presets. Every look field can be overridden from the timeline: actors[i].look = {preset:'zash', shirt:'#...'}
import { rng, hashStr } from './util.js';

export const CAST = {
  zash: { name: 'Zash', build: 'kid', scale: 1.0, skin: '#c48558', shirt: '#f4b41a', shirt2: '#ffffff', pants: '#46689c', shoes: '#f2f2f2', sole: '#c43131',
    hair: '#151112', hairStyle: 'spiky', hoodie: true, blush: true, sleeves: 'long', eyeColor: '#3a2416' },
  leo: { name: 'Leo', build: 'kid', scale: 0.96, skin: '#e3b086', shirt: '#2fae6e', shirt2: '#ffffff', stripe: true, pants: '#c7a26a', shoes: '#3a3a3a', sole: '#8a8a8a',
    hair: '#6b3d1c', hairStyle: 'cap', cap: '#2a5bd7', freckles: true, blush: true, sleeves: 'short', eyeColor: '#3d5a2a' },
  mom: { name: 'Mom', build: 'adult', scale: 0.93, skin: '#b8774e', shirt: '#c2185b', kurta: true, dupatta: '#f6c431', pants: '#f2e4c6', shoes: '#8a4a2a', sole: '#3a2a20',
    hair: '#1a1214', hairStyle: 'bun', bindi: true, lashes: true, lip: '#9a2f3c', sleeves: 'long' },
  dad: { name: 'Dad', build: 'stocky', scale: 1.0, skin: '#a46a43', shirt: '#dfe8f3', collar: true, pants: '#3b3f47', belt: '#2a1d14', shoes: '#2a1a12', sole: '#1a1a1a',
    hair: '#1b1919', hairStyle: 'short', moustache: true, glasses: true, sleeves: 'long' },
  guard: { name: 'Guard', build: 'adult', scale: 1.04, skin: '#b07a55', shirt: '#6e737b', pants: '#464a51', shoes: '#151515', sole: '#151515', belt: '#202020',
    hair: '#1a1a1a', hairStyle: 'guardcap', cap: '#3a3d44', shades: true, badge: true, armband: '#9a9ea6', sleeves: 'long', collar: true },
  mayor: { name: 'Mayor', build: 'tall', scale: 1.0, skin: '#c9a384', shirt: '#55585f', shirt2: '#c8c8c8', suit: true, tie: '#1a1a1d', pants: '#46484e', shoes: '#111', sole: '#111',
    hair: '#2a2a2a', hairStyle: 'tophat', hat: '#1e1f23', hatBand: '#5a5d63', moustache: 'thin', sleeves: 'long', collar: true, collarColor: '#c8c8c8', eyeColor: '#2a2a2a' },
  scarfman: { name: 'Man', build: 'adult', scale: 1.0, skin: '#b98a63', shirt: '#2a9df4', pants: '#3b3f47', shoes: '#2a1a12', sole: '#111', hair: '#1b1919', hairStyle: 'short',
    scarf: '#ff2a6d', sleeves: 'long' },
  kid: { name: 'Kid', build: 'kid', scale: 0.95, skin: '#b88a66', shirt: '#9a9a9a', pants: '#6a6a6a', shoes: '#333', sole: '#777', hair: '#222', hairStyle: 'short', sleeves: 'short' },
  teacher: { name: 'Teacher', build: 'adult', scale: 0.97, skin: '#c98d62', shirt: '#7b4fa0', pants: '#2c2c34', shoes: '#222', sole: '#111',
    hair: '#2a2020', hairStyle: 'long', glasses: true, lashes: true, sleeves: 'long', kurta: true, dupatta: '#e0d2f0' },
};

const SKINS = ['#8d5a3b', '#a86e48', '#c48a60', '#d9a47c', '#e8bf9a', '#7a4a30'];
const SHIRTS = ['#d84b4b', '#3d7dd8', '#e0a030', '#55a85a', '#8a55c0', '#e07ab0', '#40b0b0', '#f0f0f0', '#555'];
const PANTS = ['#2a3040', '#4a3a2a', '#303030', '#6a6a72', '#1f3a5a', '#7a6040'];
const HAIRS = ['#151112', '#3a2418', '#5a3a1a', '#222', '#777'];
const STYLES = ['short', 'spiky', 'long', 'bun', 'short', 'bald', 'ponytail'];

export function resolveLook(look = {}, id = 'x') {
  let base = {};
  if (look.preset && CAST[look.preset]) base = CAST[look.preset];
  else if (CAST[id] && !look.preset) base = CAST[id];
  else if (look.preset === 'bg' || !look.preset) {
    const r = rng(hashStr(id) + (look.seed || 0) * 977);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const kid = r() < 0.3;
    base = { name: id, build: kid ? 'kid' : r() < 0.3 ? 'stocky' : 'adult', scale: 0.92 + r() * 0.12, skin: pick(SKINS), shirt: pick(SHIRTS), pants: pick(PANTS),
      shoes: '#2a2a2a', sole: '#ddd', hair: pick(HAIRS), hairStyle: pick(STYLES), sleeves: r() < 0.5 ? 'short' : 'long', blush: kid, lashes: r() < 0.4 };
  }
  return { ...base, ...look };
}
