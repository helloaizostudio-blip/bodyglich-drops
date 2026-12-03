/**
 * Gesture library.
 *
 * Gestures are described by *where the hands go* rather than by raw bone
 * angles, so they work on any humanoid VRM: the rig solves the arms with IK.
 *
 * Coordinates are "character space" in metres for a ~1.6 m tall avatar (the
 * rig rescales by arm length): +y up, +z forward (towards the viewer) and
 * +x **outward** on the hand's own side, so the same numbers work for either
 * hand. Positions are offsets from an anchor bone.
 */
export type Vec3 = [number, number, number];
export type Anchor = 'head' | 'chest' | 'hips' | 'shoulder';
export type HandShape = 'relaxed' | 'open' | 'fist' | 'point' | 'peace' | 'thumb';

export interface HandKey {
  /** seconds from gesture start */
  t: number;
  anchor: Anchor;
  /** wrist position relative to the anchor */
  pos: Vec3;
  /** direction the fingers point */
  fingers?: Vec3;
  /** direction the palm faces */
  palm?: Vec3;
  shape?: HandShape;
  /** side-to-side hand wave while this key is held: [amplitude 0..1, Hz] */
  wave?: [number, number];
  /** where the elbow should point (default: down, out and slightly back) */
  elbow?: Vec3;
}

export interface BodyKey {
  t: number;
  /** radians added on top of idle motion */
  head?: Vec3;
  chest?: Vec3;
  hips?: Vec3;
  /** vertical bounce in metres */
  bob?: number;
  /** expression weights; `blink`, `blinkLeft` and `blinkRight` override auto-blink */
  face?: Record<string, number>;
}

export interface GestureEvent {
  t: number;
  type: 'hearts';
}

export interface Gesture {
  label: string;
  emoji: string;
  duration: number;
  right?: HandKey[];
  left?: HandKey[];
  body?: BodyKey[];
  events?: GestureEvent[];
  /** seconds to ease the arms in and out (default 0.45 / 0.6) */
  ease?: [number, number];
  /** a small natural action she may do by herself while idle */
  idle?: boolean;
}

const UP: Vec3 = [0, 1, 0];
const FWD: Vec3 = [0, 0, 1];

/** Mirror helper: the same key list for the left hand. */
const both = (keys: HandKey[]) => ({ right: keys, left: keys });

const define = <K extends string>(g: Record<K, Gesture>) => g;

