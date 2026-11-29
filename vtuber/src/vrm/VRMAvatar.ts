import * as THREE from 'three';
import { VRMUtils, type VRM, type VRMHumanBoneName } from '@pixiv/three-vrm';
import type { AvatarRig, FaceWeights, FramingAnchors } from '../character/types';
import type { BodyPose } from '../animation/IdleAnimator';
import type { GestureFrame, HandGoal } from '../animation/GestureAnimator';
import { HAND_SHAPES, type Anchor, type Vec3 } from '../animation/gestures';
import type { ModelInfo } from '../state/store';
import { VISEMES, VRM_EMOTION_PRESETS } from '../expressions/presets';

const WANTED = [...VRM_EMOTION_PRESETS, ...VISEMES, 'blink', 'blinkLeft', 'blinkRight'];
const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'] as const;
/** Arm length the gesture library's metres are authored for. */
const REF_ARM = 0.43;

type Side = 'left' | 'right';

interface Arm {
  side: Side;
  /** +1 when this hand's "outward" is character-left (+x in character space) */
  out: number;
  upper: THREE.Object3D;
  lower: THREE.Object3D;
  hand: THREE.Object3D;
  l1: number;
  l2: number;
  /** rest directions of the child bone, in the parent bone's frame */
  dir1: THREE.Vector3;
  dir2: THREE.Vector3;
  /** hand-local finger direction and palm normal in the rest pose */
  restFingers: THREE.Vector3;
  restPalm: THREE.Vector3;
  restBasisInv: THREE.Quaternion;
}

interface SpringBase {
  joint: { settings: { gravityPower: number; gravityDir: THREE.Vector3 } };
  power: number;
  dir: THREE.Vector3;
}

/** Wraps a loaded VRM in the AvatarRig interface. */
export class VRMAvatar implements AvatarRig {
  readonly kind = 'vrm' as const;
  readonly root: THREE.Object3D;
  readonly info: ModelInfo;
  readonly baseYaw: number;
  /** VRM 0.x normalized bones are mirrored about Y, so X/Z rotations flip sign. */
  private readonly flip: number;
  private available = new Set<string>();
  /** Standard name → the model's own differently-cased clip (e.g. VRoid's custom "Surprised"). */
  private alias = new Map<string, string>();
  private lastSet = new Set<string>();
  private rest = new Map<string, THREE.Quaternion>();
  private tmpEuler = new THREE.Euler();
  private tmpQuat = new THREE.Quaternion();
  private arms: Partial<Record<Side, Arm>> = {};
  private gesture: GestureFrame | null = null;
  private springs: SpringBase[] = [];
  private scale = 1;

  constructor(public readonly vrm: VRM, name: string) {
    this.root = vrm.scene;
    const isV0 = (vrm.meta as { metaVersion?: string }).metaVersion === '0';
    this.baseYaw = isV0 ? Math.PI : 0;
    this.flip = isV0 ? -1 : 1;
    const mgr = vrm.expressionManager;
    if (mgr) for (const e of mgr.expressions) this.available.add(e.expressionName);
    for (const want of WANTED) {
      if (this.available.has(want)) continue;
      const match = [...this.available].find((n) => n.toLowerCase() === want.toLowerCase());
      if (match) this.alias.set(want, match);
    }

    const meta = vrm.meta as unknown as Record<string, unknown>;
    const metaName = (meta.name ?? meta.title) as string | undefined;
    const authors = (meta.authors as string[] | undefined)?.join(', ') ?? (meta.author as string | undefined);
    const license = (meta.licenseUrl ?? meta.licenseName ?? meta.otherLicenseUrl) as string | undefined;
    const springCount = vrm.springBoneManager?.joints.size ?? 0;

    this.info = {
      kind: 'vrm',
      name: metaName || name,
      author: authors,
      version: (meta.metaVersion as string | undefined) === '1' ? 'VRM 1.0' : 'VRM 0.x',
      license,
      supported: [...this.available].sort(),
      missing: [...WANTED.filter((n) => !this.supports(n))],
      springBones: springCount,
    };

    this.setupArms();
    // Natural A-pose instead of T-pose.
    this.captureRest();
    for (const joint of vrm.springBoneManager?.joints ?? []) {
      const s = joint.settings;
      this.springs.push({ joint, power: s.gravityPower, dir: s.gravityDir.clone() });
    }
    vrm.springBoneManager?.reset();
  }

  private bone(name: VRMHumanBoneName) {
    return this.vrm.humanoid?.getNormalizedBoneNode(name) ?? null;
  }

