import type { SKRSContext2D } from "@napi-rs/canvas";
import type { Scene, Timeline } from "../types";

/**
 * A "story" is a fully code-drawn, animated world for one episode: background, in-world gags
 * synced to spoken words, overlays, camera shake and sound cues. Everything is a pure function
 * of time, so any frame can be rendered independently (per-scene re-renders stay exact).
 *
 * Coordinates are the 1080x1920 reference space; callers pass `k` (output scale).
 */
export interface StageState {
  t: number;
  tl: Timeline;
  scene: Scene;
  /** seconds since the scene started */
  local: number;
  /** current speaker's voice envelope, 0..1 */
  env: number;
}

export type SfxKind =
  | "beep"
  | "tick"
  | "zap"
  | "shine"
  | "powerdown"
  | "chargeup"
  | "ding"
  | "thud"
  | "pop"
  | "whoosh"
  | "horn"
  | "screech"
  | "hiss";
export interface SfxCue {
  at: number;
  kind: SfxKind;
  gain?: number;
}

export interface Story {
  /** the story draws the whole frame itself (no stage, cards, captions, shake or transitions) */
  fullscreen?: boolean;
  /** world behind the characters (drawn inside the camera transform) */
  back(ctx: SKRSContext2D, st: StageState, k: number): void;
  /** effects in front of the characters, behind captions/cards */
  front?(ctx: SKRSContext2D, st: StageState, k: number): void;
  /** overlays above everything (popups, flashes) */
  top?(ctx: SKRSContext2D, st: StageState, k: number): void;
  /** extra camera shake in px at time t */
  shake?(st: StageState): number;
  /** hide the intro title until this absolute time */
  titleFrom?(tl: Timeline): number;
  /** when the ending twist lands: celebration + question card start here */
  revealAt?(tl: Timeline): number;
  /** y the background camera zooms about; set it to the HUD centre so the HUD stays put */
  focusY?: number;
  /** vertical centre of the ending question card */
  endingCardY?: number;
  cues?(tl: Timeline): SfxCue[];
  /** [from, to] spans where the music drops out */
  musicGaps?(tl: Timeline): [number, number][];
}

/** Start time of the first/last word in a scene matching `re` (fallback: fraction of the voice span). */
export function wordTime(sc: Scene, re: RegExp, fallback: number, which: "first" | "last" = "first"): number {
  const hits = sc.words.filter((w) => re.test(w.text));
  if (hits.length) return (which === "first" ? hits[0] : hits[hits.length - 1]).start;
  return sc.voiceStart + (sc.voiceEnd - sc.voiceStart) * fallback;
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInOut = (t: number) => {
  t = clamp01(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutBack = (t: number) => {
  const c1 = 1.70158,
    c3 = c1 + 1;
  t = clamp01(t);
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
/** 1 at t0, decaying; 0 before t0 */
export const pulse = (t: number, t0: number, rate: number) => (t >= t0 ? Math.exp(-(t - t0) * rate) : 0);

/** Piecewise-linear keyframes: [[time, value], ...]. */
export function keyframes(frames: [number, number][], t: number): number {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    if (t <= frames[i][0]) {
      const [t0, v0] = frames[i - 1];
      const [t1, v1] = frames[i];
      return t1 === t0 ? v1 : lerp(v0, v1, (t - t0) / (t1 - t0));
    }
  }
  return frames[frames.length - 1][1];
}

export function roundRectPath(ctx: SKRSContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawText(
  ctx: SKRSContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  o: { font?: string; stroke?: string; sw?: number; align?: CanvasTextAlign; weight?: string } = {},
) {
  ctx.font = `${o.weight ? `${o.weight} ` : ""}${size}px ${o.font ?? "Lilita"}`;
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  if (o.stroke) {
    ctx.strokeStyle = o.stroke;
    ctx.lineWidth = o.sw ?? 10;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}
