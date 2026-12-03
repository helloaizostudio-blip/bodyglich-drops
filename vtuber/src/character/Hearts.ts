import * as THREE from 'three';

interface Heart {
  sprite: THREE.Sprite;
  life: number;
  age: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  size: number;
  wobble: number;
}

function heartTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.translate(64, 66);
  g.scale(3.5, 3.5);
  g.beginPath();
  g.moveTo(0, 13);
  g.bezierCurveTo(-22, -2, -11, -18, 0, -7);
  g.bezierCurveTo(11, -18, 22, -2, 0, 13);
  g.closePath();
  const grad = g.createRadialGradient(-5, -6, 1, 0, 0, 18);
  grad.addColorStop(0, '#fff0f6');
  grad.addColorStop(0.35, '#ff8fc0');
  grad.addColorStop(1, '#ff2f7a');
  g.fillStyle = grad;
  g.shadowColor = 'rgba(255,80,150,0.9)';
  g.shadowBlur = 5;
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Hearts that fly from a point (her hand) towards the viewer, e.g. for a blown kiss. */
export class Hearts {
  readonly group = new THREE.Group();
  private pool: Heart[] = [];
  private mat: THREE.SpriteMaterial;

  constructor(count = 7) {
    this.mat = new THREE.SpriteMaterial({ map: heartTexture(), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    for (let i = 0; i < count; i++) {
      const sprite = new THREE.Sprite(this.mat.clone());
      sprite.visible = false;
      sprite.renderOrder = 10;
      this.group.add(sprite);
      this.pool.push({ sprite, life: 0, age: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), size: 0.05, wobble: 0 });
    }
  }

  /** Launch a burst from `origin` (world space) towards the camera. */
  burst(origin: THREE.Vector3, camera: THREE.Camera) {
    const toCam = new THREE.Vector3().subVectors(camera.position, origin);
    const dist = toCam.length();
    toCam.normalize();
    const right = new THREE.Vector3().crossVectors(toCam, camera.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, toCam).normalize();
    this.pool.forEach((h, i) => {
      const lead = i === 0;
      h.age = -i * 0.09;
      h.life = lead ? 1.9 : 1.3 + Math.random() * 0.5;
      h.from.copy(origin);
      const spread = lead ? 0.02 : 0.1 + Math.random() * 0.1;
      const ang = (i / this.pool.length) * Math.PI * 2 + Math.random();
      if (lead) {
        // The big one flies to the middle of the view, towards the viewer.
        const axis = camera.getWorldDirection(new THREE.Vector3());
        h.to.copy(camera.position).addScaledVector(axis, dist * 0.5).addScaledVector(up, -dist * 0.05);
      } else {
        h.to
          .copy(origin)
          .addScaledVector(toCam, dist * (0.18 + Math.random() * 0.2))
          .addScaledVector(right, Math.cos(ang) * spread)
          .addScaledVector(up, Math.abs(Math.sin(ang)) * spread + 0.1);
      }
      h.size = lead ? 0.085 : 0.03 + Math.random() * 0.025;
      h.wobble = Math.random() * 6;
    });
  }

  update(dt: number) {
    for (const h of this.pool) {
      if (h.age >= h.life) {
        h.sprite.visible = false;
        continue;
      }
      h.age += dt;
      if (h.age < 0) continue;
      const k = Math.min(1, h.age / h.life);
      const e = 1 - (1 - k) * (1 - k);
      h.sprite.visible = true;
      h.sprite.position.lerpVectors(h.from, h.to, e);
      h.sprite.position.x += Math.sin(h.age * 5 + h.wobble) * 0.008;
      const s = h.size * (0.35 + 0.65 * e);
      h.sprite.scale.set(s, s, s);
      h.sprite.material.rotation = Math.sin(h.age * 4 + h.wobble) * 0.25;
      h.sprite.material.opacity = Math.min(1, h.age * 8) * (1 - Math.max(0, (k - 0.7) / 0.3));
    }
  }

  dispose() {
    this.mat.map?.dispose();
    for (const h of this.pool) h.sprite.material.dispose();
    this.mat.dispose();
  }
}
