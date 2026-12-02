import * as THREE from 'three';
import { Stage } from './Stage';
import { CameraRig } from './CameraRig';
import { PlaceholderAvatar } from './PlaceholderAvatar';
import { Sparkles } from './Sparkles';
import type { AvatarRig } from './types';
import { VRMAvatar } from '../vrm/VRMAvatar';
import { loadVRM } from '../vrm/loadVRM';
import { ExpressionController } from '../expressions/ExpressionController';
import { VISEMES } from '../expressions/presets';
import { BlinkController } from '../animation/BlinkController';
import { IdleAnimator, zeroPose, type BodyPose } from '../animation/IdleAnimator';
import { TalkAnimator } from '../animation/TalkAnimator';
import { GestureAnimator } from '../animation/GestureAnimator';
import { IDLE_GESTURES, type GestureName } from '../animation/gestures';
import { rand } from '../utils/math';
import { estimateSpeechSeconds, parseScript, scheduleCues, type TimedCue } from '../animation/Performer';
import { Hearts } from './Hearts';
import { fbm } from '../utils/math';
import { LipSync } from '../audio/LipSync';
import { audioEngine } from '../audio/AudioEngine';
import { BrowserTTS } from '../audio/BrowserTTS';
import { FaceTracker } from '../tracking/FaceTracker';
import { settings, status, type Settings } from '../state/store';
import { clamp, lerp } from '../utils/math';