  /** Measure the arm chains once, in the T-pose the normalized rig starts in. */
  private setupArms() {
    for (const side of ['left', 'right'] as const) {
      const upper = this.bone(`${side}UpperArm`);
      const lower = this.bone(`${side}LowerArm`);
      const hand = this.bone(`${side}Hand`);
      if (!upper || !lower || !hand) continue;
      const mid = this.bone(`${side}MiddleProximal`);
      const restFingers = (mid ? mid.position.clone() : lower.position.clone()).normalize();
      const restPalm = new THREE.Vector3(0, -1, 0); // palms face down in a T-pose
      const m = new THREE.Matrix4().makeBasis(restFingers, restPalm, new THREE.Vector3().crossVectors(restFingers, restPalm));
      this.arms[side] = {
        side,
        // Character-left is +x in a VRM 1.0 rig and -x in a VRM 0.x rig.
        out: (side === 'left' ? 1 : -1),
        upper,
        lower,
        hand,
        l1: lower.position.length(),
        l2: hand.position.length(),
        dir1: lower.position.clone().normalize(),
        dir2: hand.position.clone().normalize(),
        restFingers,
        restPalm,
        restBasisInv: new THREE.Quaternion().setFromRotationMatrix(m).invert(),
      };
    }
    const a = this.arms.right ?? this.arms.left;
    if (a) this.scale = (a.l1 + a.l2) / REF_ARM;
  }

  private captureRest() {
    const set = (name: VRMHumanBoneName, x: number, y: number, z: number) => {
      const b = this.bone(name);
      if (!b) return;
      b.rotation.set(x * this.flip, y, z * this.flip);
      this.rest.set(name, b.quaternion.clone());
    };
    set('leftUpperArm', 0.05, 0, -1.24);
    set('rightUpperArm', 0.05, 0, 1.24);
    set('leftLowerArm', 0, -0.3, -0.08);
    set('rightLowerArm', 0, 0.3, 0.08);
    set('leftHand', 0, 0, -0.08);
    set('rightHand', 0, 0, 0.08);
    for (const n of ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftShoulder', 'rightShoulder'] as VRMHumanBoneName[]) {
      const b = this.bone(n);
      if (b) this.rest.set(n, b.quaternion.clone());
    }
    this.setFingers('left', HAND_SHAPES.relaxed);
    this.setFingers('right', HAND_SHAPES.relaxed);
  }

  /** Curl the fingers of one hand: radians for thumb, index, middle, ring, little. */
  private setFingers(side: Side, curl: number[]) {
    const dir = (side === 'left' ? -1 : 1) * this.flip;
    FINGERS.forEach((finger, i) => {
      const c = curl[i];
      if (finger === 'Thumb') {
        const b = this.bone(`${side}ThumbProximal` as VRMHumanBoneName);
        b?.rotation.set(0, (side === 'left' ? -1 : 1) * c, 0);
        const d = this.bone(`${side}ThumbDistal` as VRMHumanBoneName);
        d?.rotation.set(0, (side === 'left' ? -1 : 1) * Math.max(0, c) * 0.6, 0);
        return;
      }
      this.bone(`${side}${finger}Proximal` as VRMHumanBoneName)?.rotation.set(0, 0, dir * c);
      this.bone(`${side}${finger}Intermediate` as VRMHumanBoneName)?.rotation.set(0, 0, dir * (c + (c > 0.1 ? 0.12 : 0)));
      this.bone(`${side}${finger}Distal` as VRMHumanBoneName)?.rotation.set(0, 0, dir * c * 0.7);
    });
  }

  supports(expression: string) {
    return this.available.has(expression) || this.alias.has(expression);
  }

  setFace(weights: FaceWeights) {
    const mgr = this.vrm.expressionManager;
    if (!mgr) return;
    for (const name of this.lastSet) if (!(name in weights)) mgr.setValue(name, 0);
    this.lastSet.clear();
    for (const [key, v] of Object.entries(weights)) {
      const name = this.alias.get(key) ?? key;
      if (!this.available.has(name)) continue;
      mgr.setValue(name, Math.min(1, Math.max(0, v)));
      this.lastSet.add(name);
    }
  }

  private applyRot(name: VRMHumanBoneName, e: { x: number; y: number; z: number }) {
    const b = this.bone(name);
    const rest = this.rest.get(name);
    if (!b || !rest) return;
    this.tmpEuler.set(e.x * this.flip, e.y, e.z * this.flip, 'YXZ');
    this.tmpQuat.setFromEuler(this.tmpEuler);
    b.quaternion.copy(rest).multiply(this.tmpQuat);
  }

  setGesture(frame: GestureFrame | null) {
    this.gesture = frame;
  }

