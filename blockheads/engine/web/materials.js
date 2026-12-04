// Colour-pop aware materials.
// Every material writes its "pop amount" (0 = greyscale, 1 = full colour) into the
// alpha channel of the HDR render target. The composite pass desaturates by (1-alpha).
// Pop amount = max(per-group uniform, world "spread" sphere mask).
import * as THREE from 'three';

export const GLOBAL = {
  spreadO: { value: new THREE.Vector3(0, -9999, 0) },
  spreadR: { value: -1 },
  spreadF: { value: 4 },
};

// Pop groups: name -> {value} uniform objects (shared by every material of that group)
export const POP = new Map();
export function popU(name) {
  if (!name) return ZERO;
  if (!POP.has(name)) POP.set(name, { value: 0, base: 0, sm: { value: 1 } });
  return POP.get(name);
}
const ZERO = { value: 0, base: 0, sm: { value: 1 } };

function install(m, u) {
  m.userData.popU = u;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPop = m.userData.popU;
    sh.uniforms.uSpreadMul = m.userData.popU.sm;
    sh.uniforms.uSpreadO = GLOBAL.spreadO;
    sh.uniforms.uSpreadR = GLOBAL.spreadR;
    sh.uniforms.uSpreadF = GLOBAL.spreadF;
    sh.vertexShader = 'varying vec3 vPopW;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 popP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        popP = instanceMatrix * popP;
      #endif
      vPopW = (modelMatrix * popP).xyz;`);
    sh.fragmentShader = 'uniform float uPop; uniform float uSpreadMul; uniform vec3 uSpreadO; uniform float uSpreadR; uniform float uSpreadF; varying vec3 vPopW;\n' +
      sh.fragmentShader.replace('#include <dithering_fragment>',
        `#include <dithering_fragment>
        float popSp = (1.0 - smoothstep(uSpreadR - uSpreadF, uSpreadR, distance(vPopW, uSpreadO))) * uSpreadMul;
        gl_FragColor.a = clamp(max(uPop, popSp), 0.0, 1.0);`);
  };
  m.customProgramCacheKey = () => 'pop2';
  return m;
}

// cache of materials per (group,color,kind) so meshes share where possible
const cache = new Map();
export function mat(color, group = null, opts = {}) {
  const kind = opts.kind || 'lambert';
  const key = `${group}|${color}|${kind}|${opts.emissive || ''}|${opts.ei || ''}|${opts.flat ? 1 : 0}|${opts.nofog ? 1 : 0}`;
  if (!opts.map && cache.has(key)) return cache.get(key);
  const C = kind === 'basic' ? THREE.MeshBasicMaterial : kind === 'standard' ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial;
  const p = { color: new THREE.Color(color) };
  if (opts.map) p.map = opts.map;
  if (kind !== 'basic' && opts.emissive) { p.emissive = new THREE.Color(opts.emissive); p.emissiveIntensity = opts.ei ?? 1; }
  if (kind === 'standard') { p.roughness = opts.roughness ?? 0.7; p.metalness = opts.metalness ?? 0; }
  if (opts.flat) p.flatShading = true;
  const m = install(new C(p), popU(group));
  if (opts.nofog) m.fog = false;
  if (!opts.map) cache.set(key, m);
  return m;
}
export { install as installPop };
