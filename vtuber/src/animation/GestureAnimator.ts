import { GESTURES, HAND_SHAPES, type Anchor, type BodyKey, type Gesture, type GestureEvent, type GestureName, type HandKey, type Vec3 } from './gestures';
import { smoothstep } from '../utils/math';

/** Where one hand should be this frame. The rig turns this into arm rotations with IK. */
export interface HandGoal {
  /** 0 = arm at rest, 1 = fully at the goal */
  weight: number;
  anchor: Anchor;
  pos: Vec3;
  /** second anchor/position to blend towards (keys with different anchors) */
  anchor2: Anchor;
  pos2: Vec3;
  mix: number;
  fingers: Vec3 | null;
  palm: Vec3 | null;
  /** finger curl radians: thumb, index, middle, ring, little */
  curl: number[];
  elbow: Vec3 | null;
}

export interface GestureFrame {
  right: HandGoal | null;
  left: HandGoal | null;
  head: Vec3;
  chest: Vec3;
  hips: Vec3;
  bob: number;
  face: Record<string, number>;
  active: boolean;
}

const ZERO: Vec3 = [0, 0, 0];
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ease = (t: number) => smoothstep(0, 1, t);

function sampleHand(keys: HandKey[] | undefined, t: number, easeIn: number, easeOut: number): HandGoal | null {
  if (!keys?.length) return null;
  const first = keys[0];
  const last = keys[keys.length - 1];
  let a = first;
  let b = first;
  let u = 0;
  let weight = 1;
  if (t <= first.t) {
    weight = ease((t - (first.t - easeIn)) / easeIn);
  } else if (t >= last.t) {
    a = b = last;
    weight = 1 - ease((t - last.t) / easeOut);
  } else {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    a = keys[i];
    b = keys[i + 1];
    u = ease((t - a.t) / Math.max(1e-4, b.t - a.t));
  }
  if (weight <= 0.0005) return null;

  const mixDir = (x: Vec3 | undefined, y: Vec3 | undefined): Vec3 | null => (x && y ? lerp3(x, y, u) : (x ?? y ?? null));
  let fingers = mixDir(a.fingers, b.fingers);
  let pos = a.pos;
  let pos2 = b.pos;
  const waveAmp = (a.wave?.[0] ?? 0) * (1 - u) + (b.wave?.[0] ?? 0) * u;
  if (waveAmp > 0 && fingers) {
    const hz = a.wave?.[1] ?? b.wave?.[1] ?? 2.5;
    const s = Math.sin(t * hz * Math.PI * 2) * waveAmp * weight;
    fingers = [fingers[0] + s * 0.5, fingers[1], fingers[2]];
    pos = [pos[0] + s * 0.02, pos[1], pos[2]];
    pos2 = [pos2[0] + s * 0.02, pos2[1], pos2[2]];
  }
  const ca = HAND_SHAPES[a.shape ?? 'relaxed'];
  const cb = HAND_SHAPES[b.shape ?? 'relaxed'];
  return {
    weight,
    anchor: a.anchor,
    pos,
    anchor2: b.anchor,
    pos2,
    mix: u,
    fingers,
    palm: mixDir(a.palm, b.palm),
    curl: ca.map((v, i) => v + (cb[i] - v) * u),
    elbow: mixDir(a.elbow, b.elbow),
  };
}

function sampleBody(keys: BodyKey[] | undefined, t: number, duration: number, out: GestureFrame) {
  out.head = ZERO;
  out.chest = ZERO;
  out.hips = ZERO;
  out.bob = 0;
  out.face = {};
  if (!keys?.length) return;
  const first = keys[0];
  const last = keys[keys.length - 1];
  const rest: BodyKey = { t: 0 };
  let a: BodyKey = rest;
  let b: BodyKey = first;
  let u: number;
  if (t <= first.t) {
    u = ease(t / Math.max(1e-4, first.t));
  } else if (t >= last.t) {
    a = last;
    b = rest;
    u = ease((t - last.t) / Math.max(1e-4, duration - last.t));
  } else {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    a = keys[i];
    b = keys[i + 1];
    u = ease((t - a.t) / Math.max(1e-4, b.t - a.t));
  }
  out.head = lerp3(a.head ?? ZERO, b.head ?? ZERO, u);
  out.chest = lerp3(a.chest ?? ZERO, b.chest ?? ZERO, u);
  out.hips = lerp3(a.hips ?? ZERO, b.hips ?? ZERO, u);
  out.bob = (a.bob ?? 0) + ((b.bob ?? 0) - (a.bob ?? 0)) * u;
  const names = new Set([...Object.keys(a.face ?? {}), ...Object.keys(b.face ?? {})]);
  for (const n of names) {
    const va = a.face?.[n];
    const vb = b.face?.[n];
    // A blink override only applies while a key asks for it.
    out.face[n] = (va ?? 0) + ((vb ?? 0) - (va ?? 0)) * u;
  }
}

/**
 * Plays one gesture at a time on top of idle motion. A gesture requested
 * while another is running is queued so arms never snap between poses.
 */
export class GestureAnimator {
  private current: Gesture | null = null;
  private name: GestureName | null = null;
  private t = 0;
  private pending: GestureName | null = null;
  private fired = new Set<GestureEvent>();
  readonly frame: GestureFrame = { right: null, left: null, head: ZERO, chest: ZERO, hips: ZERO, bob: 0, face: {}, active: false };
  /** Called when a gesture reaches one of its events (e.g. the kiss leaving the hand). */
  onEvent: (type: GestureEvent['type']) => void = () => {};

  get playing(): GestureName | null {
    return this.name;
  }

  play(name: GestureName) {
    if (!(name in GESTURES)) return;
    if (this.current) {
      this.pending = name;
      return;
    }
    this.start(name);
  }

  stop() {
    this.pending = null;
    if (this.current) this.t = Math.max(this.t, this.current.duration - 0.6);
  }

  private start(name: GestureName) {
    this.current = GESTURES[name];
    this.name = name;
    this.t = 0;
    this.fired.clear();
  }

  update(dt: number): GestureFrame {
    const f = this.frame;
    const g = this.current;
    if (!g) {
      f.right = f.left = null;
      f.head = f.chest = f.hips = ZERO;
      f.bob = 0;
      f.face = {};
      f.active = false;
      return f;
    }
    this.t += dt;
    const t = this.t;
    const [easeIn, easeOut] = g.ease ?? [0.45, 0.6];
    f.right = sampleHand(g.right, t, easeIn, easeOut);
    f.left = sampleHand(g.left, t, easeIn, easeOut);
    sampleBody(g.body, t, g.duration, f);
    f.active = true;
    for (const e of g.events ?? []) {
      if (t >= e.t && !this.fired.has(e)) {
        this.fired.add(e);
        this.onEvent(e.type);
      }
    }
    if (t >= g.duration) {
      this.current = null;
      this.name = null;
      if (this.pending) {
        const next = this.pending;
        this.pending = null;
        this.start(next);
      }
    }
    return f;
  }
}