  setPose(p: BodyPose) {
    // Split head motion across neck + head so it bends naturally.
    this.applyRot('neck', { x: p.head.x * 0.4 + p.neck.x, y: p.head.y * 0.4 + p.neck.y, z: p.head.z * 0.4 + p.neck.z });
    this.applyRot('head', { x: p.head.x * 0.6, y: p.head.y * 0.6, z: p.head.z * 0.6 });
    this.applyRot('hips', p.hips);
    this.applyRot('spine', p.spine);
    const hasUpper = !!this.bone('upperChest');
    this.applyRot('chest', hasUpper ? { x: p.chest.x * 0.5, y: p.chest.y, z: p.chest.z } : p.chest);
    if (hasUpper) this.applyRot('upperChest', { x: p.chest.x * 0.5, y: 0, z: 0 });
    // Breathing lifts the shoulders slightly.
    const sh = p.breath * 0.035;
    this.applyRot('leftShoulder', { x: 0, y: 0, z: sh });
    this.applyRot('rightShoulder', { x: 0, y: 0, z: -sh });
    this.applyRot('leftUpperArm', { x: p.armSway, y: 0, z: p.armSwing });
    this.applyRot('rightUpperArm', { x: -p.armSway * 0.8, y: 0, z: -p.armSwing * 0.7 });
    const hips = this.bone('hips');
    if (hips) {
      const restY = (hips.userData.restY ??= hips.position.y) as number;
      const restX = (hips.userData.restX ??= hips.position.x) as number;
      hips.position.y = restY + p.bob;
      hips.position.x = restX + p.hipShift * this.flip;
    }

    // Arms: rest pose unless a gesture drives them.
    const g = this.gesture;
    for (const side of ['left', 'right'] as const) {
      const arm = this.arms[side];
      if (!arm) continue;
      const lowerRest = this.rest.get(`${side}LowerArm`);
      const handRest = this.rest.get(`${side}Hand`);
      if (lowerRest) arm.lower.quaternion.copy(lowerRest);
      if (handRest) arm.hand.quaternion.copy(handRest);
      const goal = g?.[side] ?? null;
      const relaxed = HAND_SHAPES.relaxed;
      if (!goal) {
        this.setFingers(side, relaxed);
        continue;
      }
      this.setFingers(side, goal.curl.map((c, i) => relaxed[i] + (c - relaxed[i]) * goal.weight));
      this.solveArm(arm, goal);
    }
  }

  // --- IK ------------------------------------------------------------------
  private v1 = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private v3 = new THREE.Vector3();
  private vS = new THREE.Vector3();
  private vT = new THREE.Vector3();
  private vE = new THREE.Vector3();
  private q1 = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
  private q3 = new THREE.Quaternion();
  private qChar = new THREE.Quaternion();
  private qParent = new THREE.Quaternion();
  private m4 = new THREE.Matrix4();
  private static readonly Y_PI = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

  /** Character space (+x = this hand's outward side, +z = forward) → world direction. */
  private charDir(v: Vec3, arm: Arm, out: THREE.Vector3) {
    return out.set(v[0] * arm.out, v[1], v[2]).applyQuaternion(this.qChar);
  }

  private anchorPos(anchor: Anchor, arm: Arm, out: THREE.Vector3) {
    const name: VRMHumanBoneName = anchor === 'head' ? 'head' : anchor === 'hips' ? 'hips' : 'chest';
    const node = anchor === 'shoulder' ? arm.upper : (this.bone(name) ?? this.bone('spine') ?? arm.upper);
    return node.getWorldPosition(out);
  }