export const GESTURES = define({
  wave: {
    label: 'Wave',
    emoji: '👋',
    duration: 2.6,
    right: [
      { t: 0.5, anchor: 'shoulder', pos: [0.1, 0.15, 0.16], fingers: [0.1, 1, 0.05], palm: FWD, shape: 'open', wave: [1, 2.6] },
      { t: 2.0, anchor: 'shoulder', pos: [0.1, 0.15, 0.16], fingers: [0.1, 1, 0.05], palm: FWD, shape: 'open', wave: [1, 2.6] },
    ],
    body: [
      { t: 0.5, head: [0, 0, -0.12], chest: [0, 0, -0.03], face: { happy: 0.42 } },
      { t: 2.0, head: [0, 0, -0.12], chest: [0, 0, -0.03], face: { happy: 0.42 } },
    ],
  },
  kiss: {
    label: 'Flying kiss',
    emoji: '😘',
    duration: 3.4,
    ease: [0.55, 0.75],
    right: [
      // fingertips on the lips, palm towards the face
      { t: 0.6, anchor: 'head', pos: [0.055, -0.09, 0.125], fingers: [-0.62, 0.75, -0.05], palm: [-0.25, -0.1, -1], shape: 'open' },
      { t: 1.1, anchor: 'head', pos: [0.055, -0.09, 0.125], fingers: [-0.62, 0.75, -0.05], palm: [-0.25, -0.1, -1], shape: 'open' },
      // sweep out towards the viewer, palm up
      { t: 1.55, anchor: 'head', pos: [0.1, -0.1, 0.33], fingers: [0.05, 0.3, 0.95], palm: [-0.1, 0.95, -0.25], shape: 'open' },
      { t: 2.5, anchor: 'head', pos: [0.11, -0.11, 0.34], fingers: [0.05, 0.3, 0.95], palm: [-0.1, 0.95, -0.25], shape: 'open' },
    ],
    body: [
      { t: 0.45, head: [0.04, 0, 0], face: { happy: 0.2 } },
      { t: 0.7, head: [0.1, 0, -0.04], chest: [0.04, 0, 0], face: { ou: 0.95, blink: 1 } },
      { t: 1.1, head: [0.1, 0, -0.04], chest: [0.04, 0, 0], face: { ou: 0.95, blink: 1 } },
      { t: 1.5, head: [-0.07, -0.06, 0.12], chest: [0.05, 0, 0.02], face: { relaxed: 0.55, blinkLeft: 1, blink: 0, aa: 0.15 } },
      { t: 2.6, head: [-0.07, -0.06, 0.12], chest: [0.05, 0, 0.02], face: { relaxed: 0.55, blinkLeft: 1, blink: 0, aa: 0.15 } },
    ],
    events: [{ t: 1.4, type: 'hearts' }],
  },
  peace: {
    label: 'Peace',
    emoji: '✌️',
    duration: 2.6,
    right: [
      { t: 0.5, anchor: 'head', pos: [0.13, 0.03, 0.1], fingers: [-0.25, 1, 0.05], palm: FWD, shape: 'peace' },
      { t: 2.0, anchor: 'head', pos: [0.13, 0.03, 0.1], fingers: [-0.25, 1, 0.05], palm: FWD, shape: 'peace' },
    ],
    body: [
      { t: 0.5, head: [0, 0, -0.14], face: { happy: 0.42, blinkRight: 1, blink: 0 } },
      { t: 2.0, head: [0, 0, -0.14], face: { happy: 0.42, blinkRight: 1, blink: 0 } },
    ],
  },
  thumbsUp: {
    label: 'Thumbs up',
    emoji: '👍',
    duration: 2.4,
    right: [
      { t: 0.5, anchor: 'chest', pos: [0.13, 0.1, 0.28], fingers: [-0.9, 0.1, 0.3], palm: [-0.2, 0, -1], shape: 'thumb' },
      { t: 1.8, anchor: 'chest', pos: [0.13, 0.11, 0.3], fingers: [-0.9, 0.1, 0.3], palm: [-0.2, 0, -1], shape: 'thumb' },
    ],
    body: [
      { t: 0.5, head: [0.05, 0, 0.05], face: { happy: 0.42 } },
      { t: 1.8, head: [0.05, 0, 0.05], face: { happy: 0.42 } },
    ],
  },
  point: {
    label: 'Point at you',
    emoji: '👉',
    duration: 2.4,
    right: [
      { t: 0.45, anchor: 'chest', pos: [0.08, 0.12, 0.36], fingers: [-0.12, 0.08, 1], palm: [-0.9, -0.3, 0], shape: 'point' },
      { t: 1.8, anchor: 'chest', pos: [0.08, 0.12, 0.38], fingers: [-0.12, 0.08, 1], palm: [-0.9, -0.3, 0], shape: 'point' },
    ],
    body: [
      { t: 0.45, head: [-0.03, 0, 0.06], chest: [0.03, -0.08, 0], face: { happy: 0.42 } },
      { t: 1.8, head: [-0.03, 0, 0.06], chest: [0.03, -0.08, 0], face: { happy: 0.42 } },
    ],
  },
  think: {
    label: 'Thinking',
    emoji: '🤔',
    duration: 3.2,
    right: [
      { t: 0.6, anchor: 'head', pos: [0.035, -0.12, 0.115], fingers: [-0.45, 0.85, -0.05], palm: [-0.3, -0.2, -1], shape: 'point' },
      { t: 2.5, anchor: 'head', pos: [0.035, -0.12, 0.115], fingers: [-0.45, 0.85, -0.05], palm: [-0.3, -0.2, -1], shape: 'point' },
    ],
    body: [
      { t: 0.6, head: [-0.1, 0.16, 0.1], face: { surprised: 0.15, ih: 0.1 } },
      { t: 2.5, head: [-0.1, 0.16, 0.1], face: { surprised: 0.15, ih: 0.1 } },
    ],
  },
  giggle: {
    label: 'Giggle',
    emoji: '🤭',
    duration: 2.8,
    right: [
      { t: 0.5, anchor: 'head', pos: [0.045, -0.06, 0.13], fingers: [-0.75, 0.6, -0.05], palm: [-0.2, -0.2, -1], shape: 'open' },
      { t: 2.1, anchor: 'head', pos: [0.045, -0.06, 0.13], fingers: [-0.75, 0.6, -0.05], palm: [-0.2, -0.2, -1], shape: 'open' },
    ],
    body: [
      { t: 0.5, head: [0.08, 0, 0.08], bob: 0, face: { happy: 0.9 } },
      { t: 0.9, head: [0.1, 0, 0.08], bob: 0.008, face: { happy: 1 } },
      { t: 1.3, head: [0.08, 0, 0.08], bob: 0, face: { happy: 0.9 } },
      { t: 1.7, head: [0.1, 0, 0.08], bob: 0.008, face: { happy: 1 } },
      { t: 2.1, head: [0.08, 0, 0.08], bob: 0, face: { happy: 0.9 } },
    ],
  },
  shy: {
    label: 'Shy',
    emoji: '🥰',
    duration: 3,
    ...both([
      { t: 0.6, anchor: 'head', pos: [0.1, -0.085, 0.09], fingers: [-0.25, 0.95, -0.05], palm: [-0.75, 0, -0.65], shape: 'open' },
      { t: 2.3, anchor: 'head', pos: [0.1, -0.085, 0.09], fingers: [-0.25, 0.95, -0.05], palm: [-0.75, 0, -0.65], shape: 'open' },
    ]),
    body: [
      { t: 0.6, head: [0.12, 0, 0.1], chest: [0.03, 0, 0], face: { happy: 0.42 } },
      { t: 1.4, head: [0.12, 0, -0.08], chest: [0.03, 0, 0], face: { happy: 0.42 } },
      { t: 2.3, head: [0.12, 0, 0.1], chest: [0.03, 0, 0], face: { happy: 0.42 } },
    ],
  },
  cheer: {
    label: 'Cheer',
    emoji: '🙌',
    duration: 2.8,
    ...both([
      { t: 0.45, anchor: 'shoulder', pos: [0.1, 0.36, 0.06], fingers: [0.2, 1, 0], palm: FWD, shape: 'open', elbow: [1, -0.2, -0.2] },
      { t: 2.1, anchor: 'shoulder', pos: [0.1, 0.36, 0.06], fingers: [0.2, 1, 0], palm: FWD, shape: 'open', elbow: [1, -0.2, -0.2], wave: [0.5, 2.2] },
    ]),
    body: [
      { t: 0.45, head: [-0.1, 0, 0], bob: 0.012, face: { happy: 0.9, aa: 0.35 } },
      { t: 0.9, head: [-0.1, 0, 0], bob: 0, face: { happy: 0.9, aa: 0.3 } },
      { t: 1.3, head: [-0.1, 0, 0], bob: 0.012, face: { happy: 0.9, aa: 0.35 } },
      { t: 1.7, head: [-0.1, 0, 0], bob: 0, face: { happy: 0.9, aa: 0.3 } },
      { t: 2.1, head: [-0.1, 0, 0], bob: 0.01, face: { happy: 0.9, aa: 0.3 } },
    ],
  },
  clap: {
    label: 'Clap',
    emoji: '👏',
    duration: 2.6,
    ...both([
      { t: 0.45, anchor: 'chest', pos: [0.02, 0.1, 0.24], fingers: [-0.2, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 0.62, anchor: 'chest', pos: [0.085, 0.1, 0.24], fingers: [-0.1, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 0.8, anchor: 'chest', pos: [0.02, 0.1, 0.24], fingers: [-0.2, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 0.98, anchor: 'chest', pos: [0.085, 0.1, 0.24], fingers: [-0.1, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 1.16, anchor: 'chest', pos: [0.02, 0.1, 0.24], fingers: [-0.2, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 1.34, anchor: 'chest', pos: [0.085, 0.1, 0.24], fingers: [-0.1, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 1.52, anchor: 'chest', pos: [0.02, 0.1, 0.24], fingers: [-0.2, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 1.7, anchor: 'chest', pos: [0.085, 0.1, 0.24], fingers: [-0.1, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
      { t: 1.88, anchor: 'chest', pos: [0.02, 0.1, 0.24], fingers: [-0.2, 0.75, 0.6], palm: [-1, 0, 0], shape: 'open' },
    ]),
    body: [
      { t: 0.45, head: [0.03, 0, 0.05], face: { happy: 0.42 } },
      { t: 1.9, head: [0.03, 0, -0.05], face: { happy: 0.42 } },
    ],
  },
  shrug: {
    label: 'Shrug',
    emoji: '🤷',
    duration: 2.6,
    ...both([
      { t: 0.5, anchor: 'shoulder', pos: [0.2, -0.08, 0.16], fingers: [0.75, 0.15, 0.6], palm: [0, 1, 0.1], shape: 'open' },
      { t: 1.9, anchor: 'shoulder', pos: [0.2, -0.08, 0.16], fingers: [0.75, 0.15, 0.6], palm: [0, 1, 0.1], shape: 'open' },
    ]),
    body: [
      { t: 0.5, head: [0.02, 0, 0.16], bob: 0.006, face: { surprised: 0.2, sad: 0.15 } },
      { t: 1.9, head: [0.02, 0, 0.16], bob: 0.006, face: { surprised: 0.2, sad: 0.15 } },
    ],
  },
  hips: {
    label: 'Hands on hips',
    emoji: '💁',
    duration: 3,
    ...both([
      { t: 0.5, anchor: 'hips', pos: [0.135, 0.07, 0.03], fingers: [-0.55, -0.75, 0.35], palm: [-0.8, 0.3, -0.5], shape: 'relaxed', elbow: [1, -0.1, -0.5] },
      { t: 2.3, anchor: 'hips', pos: [0.135, 0.07, 0.03], fingers: [-0.55, -0.75, 0.35], palm: [-0.8, 0.3, -0.5], shape: 'relaxed', elbow: [1, -0.1, -0.5] },
    ]),
    body: [
      { t: 0.5, head: [-0.04, 0, 0.1], hips: [0, 0, 0.05], chest: [0, 0, -0.04], face: { happy: 0.4 } },
      { t: 2.3, head: [-0.04, 0, 0.1], hips: [0, 0, 0.05], chest: [0, 0, -0.04], face: { happy: 0.4 } },
    ],
  },
  dance: {
    label: 'Dance',
    emoji: '💃',
    duration: 4.2,
    right: [
      { t: 0.5, anchor: 'shoulder', pos: [0.2, 0.1, 0.14], fingers: [0.5, 0.85, 0.1], palm: FWD, shape: 'open' },
      { t: 1.0, anchor: 'shoulder', pos: [0.1, 0.24, 0.16], fingers: [0.1, 1, 0.1], palm: FWD, shape: 'open' },
      { t: 1.5, anchor: 'shoulder', pos: [0.2, 0.1, 0.14], fingers: [0.5, 0.85, 0.1], palm: FWD, shape: 'open' },
      { t: 2.0, anchor: 'shoulder', pos: [0.1, 0.24, 0.16], fingers: [0.1, 1, 0.1], palm: FWD, shape: 'open' },
      { t: 2.5, anchor: 'shoulder', pos: [0.2, 0.1, 0.14], fingers: [0.5, 0.85, 0.1], palm: FWD, shape: 'open' },
      { t: 3.0, anchor: 'shoulder', pos: [0.1, 0.24, 0.16], fingers: [0.1, 1, 0.1], palm: FWD, shape: 'open' },
      { t: 3.5, anchor: 'shoulder', pos: [0.2, 0.1, 0.14], fingers: [0.5, 0.85, 0.1], palm: FWD, shape: 'open' },
    ],
    left: [
      { t: 0.5, anchor: 'shoulder', pos: [0.1, 0.24, 0.16], fingers: [0.1, 1, 0.1], palm: FWD, shape: 'open' },
      { t: 1.0, anchor: 'shoulder', pos: [0.2, 0.1, 0.14], fingers: [0.5, 0.85, 0.1], palm: FWD, shape: 'open' },
      { t: 1.5, anchor: 'shoulder', pos: [0.1, 0.24, 0.16], fingers: [0.1, 1, 0.1], palm: FWD, shape: 'open' },
      { t: 2.0, anchor: 'shoulder', pos: [0.2, 0.1, 0.14], fingers: [0.5, 0.85, 0.1], palm: FWD, shape: 'open' },
      { t: 2.5, anchor: 'shoulder', pos: [0.1, 0.24, 0.16], fingers: [0.1, 1, 0.1], palm: FWD, shape: 'open' },
      { t: 3.0, anchor: 'shoulder', pos: [0.2, 0.1, 0.14], fingers: [0.5, 0.85, 0.1], palm: FWD, shape: 'open' },
      { t: 3.5, anchor: 'shoulder', pos: [0.1, 0.24, 0.16], fingers: [0.1, 1, 0.1], palm: FWD, shape: 'open' },
    ],
    body: [
      { t: 0.5, head: [0, 0, 0.12], chest: [0, 0, 0.06], hips: [0, 0, -0.07], bob: 0.01, face: { happy: 0.8 } },
      { t: 1.0, head: [0, 0, -0.12], chest: [0, 0, -0.06], hips: [0, 0, 0.07], bob: 0, face: { happy: 0.8 } },
      { t: 1.5, head: [0, 0, 0.12], chest: [0, 0, 0.06], hips: [0, 0, -0.07], bob: 0.01, face: { happy: 0.8 } },
      { t: 2.0, head: [0, 0, -0.12], chest: [0, 0, -0.06], hips: [0, 0, 0.07], bob: 0, face: { happy: 0.8 } },
      { t: 2.5, head: [0, 0, 0.12], chest: [0, 0, 0.06], hips: [0, 0, -0.07], bob: 0.01, face: { happy: 0.8 } },
      { t: 3.0, head: [0, 0, -0.12], chest: [0, 0, -0.06], hips: [0, 0, 0.07], bob: 0, face: { happy: 0.8 } },
      { t: 3.5, head: [0, 0, 0.12], chest: [0, 0, 0.06], hips: [0, 0, -0.07], bob: 0.01, face: { happy: 0.8 } },
    ],
  },
  glance: {
    label: 'Glance away',
    emoji: '👀',
    duration: 2.8,
    idle: true,
    body: [
      { t: 0.5, head: [0.02, 0.3, 0.05], chest: [0, 0.06, 0] },
      { t: 1.5, head: [0.02, 0.3, 0.05], chest: [0, 0.06, 0] },
      { t: 2.2, head: [0, 0, 0], face: { happy: 0.3 } },
    ],
  },
  hairTouch: {
    label: 'Touch hair',
    emoji: '💇',
    duration: 3.2,
    idle: true,
    ease: [0.6, 0.7],
    right: [
      { t: 0.7, anchor: 'head', pos: [0.115, -0.02, 0.07], fingers: [-0.35, 0.9, -0.1], palm: [-0.9, 0, -0.3], shape: 'relaxed' },
      { t: 1.4, anchor: 'head', pos: [0.118, -0.07, 0.065], fingers: [-0.3, 0.9, -0.1], palm: [-0.9, 0, -0.3], shape: 'relaxed' },
      { t: 2.1, anchor: 'head', pos: [0.115, -0.02, 0.07], fingers: [-0.35, 0.9, -0.1], palm: [-0.9, 0, -0.3], shape: 'relaxed' },
    ],
    body: [
      { t: 0.7, head: [0.04, -0.08, -0.12] },
      { t: 2.1, head: [0.04, -0.08, -0.12], face: { happy: 0.25 } },
    ],
  },
  stretch: {
    label: 'Stretch',
    emoji: '🙆',
    duration: 3.8,
    idle: true,
    ease: [0.8, 0.9],
    ...both([
      { t: 0.9, anchor: 'shoulder', pos: [0.05, 0.4, -0.02], fingers: [-0.2, 1, 0], palm: [0, 0.3, 1], shape: 'relaxed', elbow: [1, 0, -0.3] },
      { t: 2.3, anchor: 'shoulder', pos: [0.04, 0.42, -0.04], fingers: [-0.2, 1, 0], palm: [0, 0.3, 1], shape: 'open', elbow: [1, 0, -0.3] },
    ]),
    body: [
      { t: 0.9, head: [-0.14, 0, 0], chest: [-0.07, 0, 0], bob: 0.008, face: { blink: 1, aa: 0.25 } },
      { t: 2.3, head: [-0.16, 0, 0.05], chest: [-0.08, 0, 0], bob: 0.012, face: { blink: 1, aa: 0.3 } },
      { t: 3.1, head: [0, 0, 0], face: { happy: 0.35 } },
    ],
  },
  lookDown: {
    label: 'Shy look',
    emoji: '☺️',
    duration: 2.8,
    idle: true,
    body: [
      { t: 0.6, head: [0.2, -0.1, 0.06], face: { happy: 0.3 } },
      { t: 1.5, head: [0.2, -0.1, 0.06], face: { happy: 0.4 } },
      { t: 2.2, head: [-0.02, 0, 0], face: { happy: 0.3 } },
    ],
  },
  nod: {
    label: 'Nod',
    emoji: '🙂',
    duration: 1.8,
    body: [
      { t: 0.25, head: [0.2, 0, 0], face: { happy: 0.35 } },
      { t: 0.55, head: [-0.03, 0, 0], face: { happy: 0.35 } },
      { t: 0.85, head: [0.17, 0, 0], face: { happy: 0.35 } },
      { t: 1.2, head: [0, 0, 0], face: { happy: 0.3 } },
    ],
  },
  no: {
    label: 'Shake head',
    emoji: '🙅',
    duration: 2,
    body: [
      { t: 0.25, head: [0.02, 0.26, 0] },
      { t: 0.6, head: [0.02, -0.26, 0] },
      { t: 0.95, head: [0.02, 0.2, 0] },
      { t: 1.3, head: [0.02, -0.14, 0] },
      { t: 1.6, head: [0, 0, 0] },
    ],
  },
  bow: {
    label: 'Bow',
    emoji: '🙇',
    duration: 2.8,
    body: [
      { t: 0.7, head: [0.25, 0, 0], chest: [0.3, 0, 0], hips: [0.16, 0, 0], face: { blink: 1 } },
      { t: 1.6, head: [0.25, 0, 0], chest: [0.3, 0, 0], hips: [0.16, 0, 0], face: { blink: 1 } },
      { t: 2.3, head: [0, 0, 0], chest: [0, 0, 0], hips: [0, 0, 0], face: { happy: 0.42 } },
    ],
  },
  tilt: {
    label: 'Cute tilt',
    emoji: '😊',
    duration: 2.4,
    body: [
      { t: 0.45, head: [0.02, 0.05, 0.24], chest: [0, 0, 0.05], face: { happy: 0.42 } },
      { t: 1.7, head: [0.02, 0.05, 0.24], chest: [0, 0, 0.05], face: { happy: 0.42 } },
    ],
  },
});

export type GestureName = keyof typeof GESTURES;
export const GESTURE_NAMES = Object.keys(GESTURES) as GestureName[];
/** Gestures she may play by herself while idle. */
export const IDLE_GESTURES = GESTURE_NAMES.filter((n) => (GESTURES[n] as Gesture).idle);

/** Finger curl in radians per shape: [thumb, index, middle, ring, little]. */
export const HAND_SHAPES: Record<HandShape, [number, number, number, number, number]> = {
  relaxed: [0.25, 0.18, 0.24, 0.3, 0.36],
  open: [0.05, 0.03, 0.02, 0.03, 0.06],
  fist: [0.6, 1.35, 1.4, 1.4, 1.35],
  point: [0.6, 0.02, 1.4, 1.4, 1.35],
  peace: [0.65, -0.02, 0.02, 1.4, 1.35],
  thumb: [-0.35, 1.35, 1.4, 1.4, 1.35],
};

export { UP, FWD };
