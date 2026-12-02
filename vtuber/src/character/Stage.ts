import * as THREE from 'three';
import { makeRoomTexture } from './roomBackground';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { Background, Quality } from '../state/store';

/** Renderer, lights and background — the "photo studio" around the avatar. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  private gradient: THREE.CanvasTexture;
  private key: THREE.DirectionalLight;

  constructor(canvas: HTMLCanvasElement) {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      });
    } catch {
      throw new Error('WebGL is not available. Enable hardware acceleration in your browser settings.');
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    // Soft three-point lighting with a pink rim, like a studio portrait.
    const hemi = new THREE.HemisphereLight('#fff1f6', '#4b2c5e', 1.1);
    this.scene.add(hemi);
    this.key = new THREE.DirectionalLight('#fff4ec', 2.2);
    this.key.position.set(1.2, 2.4, 2.2);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    const sc = this.key.shadow.camera;
    sc.left = sc.bottom = -1;
    sc.right = sc.top = 1;
    sc.near = 0.5;
    sc.far = 6;
    this.key.target.position.set(0, 1.2, 0);
    this.scene.add(this.key, this.key.target);
    const fill = new THREE.DirectionalLight('#d9c8ff', 0.7);
    fill.position.set(-2, 1.4, 1.5);
    this.scene.add(fill);
    const rim = new THREE.DirectionalLight('#ff8fc7', 2.4);
    rim.position.set(-1.4, 2, -2.2);
    this.scene.add(rim);
    const rim2 = new THREE.DirectionalLight('#b48cff', 1.2);
    rim2.position.set(1.8, 1.6, -1.8);
    this.scene.add(rim2);

    this.lights = [hemi, this.key, fill, rim, rim2].map((light) => ({ light, base: light.intensity }));

    this.gradient = this.makeGradient();
  }

  private lights: { light: THREE.Light; base: number }[] = [];

  /**
   * VRM avatars use MToon, which is authored for un-tonemapped output and adds
   * every light at full strength: give them a rig that sums to roughly 1x
   * albedo and skip filmic tone mapping (it greys out anime skin tones).
   * The PBR placeholder keeps the brighter studio rig.
   */
  setLook(kind: 'vrm' | 'placeholder' | 'realistic') {
    const vrmRig = [0.3, 1.0, 0.15, 0.35, 0.15]; // hemi, key, fill, rim, rim2
    // Physically-based avatars: a softer studio rig plus reflections from a neutral room.
    const realRig = [0.22, 1.05, 0.3, 0.75, 0.35];
    this.lights.forEach(({ light, base }, i) => (light.intensity = kind === 'vrm' ? vrmRig[i] : kind === 'realistic' ? realRig[i] : base));
    this.renderer.toneMapping = kind === 'vrm' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    if (kind === 'realistic') {
      if (!this.envMap) {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
      }
      this.scene.environment = this.envMap;
      this.scene.environmentIntensity = 0.28;
    } else {
      this.scene.environment = null;
    }
  }
  private envMap: THREE.Texture | null = null;

  private makeGradient() {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#8e5f8f');
    g.addColorStop(0.45, '#d07fa3');
    g.addColorStop(1, '#3a2148');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloom: UnrealBloomPass | null = null;
  glow = true;
  glowStrength = 0.6;
  private transparent = false;

  /**
   * Renders the frame. With glow on, a soft bloom pass makes highlights,
   * eyes and sparkles shine like the reference VTuber reels. Bloom drops
   * alpha, so transparent backgrounds fall back to the plain renderer.
   */
  render(camera: THREE.Camera) {
    if (!this.glow || this.transparent || this.glowStrength <= 0) {
      this.renderer.render(this.scene, camera);
      return;
    }
    if (!this.composer) {
      const size = this.renderer.getSize(new THREE.Vector2());
      this.composer = new EffectComposer(this.renderer);
      this.renderPass = new RenderPass(this.scene, camera);
      this.bloom = new UnrealBloomPass(size, 0.6, 0.5, 0.88);
      this.composer.addPass(this.renderPass);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(size.x, size.y);
    }
    this.renderPass!.camera = camera;
    this.bloom!.strength = this.glowStrength;
    this.composer.render();
  }

  private room: THREE.Texture | null = null;
  private roomPhoto: THREE.Texture | null = null;
  private viewAspect = 16 / 9;

  /** The streamer-room backdrop: a painted stand-in at once, replaced by the photo when it has loaded. */
  private roomTexture(): THREE.Texture {
    if (!this.room) {
      this.room = makeRoomTexture();
      new THREE.TextureLoader().load(
        '/backgrounds/room.jpg',
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          this.roomPhoto = tex;
          if (this.scene.background === this.room) this.scene.background = tex;
          this.fitRoom();
        },
        undefined,
        () => undefined, // photo missing: keep the painted room
      );
    }
    return this.roomPhoto ?? this.room;
  }

  /** Crop the 16:9 backdrop to cover the view instead of stretching it. */
  private fitRoom() {
    for (const tex of [this.room, this.roomPhoto]) {
      if (!tex) continue;
      const img = tex.image as { width?: number; height?: number } | undefined;
      const ia = img?.width && img.height ? img.width / img.height : 16 / 9;
      if (this.viewAspect > ia) {
        tex.repeat.set(1, ia / this.viewAspect);
        tex.offset.set(0, (1 - ia / this.viewAspect) / 2);
      } else {
        tex.repeat.set(this.viewAspect / ia, 1);
        // Tall views would only see the bare middle of the wall: lean towards the shelves on the left.
        tex.offset.set((1 - this.viewAspect / ia) * (this.viewAspect < 1 ? 0.14 : 0.5), 0);
      }
    }
  }

  resize(w: number, h: number) {
    this.viewAspect = w / Math.max(1, h);
    this.fitRoom();
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
  }

  setBackground(bg: Background, color: string) {
    this.transparent = bg === 'transparent';
    this.renderer.setClearColor(0x000000, 0);
    switch (bg) {
      case 'transparent':
        this.scene.background = null;
        break;
      case 'green':
        this.scene.background = new THREE.Color('#00b140');
        break;
      case 'solid':
        this.scene.background = new THREE.Color(color);
        break;
      case 'room':
        this.scene.background = this.roomTexture();
        this.fitRoom();
        break;
      default:
        this.scene.background = this.gradient;
    }
  }

  setQuality(q: Quality) {
    const dpr = window.devicePixelRatio || 1;
    const ratio = q === 'low' ? Math.min(dpr, 1) * 0.75 : q === 'medium' ? Math.min(dpr, 1.5) : Math.min(dpr, 2);
    this.renderer.setPixelRatio(ratio);
    if (this.composer) {
      const size = this.renderer.getSize(new THREE.Vector2());
      this.composer.setPixelRatio(ratio);
      this.composer.setSize(size.x, size.y);
    }
    const shadows = q === 'high';
    if (this.renderer.shadowMap.enabled !== shadows) {
      this.renderer.shadowMap.enabled = shadows;
      this.scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (m) (Array.isArray(m) ? m : [m]).forEach((mm) => (mm.needsUpdate = true));
      });
    }
  }

  dispose() {
    this.composer?.dispose();
    this.gradient.dispose();
    this.room?.dispose();
    this.roomPhoto?.dispose();
    this.renderer.dispose();
  }
}
