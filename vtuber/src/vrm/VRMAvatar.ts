import * as THREE from 'three';
import { VRMUtils, type VRM, type VRMHumanBoneName } from '@pixiv/three-vrm';
import type { AvatarRig, FaceWeights, FramingAnchors } from '../character/types';
import type { BodyPose } from '../animation/IdleAnimator';
import type { GestureFrame, HandGoal } from '../animation/GestureAnimator';
import { HAND_SHAPES, type Anchor, type Vec3 } from '../animation/gestures';
import type { ModelInfo } from '../state/store';
import { VISEMES, VRM_EMOTION_PRESETS } from '../expressions/presets';
import { ORIGINAL_HAIR, PART_PATTERNS, WARDROBE_DEFAULTS, defaultShape, recolorImage, textureFrom, type BodyShape, type Look, type LookPart } from './recolor';
import { buildBodyPaintMap, buildHoodieShell, paintBody, type BodyLandmarks, type BodyPaintMap } from './wardrobe';
import { buildBuns, buildHood, buildSkirt, buildChoker, buildHeadphones, bunMaterial, disposeGroup, metalMatcap, type HeadShape } from './accessories';

const WANTED = [...VRM_EMOTION_PRESETS, ...VISEMES, 'blink', 'blinkLeft', 'blinkRight'];
const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'] as const;
/** Arm length the gesture library's metres are authored for. */
const REF_ARM = 0.43;

type Side = 'left' | 'right';

/** What the realistic stand-ins read from a toon material. */
type PbrSource = THREE.Material & {
  isMToonMaterial?: boolean;
  isOutline?: boolean;
  map?: THREE.Texture | null;
  normalMap?: THREE.Texture | null;
  color?: THREE.Color;
  matcapTexture?: THREE.Texture | null;
};

/** The toon-shading knobs softness adjusts. */
type SoftMat = THREE.Material & { shadingToonyFactor: number; shadingShiftFactor?: number; outlineWidthFactor?: number };