/** A soft dark blob on the floor that grounds her feet. */
function makeBlobShadow(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(20,8,40,0.7)');
  grad.addColorStop(0.55, 'rgba(20,8,40,0.3)');
  grad.addColorStop(1, 'rgba(20,8,40,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(0.6, 0.6, 1);
  mesh.renderOrder = -1;
  return mesh;
}

/**
 * The real-time core. Owns the Three.js scene and runs a single
 * requestAnimationFrame loop that composes:
 *
 *   idle motion + talk motion + expression pose + (optional) face tracking
 *   emotion weights + lip-sync visemes + blinking
 *
 * and pushes the result into whichever AvatarRig is loaded (VRM or the
 * placeholder). React never re-renders per frame — UI reads status via the
 * store, which is only updated on state transitions.
 */
export class AvatarEngine {
  readonly stage: Stage;
  readonly cam: CameraRig;
  readonly expressions = new ExpressionController();
  readonly blink = new BlinkController();
  readonly idle = new IdleAnimator();
  readonly talk = new TalkAnimator();
  readonly gestures = new GestureAnimator();
  private hearts = new Hearts();
  private wind = new THREE.Vector3();
  private orbitWind = 0;
  private lastAzimuth: number | null = null;
  private show: { cues: TimedCue[]; t: number; next: number; duration: number; restore: Settings['expression'] } | null = null;
  private mouthTrack: { levels: number[]; fps: number; t: number } | null = null;
  private fidgetTimer = rand(6, 12);
  private shadow = makeBlobShadow();
  private chibiAmount = 0;
  private chibiVelocity = 0;
  /** When true the engine only advances through {@link step} (offline reel rendering). */
  manual = false;
  readonly lipSync = new LipSync();
  readonly tracker = new FaceTracker();
  readonly tts = new BrowserTTS((v) => status.set({ ttsSpeaking: v }));
  avatar: AvatarRig | null = null;

  private lookTarget = new THREE.Object3D();
  private sparkles = new Sparkles();
  private pointer = new THREE.Vector2();
  private raf = 0;
  private last = performance.now();
  private accum = 0;
  private fpsFrames = 0;
  private fpsTime = 0;
  private time = 0;
  private resizeObs: ResizeObserver;
  private unsub: () => void;
  private pose: BodyPose = zeroPose();
  private loadToken = 0;
  private anchors: ReturnType<AvatarRig['getAnchors']> | null = null;
  /** Live audio level 0..1 for meters (read by UI via rAF, not React state). */
  level = 0;
  speaking = false;

  constructor(private canvas: HTMLCanvasElement, private container: HTMLElement) {
    this.stage = new Stage(canvas);
    this.cam = new CameraRig(canvas);
    this.stage.scene.add(this.lookTarget);
    this.stage.scene.add(this.sparkles.points);
    this.stage.scene.add(this.hearts.group);
    this.stage.scene.add(this.shadow);
    this.gestures.onEvent = (type) => {
      if (type !== 'hearts') return;
      const origin = this.avatar?.getHandPosition?.('right', new THREE.Vector3()) ?? this.anchors?.head.clone() ?? new THREE.Vector3(0, 1.4, 0.2);
      this.hearts.burst(origin, this.cam.camera);
    };

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    this.resize();

    canvas.addEventListener('pointermove', this.onPointer);
    window.addEventListener('pointermove', this.onPointer);

    this.applySettings(settings.get(), null);
    const unsubSettings = settings.subscribe((s, prev) => this.applySettings(s, prev));
    const unsubStatus = status.subscribe((s, prev) => {
      if (s.bgOverride !== prev.bgOverride) this.refreshBackground();
    });
    this.unsub = () => {
      unsubSettings();
      unsubStatus();
    };
    this.raf = requestAnimationFrame(this.loop);
  }

  private onPointer = (e: PointerEvent) => {
    const r = this.container.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };

  private resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.stage.resize(w, h);
    this.cam.resize(w, h);
    this.sparkles.setViewport(this.stage.renderer.getDrawingBufferSize(new THREE.Vector2()).y, this.cam.camera.fov);
  }

  applySettings(s: Settings, prev: Settings | null) {
    const changed = (k: keyof Settings) => !prev || prev[k] !== s[k];
    if (changed('expression')) this.expressions.set(s.expression);
    if (changed('expressionIntensity')) this.expressions.setIntensity(s.expressionIntensity);
    this.expressions.speed = s.transitionSpeed;
    this.blink.enabled = s.autoBlink;
    this.idle.enabled = s.idleMotion;
    this.idle.intensity = s.idleIntensity;
    this.idle.breathing = s.breathing;
    this.talk.enabled = s.talkMotion;
    this.lipSync.gain = s.lipSyncGain;
    this.lipSync.threshold = s.vadThreshold;
    this.tracker.mirror = s.mirrorTracking;
    if (changed('quality')) this.stage.setQuality(s.quality);
    if (changed('background') || changed('bgColor')) this.refreshBackground();
    if (changed('fov')) {
      this.cam.setFov(s.fov);
      this.sparkles.setViewport(this.stage.renderer.getDrawingBufferSize(new THREE.Vector2()).y, s.fov);
    }
    this.stage.glow = s.glow;
    this.stage.glowStrength = s.glowStrength;
    this.sparkles.points.visible = s.sparkles;
    if (changed('quality')) this.sparkles.setViewport(this.stage.renderer.getDrawingBufferSize(new THREE.Vector2()).y, s.fov);
    if (changed('cameraPreset')) this.cam.frame(s.cameraPreset);
    if (this.avatar && changed('modelRotation')) this.avatar.root.rotation.y = (this.avatar.baseYaw ?? 0) + THREE.MathUtils.degToRad(s.modelRotation);
    if (this.avatar && changed('look')) {
      this.avatar.setLook?.(s.look);
      this.stage.setLook(this.avatar.kind === 'vrm' && s.look.realistic ? 'realistic' : this.avatar.kind);
      // Shape sliders move her head and height: keep the framing on her.
      if (prev && JSON.stringify(prev.look.shape) !== JSON.stringify(s.look.shape)) {
        this.anchors = this.avatar.getAnchors();
        this.cam.setAnchors(this.anchors);
      }
    }
    if (prev && changed('avatarStyle') && this.avatar instanceof PlaceholderAvatar) this.usePlaceholder();
    if (this.avatar instanceof PlaceholderAvatar) {
      if (changed('hairColor')) this.avatar.setHairColor(s.hairColor);
      if (changed('eyeColor')) this.avatar.setEyeColor(s.eyeColor);
    }
  }

  private disposed = false;

  private refreshBackground() {
    const s = settings.get();
    this.stage.setBackground(status.get().bgOverride ?? s.background, s.bgColor);
  }

  private setAvatar(rig: AvatarRig) {
    if (this.disposed) {
      rig.dispose();
      return;
    }
    this.avatar?.dispose();
    this.avatar = rig;
    rig.root.rotation.y = (rig.baseYaw ?? 0) + THREE.MathUtils.degToRad(settings.get().modelRotation);
    this.stage.setLook(rig.kind === 'vrm' && settings.get().look.realistic ? 'realistic' : rig.kind);
    this.stage.scene.add(rig.root);
    this.expressions.setSupportCheck((n) => rig.supports(n));
    rig.setLook?.(settings.get().look);
    this.chibiAmount = 0;
    this.chibiVelocity = 0;
    rig.setLookTarget(this.lookTarget);
    // Settle one frame so bones/anchors are valid before framing.
    rig.setPose(this.pose);
    rig.update(0);
    this.anchors = rig.getAnchors();
    this.cam.setAnchors(this.anchors);
    this.sparkles.points.position.copy(this.anchors.head);
    this.stage.setQuality(settings.get().quality);
    status.set({ model: rig.info });
  }

  usePlaceholder() {
    this.loadToken++;
    const s = settings.get();
    this.setAvatar(new PlaceholderAvatar(s.hairColor, s.eyeColor, s.avatarStyle));
  }

  async loadVRM(source: File | Blob | string, name: string): Promise<void> {
    const token = ++this.loadToken;
    status.set({ loading: `Loading ${name}…` });
    try {
      const vrm = await loadVRM(source, (f) => status.set({ loading: `Loading ${name}… ${Math.round(f * 100)}%` }));
      if (token !== this.loadToken) {
        vrm.scene.removeFromParent();
        return; // superseded by a newer load
      }
      this.setAvatar(new VRMAvatar(vrm, name));
    } finally {
      if (token === this.loadToken) status.set({ loading: null });
    }
  }

  async startTracking() {
    status.set({ trackingLoading: true });
    try {
      await this.tracker.start();
      status.set({ trackingActive: true });
    } finally {
      status.set({ trackingLoading: false });
    }
  }

  stopTracking() {
    this.tracker.stop();
    status.set({ trackingActive: false });
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dtRaw = Math.min(0.1, (now - this.last) / 1000);
    const maxFps = settings.get().maxFps;
    this.accum += dtRaw;
    this.last = now;
    if (this.manual) {
      this.accum = 0;
      return;
    }
    if (maxFps && this.accum < 1 / maxFps - 0.002) return;
    const dt = Math.min(0.1, this.accum);
    this.accum = 0;
    this.tick(dt);

    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 1) {
      status.set({ fps: Math.round(this.fpsFrames / this.fpsTime) });
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }
  };

  private tick(dt: number) {
    this.time += dt;
    const s = settings.get();
    const rig = this.avatar;

    // --- audio → lip-sync --------------------------------------------------
    let scripted: { level: number; viseme: (typeof VISEMES)[number] } | null = null;
    if (this.mouthTrack) {
      const mt = this.mouthTrack;
      mt.t += dt;
      const i = Math.floor(mt.t * mt.fps);
      if (i >= mt.levels.length) this.mouthTrack = null;
      else scripted = { level: mt.levels[i], viseme: (['aa', 'oh', 'aa', 'ih', 'ee', 'aa', 'ou'] as const)[Math.floor(mt.t * 7.3) % 7] };
    }
    this.lipSync.setExternal(scripted ?? this.tts.frame(dt));

    // --- scripted performance ---------------------------------------------
    if (this.show) {
      const sh = this.show;
      sh.t += dt;
      while (sh.next < sh.cues.length && sh.cues[sh.next].time <= sh.t) {
        const { cue } = sh.cues[sh.next++];
        if (cue.kind === 'gesture') this.gestures.play(cue.name);
        else if (cue.kind === 'expression') settings.set({ expression: cue.name });
        else if (cue.kind === 'camera') settings.set({ cameraPreset: cue.preset });
        else if (cue.kind === 'form') this.transform(cue.form === 'toggle' ? undefined : cue.form === 'chibi');
      }
      if (sh.t >= sh.duration) {
        settings.set({ expression: sh.restore });
        this.show = null;
      }
    }
    const ctx = audioEngine.ctx;
    const lip = this.lipSync.process(audioEngine.analyser, ctx?.sampleRate ?? 48000, dt);
    this.level = lip.level;
    if (lip.speaking !== this.speaking) {
      this.speaking = lip.speaking;
      status.set({ speaking: lip.speaking });
    }

    // --- tracking ----------------------------------------------------------
    const track = this.tracker.active ? this.tracker.update(dt) : null;
    const tc = track?.confidence ?? 0;

    // --- face weights ------------------------------------------------------
    const emotion = this.expressions.update(dt);
    const w: Record<string, number> = { ...emotion };
    if (s.autoExpressionFromVoice && lip.speaking) w.happy = Math.max(w.happy ?? 0, 0.3 * s.expressionIntensity);
    if (this.expressions.expression === 'laughing' && w.aa) w.aa *= 0.45 + 0.55 * Math.abs(Math.sin(this.time * 13));

    const talkingMouth = Math.max(...VISEMES.map((v) => lip.visemes[v]));
    for (const v of VISEMES) {
      const emo = (w[v] ?? 0) * (1 - clamp(talkingMouth * 3));
      const tv = track ? (track.weights[v] ?? 0) * tc : 0;
      w[v] = Math.max(emo, lip.visemes[v], tv);
    }
    if (track && tc > 0.01) {
      for (const k of ['happy', 'angry', 'sad', 'surprised']) w[k] = Math.max(w[k] ?? 0, (track.weights[k] ?? 0) * tc);
      const bl = this.blink.update(dt);
      w.blinkLeft = lerp(bl, track.weights.blinkLeft ?? 0, tc);
      w.blinkRight = lerp(bl, track.weights.blinkRight ?? 0, tc);
    } else {
      // Smiles already close the eyes on most models; blinking on top over-closes the lids.
      const suppress = clamp((w.surprised ?? 0) * 0.8 + ((w.happy ?? 0) - 0.4) * 3);
      w.blink = this.blink.update(dt, suppress);
    }

    // --- body pose ---------------------------------------------------------
    const p = this.pose;
    p.head.x = p.head.y = p.head.z = 0;
    p.neck.x = p.neck.y = p.neck.z = 0;
    p.spine.x = p.spine.y = p.spine.z = 0;
    p.chest.x = p.chest.y = p.chest.z = 0;
    p.hips.x = p.hips.y = p.hips.z = 0;
    p.bob = 0;
    p.armSway = 0;
    p.armSwing = 0;
    p.hipShift = 0;
    this.idle.update(dt, p, lip.speaking ? lip.level : 0);
    const t = this.talk.update(dt, lip.level, lip.speaking);
    const ho = this.expressions.headOffset;
    const em = this.expressions.motion(this.time);
    p.head.x += t.x + ho.x + em.x;
    p.head.y += t.y + ho.y + em.y;
    p.head.z += t.z + ho.z + em.z;
    p.bob += em.bob;

    // --- idle life: now and then she does something small by herself -------
    if (s.idleFidgets && !this.manual && !this.show && !this.gestures.playing && !lip.speaking && !track) {
      this.fidgetTimer -= dt;
      if (this.fidgetTimer <= 0 && IDLE_GESTURES.length) {
        this.gestures.play(IDLE_GESTURES[Math.floor(Math.random() * IDLE_GESTURES.length)]);
        this.fidgetTimer = rand(9, 22);
      }
    } else if (this.fidgetTimer < 4) {
      this.fidgetTimer = rand(5, 10);
    }
    // a faint, drifting smile so a neutral face is never frozen
    w.relaxed = Math.max(w.relaxed ?? 0, 0.07 + 0.06 * fbm(this.time * 0.18, 31));

    // --- gestures ----------------------------------------------------------
    const g = this.gestures.update(dt);
    if (g.active) {
      p.head.x += g.head[0];
      p.head.y += g.head[1];
      p.head.z += g.head[2];
      p.chest.x += g.chest[0];
      p.chest.y += g.chest[1];
      p.chest.z += g.chest[2];
      p.hips.x += g.hips[0];
      p.hips.y += g.hips[1];
      p.hips.z += g.hips[2];
      p.bob += g.bob;
      const gf = g.face;
      // A gesture that sets the eyelids (a wink, eyes closed for a kiss) replaces auto-blink.
      const lids = clamp(Math.max(gf.blink ?? 0, gf.blinkLeft ?? 0, gf.blinkRight ?? 0) * 1.5);
      if (w.blink != null) w.blink *= 1 - lids;
      for (const k in gf) w[k] = Math.max(w[k] ?? 0, gf[k]);
    }
    if (s.eyeMode === 'mouse') {
      p.head.y += this.pointer.x * 0.22;
      p.head.x += -this.pointer.y * 0.12;
    }
    if (track && tc > 0.01) {
      p.head.x = lerp(p.head.x, track.head.x, tc);
      p.head.y = lerp(p.head.y, track.head.y, tc);
      p.head.z = lerp(p.head.z, track.head.z, tc);
      p.spine.y += track.head.y * 0.15 * tc;
    }

    // --- gaze --------------------------------------------------------------
    if (rig) {
      const anchors = this.anchors ?? rig.getAnchors();
      const cam = this.cam.camera;
      const eo = this.idle.eyeOffset;
      if (s.eyeMode === 'mouse') {
        const v = new THREE.Vector3(this.pointer.x, this.pointer.y, 0.5).unproject(cam);
        const dir = v.sub(cam.position).normalize();
        const dist = (anchors.head.z + 0.6 - cam.position.z) / (dir.z || -1e-3);
        this.lookTarget.position.copy(cam.position).addScaledVector(dir, Math.abs(dist));
      } else {
        const base = s.eyeMode === 'camera' ? cam.position : anchors.head.clone().add(new THREE.Vector3(0, 0, 1.2));
        const d = base.distanceTo(anchors.head);
        const scale = (s.eyeMode === 'wander' ? 0.5 : 0.12) * d;
        this.lookTarget.position.set(base.x + eo.x * scale, base.y + eo.y * scale, base.z);
      }
      // Hair and clothing: a light breeze, plus a push when the view swings round her.
      const ct = this.cam.controls.target;
      const cp = this.cam.camera.position;
      const az = Math.atan2(cp.x - ct.x, cp.z - ct.z);
      if (this.lastAzimuth != null && dt > 0) {
        let d = az - this.lastAzimuth;
        if (d > Math.PI) d -= Math.PI * 2;
        else if (d < -Math.PI) d += Math.PI * 2;
        this.orbitWind += clamp(d / dt, -6, 6) * 0.02;
      }
      this.lastAzimuth = az;
      this.orbitWind *= Math.exp(-dt * 3.5);
      const ow = clamp(this.orbitWind, -0.32, 0.32);
      const breeze = 0.035 + 0.03 * fbm(this.time * 0.35, 21);
      this.wind.set(
        Math.cos(az) * ow + fbm(this.time * 0.5, 22) * breeze,
        0,
        -Math.sin(az) * ow + fbm(this.time * 0.43, 23) * breeze,
      );
      // Chibi transformation: a springy morph with a little overshoot and a puff of hearts.
      const chibiTarget = s.look.chibi ? 1 : 0;
      if (Math.abs(chibiTarget - this.chibiAmount) > 0.001 || Math.abs(this.chibiVelocity) > 0.01) {
        const h = Math.min(dt, 1 / 30);
        this.chibiVelocity += ((chibiTarget - this.chibiAmount) * 90 - this.chibiVelocity * 12) * h;
        this.chibiAmount += this.chibiVelocity * h;
        if (Math.abs(chibiTarget - this.chibiAmount) <= 0.001 && Math.abs(this.chibiVelocity) <= 0.01) {
          this.chibiAmount = chibiTarget;
          this.chibiVelocity = 0;
          rig.settlePhysics?.();
        }
        rig.setChibi?.(this.chibiAmount);
        this.anchors = rig.getAnchors();
        this.cam.setAnchors(this.anchors);
        this.cam.frame(s.cameraPreset);
        this.sparkles.points.position.copy(this.anchors.head);
      }
      // soft contact shadow under her feet
      const hipsPos = anchors.hips;
      const size = Math.max(0.25, anchors.height * 0.42);
      this.shadow.position.set(hipsPos.x, 0.003, hipsPos.z);
      this.shadow.scale.set(size, size, 1);
      rig.setWind?.(this.wind);
      rig.setFace(w);
      rig.setGesture?.(g.active ? g : null);
      rig.setPose(p);
      rig.update(dt);
    }

    this.cam.update(dt);
    this.sparkles.update(this.time);
    this.hearts.update(dt);
    this.stage.render(this.cam.camera);
    // Same task as the render, so the WebGL buffer is still valid for copying.
    for (const fn of this.afterRender) fn(this.canvas);
  }

  /** Switch between her normal and chibi bodies (no argument = toggle), with a puff of hearts. */
  transform(chibi?: boolean) {
    const look = settings.get().look;
    const next = chibi ?? !look.chibi;
    if (next === look.chibi) return;
    settings.set({ look: { ...look, chibi: next } });
    const origin = this.anchors?.chest.clone() ?? new THREE.Vector3(0, 1.1, 0);
    origin.z += 0.15;
    this.hearts.burst(origin, this.cam.camera);
  }

  /** Play a gesture from the library (queued if one is already running). */
  playGesture(name: GestureName) {
    this.gestures.play(name);
  }

  /**
   * Perform a written script: `[wave] Hi! [kiss] Mwah!`. Gestures and
   * expressions fire as the speech reaches them.
   *
   * - `speechSeconds` given: the speech is assumed to be playing already (an
   *   audio file, the bridge, or a mouth track) and lasts that long.
   * - otherwise the line is spoken with the browser's voice.
   *
   * Returns the performance length in seconds and any unknown tags.
   */
  perform(script: string, opts: { speechSeconds?: number; speechStart?: number; speak?: boolean } = {}) {
    const parsed = parseScript(script);
    const speak = opts.speak ?? opts.speechSeconds == null;
    const seconds = opts.speechSeconds ?? estimateSpeechSeconds(parsed.text);
    const { cues, duration } = scheduleCues(parsed, opts.speechStart ?? (speak ? 0.15 : 0), seconds);
    this.show = { cues, t: 0, next: 0, duration, restore: this.show?.restore ?? settings.get().expression };
    if (speak && parsed.text && this.tts.supported) this.tts.speak(parsed.text);
    return { duration, text: parsed.text, unknown: parsed.unknown };
  }

  /** Drive the mouth from a loudness track (0..1 per frame) instead of live audio. */
  setMouthTrack(levels: number[] | null, fps = 30) {
    this.mouthTrack = levels ? { levels, fps, t: 0 } : null;
  }

  /** Advance exactly `dt` seconds and render (use with `manual = true`). */
  step(dt: number) {
    this.tick(dt);
  }

  /** Callbacks run right after each frame renders (used by the reel recorder). */
  readonly afterRender = new Set<(canvas: HTMLCanvasElement) => void>();

  /** Capture the current frame as a PNG (respects transparency). */
  snapshot(): string {
    this.stage.render(this.cam.camera);
    return this.canvas.toDataURL('image/png');
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.unsub();
    this.resizeObs.disconnect();
    this.canvas.removeEventListener('pointermove', this.onPointer);
    window.removeEventListener('pointermove', this.onPointer);
    this.tracker.stop();
    this.tts.stop();
    this.avatar?.dispose();
    this.sparkles.dispose();
    this.hearts.dispose();
    this.cam.dispose();
    this.stage.dispose();
  }
}
