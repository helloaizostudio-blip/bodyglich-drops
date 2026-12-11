// Additive light FX (beams, zap lines, glows, flashlight cones). FX meshes live in layer 1 and are rendered
// in a separate pass into an additive buffer that is added AFTER desaturation, so they always keep their colour.
// They are depth-tested against the main scene depth texture, so characters/walls occlude them.
import * as THREE from 'three';

export const FX_LAYER = 1;
export const FXU = { tDepth: { value: null }, res: { value: new THREE.Vector2(1, 1) } };

const VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`;
const FS = (body) => `uniform vec3 color; uniform float intensity; uniform sampler2D tDepth; uniform vec2 res; uniform float soft;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  float sd = texture2D(tDepth, gl_FragCoord.xy / res).x;
  if (gl_FragCoord.z > sd + soft) discard;
  float a = 1.0; ${body}
  gl_FragColor = vec4(color * intensity * a, 1.0);
}`;
const BODIES = {
  cone: `float f = abs(dot(normalize(vN), normalize(vV))); a = pow(f, 1.6) * pow(clamp(vUv.y,0.0,1.0), 1.3);`,
  line: `float f = abs(dot(normalize(vN), normalize(vV))); a = pow(f, 2.0);`,
  glow: `float d = length(vUv - 0.5) * 2.0; a = pow(max(0.0, 1.0 - d), 2.2);`,
  ring: `float d = length(vUv - 0.5) * 2.0; a = smoothstep(0.6, 0.85, d) * (1.0 - smoothstep(0.85, 1.0, d));`,
};

export function fxMat(color = '#ff2020', intensity = 1, mode = 'glow', soft = 0.00002) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, intensity: { value: intensity }, tDepth: FXU.tDepth, res: FXU.res, soft: { value: soft } },
    vertexShader: VS, fragmentShader: FS(BODIES[mode]),
    transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
}
const tag = (m) => { m.layers.set(FX_LAYER); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; return m; };

// cone with apex at origin pointing along +z (length len, base radius r)
export function fxCone(len, r, color, intensity = 1) {
  const g = new THREE.ConeGeometry(r, len, 28, 1, true); g.translate(0, -len / 2, 0); g.rotateX(-Math.PI / 2);
  return tag(new THREE.Mesh(g, fxMat(color, intensity, 'cone')));
}
// unit line along +z from 0..1 (scale z to length)
export function fxLine(color, intensity = 1) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2);
  return tag(new THREE.Mesh(g, fxMat(color, intensity, 'line')));
}
export function fxGlow(color, intensity = 1, mode = 'glow') {
  return tag(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fxMat(color, intensity, mode, 0.0004)));
}
