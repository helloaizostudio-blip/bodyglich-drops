import * as THREE from 'three';

/**
 * Soft twinkling star particles floating around the avatar's head — the
 * dreamy "kawaii VTuber" sparkle look. Additive, GPU-animated, very cheap.
 */
export class Sparkles {
  readonly points: THREE.Points;
  private material: THREE.ShaderMaterial;
  private texture: THREE.CanvasTexture;

  constructor(count = 70) {
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const speed = new Float32Array(count);
    const size = new Float32Array(count);
    const color = new Float32Array(count * 3);
    const palette = [new THREE.Color('#ffd1ea'), new THREE.Color('#ffffff'), new THREE.Color('#d9c4ff'), new THREE.Color('#bfe6ff')];
    for (let i = 0; i < count; i++) {
      // Spread in a shell around the head, avoiding the face itself.
      let x = 0;
      let y = 0;
      do {
        x = (Math.random() * 2 - 1) * 0.42;
        y = Math.random() * 0.75 - 0.5;
      } while (Math.abs(x) < 0.14 && y > -0.2 && y < 0.18);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.random() * 0.35 - 0.2;
      phase[i] = Math.random() * Math.PI * 2;
      speed[i] = 0.6 + Math.random() * 1.6;
      size[i] = 0.012 + Math.random() * 0.022;
      palette[i % palette.length].toArray(color, i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(color, 3));

    this.texture = new THREE.CanvasTexture(makeStar());
    this.material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: 800 }, uMap: { value: this.texture } },
      vertexShader: /* glsl */ `
        attribute float aPhase; attribute float aSpeed; attribute float aSize; attribute vec3 aColor;
        uniform float uTime; uniform float uScale;
        varying float vAlpha; varying vec3 vColor;
        void main() {
          vec3 p = position;
          p.y += mod(uTime * 0.02 * aSpeed + aPhase * 0.1, 0.75) - 0.1;
          p.x += sin(uTime * 0.5 + aPhase) * 0.01;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float tw = 0.5 + 0.5 * sin(uTime * aSpeed * 2.0 + aPhase);
          vAlpha = pow(tw, 3.0);
          vColor = aColor;
          gl_PointSize = aSize * uScale / -mv.z * (0.6 + 0.6 * tw);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; varying float vAlpha; varying vec3 vColor;
        void main() {
          vec4 t = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(vColor * t.rgb, t.a * vAlpha);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  setViewport(heightPx: number, fovDeg: number) {
    this.material.uniforms.uScale.value = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2));
  }

  update(time: number) {
    this.material.uniforms.uTime.value = time;
  }

  dispose() {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
  }
}

/** Four-point twinkle star with a soft glow core. */
function makeStar(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, 20);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.3, 'rgba(255,255,255,0.5)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.moveTo(32, 2);
  g.quadraticCurveTo(35, 29, 62, 32);
  g.quadraticCurveTo(35, 35, 32, 62);
  g.quadraticCurveTo(29, 35, 2, 32);
  g.quadraticCurveTo(29, 29, 32, 2);
  g.fill();
  return c;
}