/** The parts of an MToon (or standard) material the recolouring touches. */
type MToonLike = THREE.Material & {
  map?: THREE.Texture | null;
  shadeMultiplyTexture?: THREE.Texture | null;
  color: THREE.Color;
  shadeColorFactor?: THREE.Color;
  matcapTexture?: THREE.Texture | null;
  matcapFactor?: THREE.Color;
  rimMultiplyTexture?: THREE.Texture | null;
};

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

    this.measureHead();
    this.measureBody();
    this.patchFaceMaterials();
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
        // relaxed fingers drift slightly instead of staying frozen
        const t = this.time * 0.7 + (side === 'left' ? 0 : 1.7);
        this.setFingers(side, relaxed.map((c, i) => c + Math.sin(t + i * 0.9) * 0.05));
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
    const l1 = (arm.l1 * s * this.armK) / this.scale;
    const l2 = (arm.l2 * s * this.armK) / this.scale;

    const S = arm.upper.getWorldPosition(this.vS);
    // Target wrist position (blend of two anchored offsets).
    // Targets around the head move out with it when the head is enlarged (chibi form).
    const reach1 = goal.anchor === 'head' ? this.headK : 1;
    const reach2 = goal.anchor2 === 'head' ? this.headK : 1;
    const T = this.anchorPos(goal.anchor, arm, this.vT).add(this.charDir(goal.pos, arm, this.v1).multiplyScalar(s * reach1));
    if (goal.mix > 0) {
      const T2 = this.anchorPos(goal.anchor2, arm, this.v2).add(this.charDir(goal.pos2, arm, this.v1).multiplyScalar(s * reach2));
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

  // --- wardrobe ---------------------------------------------------------------
  private landmarks: BodyLandmarks | null = null;
  private paintMap: BodyPaintMap | null = null;
  private bodyTextures = new Map<string, { map: THREE.Texture; mask: THREE.Texture }>();

  /** Measure the T-pose skeleton once (call before any pose is applied). */
  private measureBody() {
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const at = (n: VRMHumanBoneName) => {
      const b = this.bone(n);
      return b ? b.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv) : null;
    };
    const neck = at('neck');
    const chest = at('upperChest') ?? at('chest') ?? at('spine');
    const hips = at('hips');
    const legTop = at('leftUpperLeg');
    const knee = at('leftLowerLeg');
    const ankle = at('leftFoot');
    const shoulder = at('leftUpperArm');
    const elbow = at('leftLowerArm');
    const wrist = at('leftHand');
    if (!neck || !chest || !hips || !legTop || !knee || !ankle || !shoulder || !elbow || !wrist) return;
    this.landmarks = {
      neckY: neck.y,
      chestY: chest.y,
      hipsY: hips.y,
      legTopY: legTop.y,
      kneeY: knee.y,
      ankleY: ankle.y,
      shoulderX: Math.abs(shoulder.x),
      elbowX: Math.abs(elbow.x),
      wristX: Math.abs(wrist.x),
      front: this.flip,
    };
  }

  /** Put pieces on or off and repaint the body texture with the chosen painted garments. */
  private applyWardrobe(look: Look) {
    if (!this.lookMats) return;
    const worn: Partial<Record<LookPart, boolean>> = { top: look.wearCardigan && !look.hoodie, bottom: look.wearShorts, shoes: look.wearShoes };
    for (const e of this.lookMats) if (e.part in worn) e.mat.visible = worn[e.part] !== false;

    const body = this.lookMats.filter((e) => e.part === 'skin' && /body/i.test(e.mat.name));
    const painting = look.paintTop !== 'original' || look.paintLegs !== 'original';
    if (!body.length || !this.landmarks) return;
    let painted: { map: THREE.Texture; mask: THREE.Texture } | undefined;
    if (painting) {
      const source = body[0].map;
      const image = source?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
      if (source && image?.width) {
        const topColor = look.paintTopColor || WARDROBE_DEFAULTS.top;
        const legColor = look.paintLegsColor || WARDROBE_DEFAULTS.legs;
        const key = `${look.paintTop}|${look.paintLegs}|${topColor}|${legColor}`;
        painted = this.bodyTextures.get(key);
        if (!painted) {
          if (!this.paintMap) {
            const geos: THREE.BufferGeometry[] = [];
            const bodyMats = new Set(body.map((e) => e.mat as THREE.Material));
            this.root.traverse((obj) => {
              const mesh = obj as THREE.Mesh;
              if (!mesh.isMesh) return;
              const mats = this.matsOf(mesh);
              if (mats.some((m) => bodyMats.has(m))) geos.push(mesh.geometry);
            });
            this.paintMap = buildBodyPaintMap(geos);
          }
          const out = paintBody(image, this.paintMap, this.landmarks, { top: look.paintTop, legs: look.paintLegs, topColor, legColor });
          const mask = new THREE.CanvasTexture(out.mask);
          mask.flipY = source.flipY;
          painted = { map: textureFrom(source, out.canvas), mask };
          for (const old of this.bodyTextures.values()) {
            old.map.dispose();
            old.mask.dispose();
          }
          this.bodyTextures.clear();
          this.bodyTextures.set(key, painted);
        }
      }
    }
    for (const e of body) {
      e.mat.map = painted?.map ?? e.map;
      if ('shadeMultiplyTexture' in e.mat) e.mat.shadeMultiplyTexture = painted?.map ?? e.shadeMap;
      // Metallic sheen on the painted cloth only: the mask keeps it off her skin.
      const shiny = !!painted && look.metallic;
      if (e.matcapFactor) {
        e.mat.matcapTexture = shiny ? metalMatcap() : e.matcap;
        if (shiny) e.mat.matcapFactor!.setScalar(0.42);
        else e.mat.matcapFactor!.copy(e.matcapFactor);
        e.mat.rimMultiplyTexture = shiny ? painted!.mask : e.rimMask;
      }
      e.mat.needsUpdate = true;
    }
  }

  // --- chibi form -----------------------------------------------------------
  /** Shared by every face material: drives the vertex-shader face reshaping. */
  private faceUniforms = {
    /** eye growth, eye shift outward, eye shift up, cheek puff */
    uFaceA: { value: new THREE.Vector4() },
    /** chin shortening, face width */
    uFaceB: { value: new THREE.Vector4() },
    /** eye centre in model space: |x|, y, and the z of the face front */
    uEye: { value: new THREE.Vector3(0.031, 1.41, -0.1) },
  };

  /**
   * Reshape the face in the vertex shader (after blend shapes, before
   * skinning) so blinks and mouth shapes scale with it: larger eyes set a
   * little lower, puffier cheeks and a shorter chin.
   */
  private patchFaceMaterials() {
    const eye = this.vrm.humanoid.getRawBoneNode('leftEye');
    const head = this.vrm.humanoid.getRawBoneNode('head');
    if (!head) return;
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const c = (eye ?? head).getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const face = new THREE.Box3();
    const seen = new Set<THREE.Material>();
    this.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !/face/i.test(mesh.name)) return;
      mesh.geometry.computeBoundingBox();
      face.union(mesh.geometry.boundingBox!);
      for (const m of this.matsOf(mesh)) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        this.faceMats.add(m);
        this.injectFaceShape(m);
      }
    });
    // Eyes sit a little outside the eyeball pivots; the face front is the box side the model faces.
    const frontZ = this.flip < 0 ? face.min.z : face.max.z;
    this.faceUniforms.uEye.value.set(Math.max(0.026, Math.abs(c.x) * 1.7), c.y, frontZ * 0.85);
  }

  private faceMats = new Set<THREE.Material>();

  /** Add the face-reshaping code to a material's vertex shader (toon or realistic). */
  private injectFaceShape(m: THREE.Material) {
    {
      {
        const prevKey = m.customProgramCacheKey.bind(m);
        m.customProgramCacheKey = () => prevKey() + '|chibi-face';
        const prevCompile = m.onBeforeCompile.bind(m);
        m.onBeforeCompile = (shader, renderer) => {
          prevCompile(shader, renderer);
          shader.uniforms.uFaceA = this.faceUniforms.uFaceA;
          shader.uniforms.uFaceB = this.faceUniforms.uFaceB;
          shader.uniforms.uEye = this.faceUniforms.uEye;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nuniform vec4 uFaceA;\nuniform vec4 uFaceB;\nuniform vec3 uEye;')
            .replace(
              '#include <morphtarget_vertex>',
              `#include <morphtarget_vertex>
              {
                float fz = sign( uEye.z );
                // only the front of the head
                float front = smoothstep( 0.25, 0.7, transformed.z / uEye.z );
                for ( int i = 0; i < 2; i ++ ) {
                  float s = i == 0 ? 1.0 : -1.0;
                  vec2 c = vec2( s * uEye.x, uEye.y );
                  vec2 d = transformed.xy - c;
                  float w = ( 1.0 - smoothstep( 0.016, 0.04, length( d * vec2( 1.0, 0.9 ) ) ) ) * front;
                  transformed.xy = c + d * ( 1.0 + uFaceA.x * w ) + vec2( s * uFaceA.y, uFaceA.z ) * w;
                  // cheek
                  vec2 dc = transformed.xy - vec2( s * 0.047, uEye.y - 0.05 );
                  float wc = ( 1.0 - smoothstep( 0.0, 0.05, length( dc ) ) ) * front;
                  transformed.x += s * 0.007 * uFaceA.w * wc;
                  transformed.z += fz * 0.004 * uFaceA.w * wc;
                }
                // chin length
                float mouthY = uEye.y - 0.058;
                transformed.y += max( 0.0, mouthY - transformed.y ) * uFaceB.x * front;
                // face width
                transformed.x *= 1.0 + uFaceB.y * front;
              }`,
            );
        };
        m.needsUpdate = true;
      }
    }
  }

  private chibi = 0;
  /** how much bigger the head is than normal (IK scales head-relative targets by this) */
  private headK = 1;
  private legLength = 0;

  /**
   * Morph between her normal proportions (0) and a chibi body (1): the whole
   * figure shrinks, the head grows, legs shorten and thicken and the hands get
   * bigger. Done by scaling bones, so it works on any humanoid VRM and all
   * gestures keep working.
   */
  setChibi(amount: number) {
    const k = Math.min(1.2, Math.max(0, amount));
    if (Math.abs(k - this.chibi) < 1e-4) return;
    this.chibi = k;
    this.applyShape();
  }

  private shape: BodyShape = { ...defaultShape };
  /** arm length relative to normal (shorter in chibi form) */
  private armK = 1;
  private bustDetached = false;
  private bustSwayAmount = 0.55;
  private bustSway = 0;
  private bustSwayVel = 0;
  private chestPrev: THREE.Vector3 | null = null;
  private chestVel = 0;
  private lateralWind = 0;
  private time = 0;
  private bustNodes: THREE.Object3D[] | null = null;

  /**
   * Set every bone scale and face control from the chibi amount and the
   * shape sliders together, so the two combine instead of fighting.
   */
  private applyShape() {
    const k = this.chibi;
    const sh = this.shape;
    const mix = (to: number) => 1 + (to - 1) * k;
    /** slider (-1..1) → multiplier between lo and hi, 1 at the centre */
    const h = (v: number, lo: number, hi: number) => 1 + (v > 0 ? v * (hi - 1) : v * (1 - lo));
    const raw = (n: VRMHumanBoneName) => this.vrm.humanoid.getRawBoneNode(n);
    if (!this.legLength) {
      const lower = this.bone('leftLowerLeg');
      const foot = this.bone('leftFoot');
      this.legLength = (lower?.position.length() ?? 0.4) + (foot?.position.length() ?? 0.4);
    }
    const kc = Math.min(1, k);
    this.faceUniforms.uFaceA.value.set(0.4 * kc + 0.35 * sh.eyes, 0.002 * kc + 0.006 * sh.eyeGap, -0.007 * kc, kc + sh.cheeks * 1.2);
    this.faceUniforms.uFaceB.value.set(0.32 * kc - 0.3 * sh.chin, 0.07 * sh.faceWidth, 0, 0);

    const body = mix(0.56) * h(sh.height, 0.82, 1.15);
    // Chibi legs are short but keep their shape (not squashed flat).
    const legY = mix(0.5) * h(sh.legs, 0.85, 1.18);
    const limb = h(sh.limbs, 0.82, 1.28);
    const legXZ = mix(0.82) * limb;
    this.headK = mix(2.3) * h(sh.head, 0.85, 1.3);
    // Chibi arms are short and a little chubby; IK uses the same factor so hands still land.
    this.armK = mix(0.66);
    const armThick = mix(1.12) * limb;
    const handSize = mix(1.08);
    this.root.scale.setScalar(body);
    // a touch wider than tall for a rounder chibi head
    raw('head')?.scale.set(this.headK * mix(1.05), this.headK * mix(0.98), this.headK);

    // Shoulder width: widen the chest sideways, and undo it on what hangs off it.
    const shoulders = h(sh.shoulders, 0.86, 1.16);
    const chest = raw('upperChest') ?? raw('chest');
    chest?.scale.set(shoulders, 1, 1);
    raw('neck')?.scale.set(1 / shoulders, 1, 1);
    // Hip width, undone above the waist.
    const hips = h(sh.hips, 0.9, 1.2);
    raw('hips')?.scale.set(hips, 1, 1);
    raw('spine')?.scale.set(1 / hips, 1, 1);

    this.bustNodes ??= (() => {
      const found: THREE.Object3D[] = [];
      this.root.traverse((o) => {
        if (/bust/i.test(o.name) && !/bust/i.test(o.parent?.name ?? '')) found.push(o);
      });
      return found;
    })();
    const bust = h(sh.chest, 0.8, 1.7);
    for (const n of this.bustNodes) n.scale.setScalar(bust);
    // Chest physics: the model's own spring bones, loosened as the chest gets larger so it moves naturally.
    // The model's own spring bones let the chest fold into the body when loosened. Take them out
    // of that simulation once; update() sways them side to side instead.
    if (!this.bustDetached) {
      this.bustDetached = true;
      const mgr = this.vrm.springBoneManager;
      for (const j of [...(mgr?.joints ?? [])]) {
        if (!/bust/i.test(j.bone.name)) continue;
        mgr!.deleteJoint(j);
      }
      for (const n of this.bustNodes) {
        n.userData.restQuat = n.quaternion.clone();
        // The spring system switches off automatic matrix updates on its bones; turn them back on
        // or our scale and sway would never reach the mesh.
        n.traverse((o) => (o.matrixAutoUpdate = true));
      }
    }
    this.bustSwayAmount = 0.55 + Math.max(0, sh.chest) * 0.9;

    for (const side of ['left', 'right'] as const) {
      raw(`${side}Shoulder`)?.scale.set(1 / shoulders, 1, 1);
      raw(`${side}UpperLeg`)?.scale.set(legXZ, legY, legXZ);
      // undo most of the squash on the feet so they stay shoe-shaped
      raw(`${side}Foot`)?.scale.set(mix(1.12) / legXZ, mix(0.9) / legY, mix(1.12) / legXZ);
      // Arms: scale along the bone for length and across it for thickness; the hand undoes both.
      const upper = raw(`${side}UpperArm`);
      const lower = raw(`${side}LowerArm`);
      if (upper && lower) {
        const p = lower.position;
        const axis = Math.abs(p.x) >= Math.abs(p.y) && Math.abs(p.x) >= Math.abs(p.z) ? 'x' : Math.abs(p.y) >= Math.abs(p.z) ? 'y' : 'z';
        upper.scale.set(armThick, armThick, armThick);
        upper.scale[axis] = this.armK;
        const hand = raw(`${side}Hand`);
        if (hand) {
          hand.scale.setScalar(handSize / armThick);
          hand.scale[axis] = handSize / this.armK;
        }
      }
    }
    // Leg length changes where her feet are: move the figure so they stay on the floor.
    this.root.position.y = -this.legLength * (1 - legY) * body;
  }

  // --- realistic rendering ----------------------------------------------------
  /** The toon materials a mesh was loaded with (even while realistic materials are swapped in). */
  private matsOf(mesh: THREE.Mesh): THREE.Material[] {
    const kept = mesh.userData.toonMaterials as THREE.Material[] | undefined;
    return kept ?? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]);
  }

  private realistic = false;
  private pbrOf = new Map<THREE.Material, THREE.Material>();
  private static readonly HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
  private static readonly SKIN_TINT = new THREE.Color('#fbe3d6');

  /** A physically-based stand-in for one toon material, tuned by what the material is. */
  private pbrFor(src: THREE.Material): THREE.Material {
    let out = this.pbrOf.get(src);
    if (out) return out;
    const t = src as PbrSource;
    if (t.isOutline) {
      out = VRMAvatar.HIDDEN; // realistic rendering has no ink outlines
    } else {
      const name = src.name.toLowerCase();
      const p = new THREE.MeshPhysicalMaterial({ name: src.name, roughness: 0.75, metalness: 0 });
      if (/skin|face_00/.test(name)) {
        p.roughness = 0.52;
        p.sheen = 0.35;
        p.sheenRoughness = 0.5;
        p.sheenColor = new THREE.Color('#ff9c8a');
        p.emissive = new THREE.Color('#6b2a22');
        p.emissiveIntensity = 0.05; // a hint of warmth under the skin
        p.userData.skin = true;
      } else if (/hair/.test(name)) {
        p.roughness = 0.38;
        p.sheen = 0.5;
        p.sheenRoughness = 0.3;
        p.clearcoat = 0.25;
        p.clearcoatRoughness = 0.4;
      } else if (/eyeiris|eyehighlight|eyewhite|eyeextra/.test(name)) {
        p.roughness = 0.12;
        p.clearcoat = 1;
        p.clearcoatRoughness = 0.05;
      } else if (/cloth/.test(name)) {
        p.roughness = 0.82;
        p.sheen = 0.25;
      }
      out = p;
      if (this.faceMats.has(src)) this.injectFaceShape(p);
    }
    this.pbrOf.set(src, out);
    return out;
  }

  /** Copy whatever the wardrobe and recolouring set on the toon materials onto their realistic stand-ins. */
  private syncRealistic() {
    for (const [src, dst] of this.pbrOf) {
      if (dst === VRMAvatar.HIDDEN) continue;
      const t = src as PbrSource;
      const p = dst as THREE.MeshPhysicalMaterial;
      p.map = t.map ?? null;
      p.color.copy(t.color ?? p.color);
      // Toon skin gets its warmth from the shade colour; under real lighting, tint the skin itself.
      if (p.userData.skin) p.color.multiply(VRMAvatar.SKIN_TINT);
      p.normalMap = t.normalMap ?? null;
      p.transparent = src.transparent;
      p.alphaTest = src.alphaTest;
      p.side = src.side;
      p.depthWrite = src.depthWrite;
      p.vertexColors = src.vertexColors;
      p.visible = src.visible;
      // metallic outfits: real metal on the clothes
      const shiny = !!t.matcapTexture && /cloth/i.test(src.name);
      if (/cloth/i.test(src.name)) {
        p.metalness = shiny ? 0.85 : 0;
        p.roughness = shiny ? 0.28 : 0.82;
      }
      p.needsUpdate = true;
    }
  }

  /**
   * Swap between the model's toon shading and physically-based materials
   * (real light response, soft shadows, reflections, no outlines). It uses
   * the same textures, so she becomes a smooth figure rather than a photo.
   */
  setRealistic(on: boolean) {
    this.realistic = on;
    this.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const current = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const toon = (mesh.userData.toonMaterials as THREE.Material[] | undefined) ?? current;
      if (!toon.some((m) => (m as PbrSource).isMToonMaterial)) return;
      if (on) {
        mesh.userData.toonMaterials = toon;
        const swapped = toon.map((m) => ((m as PbrSource).isMToonMaterial ? this.pbrFor(m) : m));
        mesh.material = Array.isArray(mesh.material) ? swapped : swapped[0];
      } else if (mesh.userData.toonMaterials) {
        mesh.material = Array.isArray(mesh.material) ? toon : toon[0];
        delete mesh.userData.toonMaterials;
      }
    });
    if (on) this.syncRealistic();
  }

  // --- shading softness -------------------------------------------------------
  private toonMats: { mat: SoftMat; toony: number; shift: number; outline: number }[] | null = null;

  /** 0 = the model's own crisp toon shading and outlines; 1 = smooth gradients, no outlines. */
  private applySoftness(soft: number) {
    this.toonMats ??= (() => {
      const out: NonNullable<VRMAvatar['toonMats']> = [];
      const seen = new Set<THREE.Material>();
      this.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        for (const m of this.matsOf(mesh)) {
          const mat = m as SoftMat;
          if (!m || seen.has(m) || typeof mat.shadingToonyFactor !== 'number') continue;
          seen.add(m);
          out.push({ mat, toony: mat.shadingToonyFactor, shift: mat.shadingShiftFactor ?? 0, outline: mat.outlineWidthFactor ?? 0 });
        }
      });
      return out;
    })();
    for (const e of this.toonMats) {
      e.mat.shadingToonyFactor = e.toony + (0.12 - e.toony) * soft;
      e.mat.shadingShiftFactor = e.shift + (0.12 - e.shift) * soft;
      if (typeof e.mat.outlineWidthFactor === 'number') e.mat.outlineWidthFactor = e.outline * (1 - soft);
    }
  }

  // --- hoodie -----------------------------------------------------------------
  private hoodie: THREE.Object3D[] = [];
  private hoodieKey = '';

  /** Her girth at the waist and at the widest point of the hips, from the body mesh (model space). */
  private measureGirth() {
    const L = this.landmarks;
    if (!L) return null;
    const waistY = L.hipsY + 0.075;
    let rx = 0;
    let zMin = Infinity;
    let zMax = -Infinity;
    let hipRx = 0;
    let hipZMin = Infinity;
    let hipZMax = -Infinity;
    for (const e of this.lookMats ?? []) {
      if (e.part !== 'skin' || !/body/i.test(e.mat.name)) continue;
      this.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = this.matsOf(mesh);
        if (!mats.includes(e.mat)) return;
        const P = mesh.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < P.count; i++) {
          const y = P.getY(i);
          const x = Math.abs(P.getX(i));
          if (x > L.shoulderX + 0.08) continue;
          if (y < waistY && y > L.legTopY - 0.02) {
            hipRx = Math.max(hipRx, x);
            hipZMin = Math.min(hipZMin, P.getZ(i));
            hipZMax = Math.max(hipZMax, P.getZ(i));
          }
          if (Math.abs(y - waistY) > 0.02) continue;
          rx = Math.max(rx, x);
          zMin = Math.min(zMin, P.getZ(i));
          zMax = Math.max(zMax, P.getZ(i));
        }
      });
    }
    if (!rx || !isFinite(zMin)) return null;
    return {
      waistY,
      rx,
      rz: (zMax - zMin) / 2,
      cz: (zMax + zMin) / 2,
      hipRx: Math.max(hipRx, rx),
      hipRz: Math.max((hipZMax - hipZMin) / 2, (zMax - zMin) / 2),
    };
  }

  private applyHoodie(look: Look) {
    const color = look.hoodieColor || WARDROBE_DEFAULTS.hoodie;
    const key = look.hoodie ? color : '';
    if (key === this.hoodieKey) return;
    this.hoodieKey = key;
    for (const o of this.hoodie) disposeGroup(o);
    this.hoodie = [];
    const L = this.landmarks;
    const chest = this.vrm.humanoid.getRawBoneNode('upperChest') ?? this.vrm.humanoid.getRawBoneNode('chest');
    if (!key || !L || !chest) return;
    // The body's skin meshes are what the garment is grown from.
    const bodyMats = new Set((this.lookMats ?? []).filter((e) => e.part === 'skin' && /body/i.test(e.mat.name)).map((e) => e.mat as THREE.Material));
    const sources: THREE.SkinnedMesh[] = [];
    this.root.traverse((obj) => {
      const mesh = obj as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh) return;
      const mats = this.matsOf(mesh);
      if (mats.some((m) => bodyMats.has(m))) sources.push(mesh);
    });
    const shell = buildHoodieShell(sources, L, color);
    if (!shell) return;
    (sources[0].parent ?? this.root).add(shell);
    this.hoodie.push(shell);
    // A hood resting behind her neck, on the chest bone.
    const neckBone = this.vrm.humanoid.getRawBoneNode('neck');
    const neck = neckBone && neckBone.parent === chest ? neckBone.position.clone() : new THREE.Vector3(0, 0.1, 0);
    const hood = buildHood(neck, this.flip, color);
    chest.add(hood);
    this.hoodie.push(hood);
  }

  // --- skirt ------------------------------------------------------------------
  private skirt: THREE.Mesh | null = null;
  private skirtKey = '';

  private applySkirt(look: Look) {
    const skirtColor = look.skirtColor || WARDROBE_DEFAULTS.skirt;
    const key = look.skirt === 'none' ? '' : `${look.skirt}|${skirtColor}`;
    if (key === this.skirtKey) return;
    this.skirtKey = key;
    if (this.skirt) {
      disposeGroup(this.skirt);
      this.skirt = null;
    }
    const L = this.landmarks;
    const hips = this.vrm.humanoid.getRawBoneNode('hips');
    if (!key || !L || !hips || look.skirt === 'none') return;
    const girth = this.measureGirth();
    if (!girth) return;
    const skirt = buildSkirt(
      look.skirt,
      { y: girth.waistY, rx: girth.rx, rz: girth.rz, cz: girth.cz, hipRx: girth.hipRx, hipRz: girth.hipRz, legTopY: L.legTopY, kneeY: L.kneeY },
      skirtColor,
    );
    this.root.add(skirt);
    this.root.updateMatrixWorld(true);
    hips.attach(skirt);
    this.skirt = skirt;
  }

  /** Call once a chibi transition has finished so hair physics settles from the new shape. */
  settlePhysics() {
    this.vrm.springBoneManager?.reset();
  }

  // --- appearance -----------------------------------------------------------
  private lookMats: { part: LookPart; mat: MToonLike; map: THREE.Texture | null; shadeMap: THREE.Texture | null; color: THREE.Color; shade: THREE.Color | null; matcap: THREE.Texture | null; matcapFactor: THREE.Color | null; rimMask: THREE.Texture | null }[] | null = null;
  private lookTextures = new Map<string, THREE.Texture>();
  private appliedLook = '';
  private headphones: THREE.Group | null = null;
  private buns: THREE.Group | null = null;
  private bunMat: ReturnType<typeof bunMaterial> | null = null;
  private headShape: HeadShape | null = null;
  private headMount: THREE.Group | null = null;

  /** Measure the head from the face and hair meshes (rest pose) and make a mount that follows the head bone. */
  private measureHead() {
    const face = new THREE.Box3();
    const hair = new THREE.Box3();
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    this.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const isHair = /hair/i.test(mesh.name);
      const isFace = /face/i.test(mesh.name);
      if (!isHair && !isFace) return;
      mesh.geometry.computeBoundingBox();
      const b = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
      (isHair ? hair : face).union(b);
    });
    const head = this.vrm.humanoid.getRawBoneNode('head');
    if (!head || (face.isEmpty() && hair.isEmpty())) return;
    const box = hair.isEmpty() ? face : hair;
    const f = face.isEmpty() ? box : face;
    // Model space → character space (+z forward): VRM 0.x models face -z.
    const zc = ((box.min.z + box.max.z) / 2) * this.flip;
    this.headShape = { halfWidth: (box.max.x - box.min.x) / 2, top: box.max.y, earY: f.min.y + (f.max.y - f.min.y) * 0.5, centerZ: zc };
    const mount = new THREE.Group();
    mount.name = 'HeadMount';
    if (this.flip < 0) mount.rotation.y = Math.PI;
    this.root.add(mount);
    mount.updateMatrixWorld(true);
    head.attach(mount); // keep its world transform, follow the head from now on
    this.headMount = mount;
  }

  private choker: THREE.Group | null = null;

  /** The choker sits on the neck bone, sized from the gap between neck and head. */
  private setChoker(on: boolean) {
    if (on === !!this.choker) return;
    if (!on) {
      disposeGroup(this.choker!);
      this.choker = null;
      return;
    }
    const neck = this.vrm.humanoid.getRawBoneNode('neck');
    const head = this.vrm.humanoid.getRawBoneNode('head');
    if (!neck || !head) return;
    const len = head.position.length() || 0.07;
    this.choker = buildChoker(len * 0.52);
    this.choker.position.copy(head.position).multiplyScalar(0.42);
    // VRM 0.x rigs face -z: turn the ring to the front.
    if (this.flip < 0) this.choker.rotation.y = Math.PI;
    neck.add(this.choker);
  }

  private setAccessories(look: Look) {
    this.setChoker(look.choker);
    if (!this.headShape || !this.headMount) return;
    if (look.headphones && !this.headphones) {
      this.headphones = buildHeadphones(this.headShape);
      this.headMount.add(this.headphones);
    } else if (!look.headphones && this.headphones) {
      disposeGroup(this.headphones);
      this.headphones = null;
    }
    if (look.buns) {
      const color = look.hair || ORIGINAL_HAIR;
      if (!this.buns) {
        this.bunMat = bunMaterial(color);
        this.buns = buildBuns(this.headShape, this.bunMat);
        this.headMount.add(this.buns);
      } else if (this.bunMat) {
        const fresh = bunMaterial(color);
        this.bunMat.color.copy(fresh.color);
        this.bunMat.shadeColorFactor.copy(fresh.shadeColorFactor);
        this.bunMat.parametricRimColorFactor.copy(fresh.parametricRimColorFactor);
        fresh.dispose();
      }
    } else if (this.buns) {
      disposeGroup(this.buns);
      this.buns = null;
      this.bunMat = null;
    }
  }

  private collectLookMaterials() {
    const seen = new Set<THREE.Material>();
    const out: NonNullable<VRMAvatar['lookMats']> = [];
    this.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of this.matsOf(mesh)) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        const part = (Object.keys(PART_PATTERNS) as LookPart[]).find((p) => PART_PATTERNS[p].test(m.name));
        if (!part) continue;
        const mat = m as MToonLike;
        out.push({
          part,
          mat,
          map: mat.map ?? null,
          shadeMap: mat.shadeMultiplyTexture ?? null,
          color: mat.color.clone(),
          shade: mat.shadeColorFactor?.clone() ?? null,
          matcap: mat.matcapTexture ?? null,
          matcapFactor: mat.matcapFactor?.clone() ?? null,
          rimMask: mat.rimMultiplyTexture ?? null,
        });
      }
    });
    return out;
  }

  /** Recolour parts of the avatar. Shading and texture detail are preserved; '' restores a part. */
  setLook(look: Look) {
    const key = JSON.stringify(look);
    if (key === this.appliedLook) return;
    this.appliedLook = key;
    this.lookMats ??= this.collectLookMaterials();
    this.setAccessories(look);
    const tinted = (source: THREE.Texture | null, color: string) => {
      const image = source?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
      if (!source || !image?.width) return source;
      const id = `${source.uuid}|${color}`;
      let tex = this.lookTextures.get(id);
      if (!tex) {
        tex = textureFrom(source, recolorImage(image, color));
        this.lookTextures.set(id, tex);
      }
      return tex;
    };
    for (const e of this.lookMats) {
      const color = look[e.part];
      if (e.part === 'skin') {
        // Skin is tinted rather than repainted so blush and shading stay natural.
        e.mat.color.copy(e.color);
        if (e.shade) e.mat.shadeColorFactor!.copy(e.shade);
        if (color) {
          const tint = new THREE.Color(color);
          e.mat.color.multiply(tint);
          e.mat.shadeColorFactor?.multiply(tint);
        }
        continue;
      }
      // Repainted parts get a neutral shadow so the original (brownish) shade tint doesn't muddy them.
      if (e.shade) {
        if (color) e.mat.shadeColorFactor!.set(new THREE.Color('#ffffff').lerp(new THREE.Color('#8a8fb0'), 0.45));
        else e.mat.shadeColorFactor!.copy(e.shade);
      }
      // Metallic clothes: add a chrome-like reflection on top of the fabric.
      if (e.matcapFactor && (e.part === 'top' || e.part === 'bottom' || e.part === 'shoes')) {
        if (look.metallic) {
          e.mat.matcapTexture = metalMatcap();
          e.mat.matcapFactor!.setScalar(0.55);
        } else {
          e.mat.matcapTexture = e.matcap;
          e.mat.matcapFactor!.copy(e.matcapFactor);
        }
      }
      e.mat.map = color ? tinted(e.map, color) : e.map;
      if ('shadeMultiplyTexture' in e.mat) e.mat.shadeMultiplyTexture = color ? tinted(e.shadeMap, color) : e.shadeMap;
      e.mat.needsUpdate = true;
    }
    this.applyWardrobe(look);
    this.applySkirt(look);
    this.applyHoodie(look);
    this.shape = { ...defaultShape, ...look.shape };
    this.applyShape();
    this.applySoftness(Math.min(1, Math.max(0, this.shape.soft)));
    if (look.realistic || this.realistic) this.setRealistic(look.realistic);
    // Drop repainted textures that are no longer in use.
    const live = new Set<THREE.Texture>();
    for (const e of this.lookMats) {
      if (e.mat.map) live.add(e.mat.map);
      if (e.mat.shadeMultiplyTexture) live.add(e.mat.shadeMultiplyTexture);
    }
    for (const [id, tex] of this.lookTextures) {
      if (!live.has(tex)) {
        tex.dispose();
        this.lookTextures.delete(id);
      }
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
    this.root.getWorldQuaternion(this.q3);
    this.lateralWind = this.v2.set(1, 0, 0).applyQuaternion(this.q3).dot(wind);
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
    this.time += dt;
    this.swayChest(dt);
    this.vrm.update(dt);
  }

  /**
   * Chest secondary motion, side to side only: a damped spring driven by how
   * sharply her torso moves sideways (and by the wind when the view swings
   * round her). It turns each side about its vertical axis, so it can never
   * sink into the body.
   */
  private swayChest(dt: number) {
    const nodes = this.bustNodes;
    const chest = this.vrm.humanoid.getRawBoneNode('upperChest') ?? this.vrm.humanoid.getRawBoneNode('chest');
    if (!nodes?.length || !chest || dt <= 0) return;
    const pos = chest.getWorldPosition(this.v1);
    // character-right axis in world space
    this.root.getWorldQuaternion(this.q3);
    const right = this.v2.set(1, 0, 0).applyQuaternion(this.q3);
    let accel = 0;
    if (this.chestPrev) {
      const vel = (pos.dot(right) - this.chestPrev.dot(right)) / dt;
      accel = (vel - this.chestVel) / dt;
      this.chestVel = vel;
    } else {
      this.chestPrev = new THREE.Vector3();
    }
    this.chestPrev.copy(pos);
    const drive = Math.max(-40, Math.min(40, accel)) * 0.02 + this.lateralWind * 1.4;
    const h = Math.min(dt, 1 / 30);
    this.bustSwayVel += (-this.bustSway * 140 - this.bustSwayVel * 9 - drive * 60) * h;
    this.bustSway += this.bustSwayVel * h;
    const angle = Math.max(-0.2, Math.min(0.2, this.bustSway)) * this.bustSwayAmount;
    for (const n of nodes) {
      const rest = n.userData.restQuat as THREE.Quaternion | undefined;
      if (!rest) continue;
      n.quaternion.copy(rest).multiply(this.q1.setFromAxisAngle(VRMAvatar.UP, angle));
    }
  }
  private static readonly UP = new THREE.Vector3(0, 1, 0);

  getAnchors(): FramingAnchors {
    const pos = (n: VRMHumanBoneName, fallbackY: number) => {
      const node = this.vrm.humanoid?.getRawBoneNode(n);
      const v = new THREE.Vector3(0, fallbackY, 0);
      if (node) node.getWorldPosition(v);
      return v;
    };
    this.root.updateMatrixWorld(true);
    const headSize = this.headK * this.root.scale.y;
    const head = pos('head', 1.4).add(new THREE.Vector3(0, 0.07 * headSize, 0));
    const box = new THREE.Box3().setFromObject(this.root);
    const height = Math.max(box.isEmpty() ? 0 : box.max.y, head.y + 0.12);
    return { head, chest: pos('chest', 1.2), hips: pos('hips', 0.9), height, headSize };
  }

  dispose() {
    for (const tex of this.lookTextures.values()) tex.dispose();
    for (const t of this.bodyTextures.values()) {
      t.map.dispose();
      t.mask.dispose();
    }
    if (this.headphones) disposeGroup(this.headphones);
    if (this.buns) disposeGroup(this.buns);
    for (const o of this.hoodie) disposeGroup(o);
    if (this.choker) disposeGroup(this.choker);
    this.root.removeFromParent();
    VRMUtils.deepDispose(this.root);
  }
}