  private solveArm(arm: Arm, goal: HandGoal) {
    const rootNode = this.vrm.humanoid.normalizedHumanBonesRoot;
    rootNode.updateWorldMatrix(true, true);
    // Character frame: the scene's orientation, turned round for VRM 0.x rigs.
    this.root.getWorldQuaternion(this.qChar);
    if (this.flip < 0) this.qChar.multiply(VRMAvatar.Y_PI);
    const s = this.scale * this.root.getWorldScale(this.v1).y;
    const l1 = arm.l1 * s / this.scale;
    const l2 = arm.l2 * s / this.scale;

    const S = arm.upper.getWorldPosition(this.vS);
    // Target wrist position (blend of two anchored offsets).
    const T = this.anchorPos(goal.anchor, arm, this.vT).add(this.charDir(goal.pos, arm, this.v1).multiplyScalar(s));
    if (goal.mix > 0) {
      const T2 = this.anchorPos(goal.anchor2, arm, this.v2).add(this.charDir(goal.pos2, arm, this.v1).multiplyScalar(s));
      T.lerp(T2, goal.mix);
    }
    // Clamp to reach.
    const d = this.v2.copy(T).sub(S);
    let dist = d.length();
    const reach = (l1 + l2) * 0.995;
    if (dist > reach) {
      d.multiplyScalar(reach / dist);
      dist = reach;
      T.copy(S).add(d);
    }
    dist = Math.max(dist, Math.abs(l1 - l2) + 1e-3);
    const dn = d.normalize();
    // Elbow position from the law of cosines, pushed towards the pole hint.
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const pole = this.charDir(goal.elbow ?? [0.55, -1, -0.45], arm, this.v3);
    pole.addScaledVector(dn, -pole.dot(dn));
    if (pole.lengthSq() < 1e-6) pole.set(0, -1, 0).addScaledVector(dn, dn.y);
    pole.normalize();
    const E = this.vE.copy(S).addScaledVector(dn, a).addScaledVector(pole, h);

    // Upper arm: swing its rest direction onto shoulder→elbow.
    arm.upper.parent!.getWorldQuaternion(this.qParent);
    const cur1 = this.v1.copy(arm.dir1).applyQuaternion(this.qParent);
    const want1 = this.v2.copy(E).sub(S).normalize();
    const upperWorld = this.q1.setFromUnitVectors(cur1, want1).multiply(this.qParent);
    // Lower arm: from the upper arm's frame onto elbow→wrist.
    const cur2 = this.v1.copy(arm.dir2).applyQuaternion(upperWorld);
    const want2 = this.v2.copy(T).sub(E).normalize();
    const lowerWorld = this.q2.setFromUnitVectors(cur2, want2).multiply(upperWorld);

    const w = goal.weight;
    // local = parentWorld⁻¹ · world
    const upperLocal = this.q3.copy(this.qParent).invert().multiply(upperWorld);
    arm.upper.quaternion.slerp(upperLocal, w);
    const lowerLocal = this.q3.copy(upperWorld).invert().multiply(lowerWorld);
    arm.lower.quaternion.slerp(lowerLocal, w);

    // Hand orientation from the finger direction and palm normal.
    if (goal.fingers) {
      const F = this.charDir(goal.fingers, arm, this.v1).normalize();
      const N = goal.palm ? this.charDir(goal.palm, arm, this.v2) : this.v2.copy(arm.restPalm).applyQuaternion(lowerWorld);
      N.addScaledVector(F, -N.dot(F));
      if (N.lengthSq() < 1e-6) N.set(0, 0, 1).addScaledVector(F, -F.z);
      N.normalize();
      const side = this.v3.crossVectors(F, N);
      this.m4.makeBasis(F, N, side);
      const handWorld = this.q1.setFromRotationMatrix(this.m4).multiply(arm.restBasisInv);
      const handLocal = this.q3.copy(lowerWorld).invert().multiply(handWorld);
      arm.hand.quaternion.slerp(handLocal, w);
    }
  }

  /** World position of a hand (for effects such as hearts leaving the palm). */
  getHandPosition(side: Side, out: THREE.Vector3) {
    const node = this.vrm.humanoid.getRawBoneNode(`${side}MiddleProximal` as VRMHumanBoneName) ?? this.vrm.humanoid.getRawBoneNode(`${side}Hand`);
    return node ? node.getWorldPosition(out) : out.set(0, 1.2, 0.2);
  }

  /**
   * Push the hair and clothing spring bones with a world-space wind vector
   * (≈ m/s² scale; 0 = calm). Works by biasing each joint's gravity.
   */
  setWind(wind: THREE.Vector3) {
    for (const s of this.springs) {
      const g = s.joint.settings;
      this.v1.copy(s.dir).multiplyScalar(s.power).add(wind);
      const len = this.v1.length();
      g.gravityPower = len;
      if (len > 1e-5) g.gravityDir.copy(this.v1).multiplyScalar(1 / len);
    }
  }

  setLookTarget(target: THREE.Object3D | null) {
    if (!this.vrm.lookAt) return;
    this.vrm.lookAt.target = target ?? undefined;
    this.vrm.lookAt.autoUpdate = !!target;
  }

  update(dt: number) {
    this.vrm.update(dt);
  }

  getAnchors(): FramingAnchors {
    const pos = (n: VRMHumanBoneName, fallbackY: number) => {
      const node = this.vrm.humanoid?.getRawBoneNode(n);
      const v = new THREE.Vector3(0, fallbackY, 0);
      if (node) node.getWorldPosition(v);
      return v;
    };
    this.root.updateMatrixWorld(true);
    const head = pos('head', 1.4).add(new THREE.Vector3(0, 0.07, 0));
    const box = new THREE.Box3().setFromObject(this.root);
    const height = Math.max(box.isEmpty() ? 0 : box.max.y, head.y + 0.12);
    return { head, chest: pos('chest', 1.2), hips: pos('hips', 0.9), height };
  }

  dispose() {
    this.root.removeFromParent();
    VRMUtils.deepDispose(this.root);
  }
}
