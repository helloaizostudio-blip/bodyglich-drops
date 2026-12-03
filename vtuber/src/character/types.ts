import type * as THREE from 'three';
import type { BodyPose } from '../animation/IdleAnimator';
import type { ModelInfo } from '../state/store';
import type { GestureFrame } from '../animation/GestureAnimator';
import type { Look } from '../vrm/recolor';

/** Weights over VRM expression names (presets + custom). */
export type FaceWeights = Record<string, number>;

export interface FramingAnchors {
  head: THREE.Vector3;
  chest: THREE.Vector3;
  hips: THREE.Vector3;
  height: number;
  /** head size relative to a normal build (chibi form > 1); portrait framings scale with it */
  headSize?: number;
}

/**
 * Common interface implemented by both real VRM avatars and the procedural
 * placeholder, so the animation pipeline is identical for both.
 */
export interface AvatarRig {
  readonly kind: 'vrm' | 'placeholder';
  readonly root: THREE.Object3D;
  readonly info: ModelInfo;
  /** Yaw the model needs to face the camera (VRM 0.x is authored facing -Z). */
  readonly baseYaw?: number;
  supports(expression: string): boolean;
  setFace(weights: FaceWeights): void;
  setPose(pose: BodyPose): void;
  /** World-space point the eyes should look at (null = straight ahead). */
  setLookTarget(target: THREE.Object3D | null): void;
  update(dt: number): void;
  getAnchors(): FramingAnchors;
  /** Hand targets and body offsets from the gesture layer (rigs with arms only). */
  setGesture?(frame: GestureFrame | null): void;
  /** World-space wind pushing hair and clothing physics. */
  setWind?(wind: THREE.Vector3): void;
  /** Recolour hair, eyes, skin and clothes (VRM avatars). */
  setLook?(look: Look): void;
  /** Blend between the normal body (0) and the chibi body (1). */
  setChibi?(amount: number): void;
  settlePhysics?(): void;
  getHandPosition?(side: 'left' | 'right', out: THREE.Vector3): THREE.Vector3;
  dispose(): void;
}
