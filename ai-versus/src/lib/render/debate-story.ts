import type { SKRSContext2D } from "@napi-rs/canvas";
import { rng } from "../audio/synth";
import type { Scene, Timeline } from "../types";
import {
  clamp01,
  drawText as txt,
  easeInOut,
  easeOutBack,
  pulse,
  roundRectPath as rr,
  wordTime,
  type SfxCue,
  type StageState,
  type Story,
} from "./story";

/**
 * Debate stage for split-opinion topics: "GENIUS or DISASTER?". A TV debate set with spotlights,
 * an original masked-villain hologram (no studio character art) and a live vote bar in the HUD
 * that swings with each AI's verdict and ends at 50/50: "YOU DECIDE" so the comments settle it.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const P = { x: 70, y: 400, w: 940, h: 156 };
const FLOOR = 720;
export interface DebateCfg {
  A: { label: string; col: string };
  B: { label: string; col: string };
  /** each AI's verdict: +1 = A, -1 = B, 0 = undecided; swing size */
  votes: [number, number][];
  /** word regex per AI answer (gpt, claude, gemini, grok, meta) where the verdict lands */
  marks: RegExp[];
  /** stamp per AI answer */
  stamps: [string, string][];
  /** centerpiece drawn on the LED wall and in the cold open */
  icon: (ctx: Ctx, x: number, y: number, s: number, t: number) => void;
}
let CFG: DebateCfg;
let A: DebateCfg["A"];
let B: DebateCfg["B"];
let VOTES: [number, number][];

interface Times {
  s: Scene[];
  popEnd: number;
  marks: number[];
  reveal: number;
}
let memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  T = {
    s,
    popEnd: Math.min(1.8, intro.end - 1.0),
    marks: [gpt, cla, gem, grok, meta].map((sc, i) => wordTime(sc, CFG.marks[i], 0.6)),
    reveal: wordTime(end, /decide/i, 0.6),
  };
  memo.set(tl, T);
  return T;
}

function share(T: Times, t: number) {
  if (t >= T.reveal) return 0.5 + 0.5 * (1 - easeInOut((t - T.reveal) / 0.8)) * (shareRaw(T, T.reveal) - 0.5) * 2 * 0.5;
  return shareRaw(T, t);
}
function shareRaw(T: Times, t: number) {
  let v = 0.5;
  T.marks.forEach((m, i) => {
    const [dir, amt] = VOTES[i];
    v += dir * amt * easeOutBack(clamp01((t - m) / 0.5));
  });
  // ChatGPT flip-flops; Meta drags it back to the middle
  if (t > T.marks[0] && t < T.s[1].end) v += Math.sin((t - T.marks[0]) * 8) * 0.12;
  if (t > T.marks[4]) v += (0.5 - v) * clamp01((t - T.marks[4]) / 1.2) * 0.6;
  return Math.max(0.08, Math.min(0.92, v));
}

function mask(ctx: Ctx, x: number, y: number, s: number, t: number, glow: number) {
  // original design: rounded steel face plate, red slit eyes, rivets, a crack
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.shadowColor = `rgba(255,40,40,${0.6 * glow})`;
  ctx.shadowBlur = 60;
  const g = ctx.createLinearGradient(-120, -150, 120, 150);
  g.addColorStop(0, "#c5ccd8");
  g.addColorStop(1, "#5c6474");
  ctx.fillStyle = g;
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-110, -130);
  ctx.quadraticCurveTo(0, -175, 110, -130);
  ctx.lineTo(120, 40);
  ctx.quadraticCurveTo(60, 160, 0, 170);
  ctx.quadraticCurveTo(-60, 160, -120, 40);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();
  const e = 0.7 + 0.3 * Math.sin(t * 5);
  ctx.fillStyle = `rgba(255,${40 + 60 * e},40,1)`;
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 20, -30);
    ctx.lineTo(sx * 88, -42);
    ctx.lineTo(sx * 84, -18);
    ctx.lineTo(sx * 22, -10);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#0b0b14";
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * 22 - 5, 70, 10, 50);
  ctx.strokeStyle = "#2a2f3a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(60, -120);
  ctx.lineTo(40, -70);
  ctx.lineTo(62, -40);
  ctx.stroke();
  ctx.restore();
}

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
  g.addColorStop(0, "#0d0f2a");
  g.addColorStop(1, "#2a1450");
  ctx.fillStyle = g;
  ctx.fillRect(-60, -60, 1200, FLOOR + 60);
  // LED wall halves
  const sh = share(T, t);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = A.col;
  ctx.fillRect(0, 0, 1080 * sh, FLOOR);
  ctx.fillStyle = B.col;
  ctx.fillRect(1080 * sh, 0, 1080 * (1 - sh), FLOOR);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  for (let y = 0; y < FLOOR; y += 12) ctx.fillRect(0, y, 1080, 4);
  // hologram mask, center, flickers
  const fl = Math.sin(t * 31) > 0.92 ? 0.5 : 1;
  ctx.globalAlpha = 0.9 * fl;
  CFG.icon(ctx, 540, 640, 1.2, t);
  ctx.globalAlpha = 1;
  // spotlights
  for (const [x, c] of [
    [180, A.col],
    [900, B.col],
  ] as [number, string][]) {
    const sw = Math.sin(t * 0.9 + x) * 0.15;
    ctx.save();
    ctx.translate(x, -20);
    ctx.rotate(sw);
    const cone = ctx.createLinearGradient(0, 0, 0, 1500);
    cone.addColorStop(0, c + "66");
    cone.addColorStop(1, c + "00");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(30, 0);
    ctx.lineTo(300, 1500);
    ctx.lineTo(-300, 1500);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // stage floor
  const f = ctx.createLinearGradient(0, FLOOR, 0, 1920);
  f.addColorStop(0, "#1b1840");
  f.addColorStop(1, "#07071a");
  ctx.fillStyle = f;
  ctx.fillRect(-60, FLOOR, 1200, 1300);
  ctx.strokeStyle = "rgba(160,120,255,0.35)";
  ctx.lineWidth = 3;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(540, FLOOR + 40, i * 90, i * 22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawHud(ctx, T, t);
  ctx.restore();
}

function drawHud(ctx: Ctx, T: Times, t: number) {
  const enter = easeOutBack((t - T.popEnd - 0.1) / 0.4);
  if (enter <= 0) return;
  const done = t >= T.reveal;
  ctx.save();
  ctx.translate(540, P.y + P.h / 2);
  ctx.scale(enter, enter);
  ctx.translate(-540, -(P.y + P.h / 2));
  rr(ctx, P.x, P.y, P.w, P.h, 26);
  ctx.fillStyle = "rgba(10,10,24,0.92)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = done ? "#ffd23d" : "#a98bff";
  ctx.stroke();
  txt(ctx, done ? "FINAL VOTE: YOU DECIDE" : "LIVE AI VOTE", 540, P.y + 36, 34, done ? "#ffd23d" : "#ffffff", { stroke: "#0b0b14", sw: 7 });
  const sh = share(T, t);
  const x0 = 110;
  const W = 860;
  rr(ctx, x0, P.y + 64, W, 70, 18);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = A.col;
  ctx.fillRect(x0, P.y + 64, W * sh, 70);
  ctx.fillStyle = B.col;
  ctx.fillRect(x0 + W * sh, P.y + 64, W * (1 - sh), 70);
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x0 + W * sh - 4, P.y + 56, 8, 86);
  txt(ctx, `${A.label} ${Math.round(sh * 100)}%`, x0 + 20, P.y + 100, 40, "#ffffff", { align: "left", stroke: "#0b0b14", sw: 8 });
  txt(ctx, `${Math.round((1 - sh) * 100)}% ${B.label}`, x0 + W - 20, P.y + 100, 40, "#ffffff", { align: "right", stroke: "#0b0b14", sw: 8 });
  ctx.restore();
}

function stamp(ctx: Ctx, label: string, col: string, at: number, endAt: number, t: number, rot: number) {
  const s = easeOutBack((t - at) / 0.25) * (1 - clamp01((t - endAt + 0.1) / 0.25));
  if (s <= 0.001) return;
  ctx.save();
  ctx.translate(540, 640);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.font = "96px Lilita";
  const w = ctx.measureText(label).width + 70;
  rr(ctx, -w / 2, -70, w, 140, 22);
  ctx.fillStyle = "#0b0b14";
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 10;
  ctx.stroke();
  txt(ctx, label, 0, 6, 96, col, { stroke: "#0b0b14", sw: 12 });
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const r = rng(5);
  // flashes on each vote
  for (const m of T.marks) {
    const f = 0.35 * pulse(t, m, 8);
    if (f > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${f})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  if (t >= T.reveal) {
    const cols = [A.col, B.col, "#ffd23d", "#a98bff"];
    for (let i = 0; i < 40; i++) {
      const u = (t - T.reveal - r() * 0.5) / 2.2;
      if (u < 0 || u > 1) continue;
      ctx.fillStyle = cols[i % 4];
      ctx.fillRect(r() * 1080, -40 + u * 1900, 14, 22);
    }
  }
  ctx.restore();
}

function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const [intro, gpt, cla, gem, grok, meta] = T.s;
  // cold open: mask slams in at frame 0, GENIUS / DISASTER split hits at ~0.5 s
  if (st.scene === intro && t < T.popEnd + 0.5) {
    const out = easeInOut((t - T.popEnd) / 0.45);
    const s = easeOutBack(t / 0.3);
    ctx.save();
    ctx.globalAlpha = 1 - out;
    CFG.icon(ctx, 540, 820, 1.9 * s, t);
    ctx.restore();
    const a = easeOutBack((t - 0.45) / 0.25);
    if (a > 0) {
      ctx.save();
      ctx.translate(-out * 900, 0);
      ctx.translate(290, 1420);
      ctx.rotate(-0.08);
      ctx.scale(a, a);
      ctx.font = "120px Lilita";
      const fsA = Math.min(120, (120 * 470) / ctx.measureText(A.label).width);
      txt(ctx, A.label, 0, 0, fsA, A.col, { stroke: "#0b0b14", sw: 22 });
      ctx.restore();
      ctx.save();
      ctx.translate(out * 900, 0);
      ctx.translate(790, 1560);
      ctx.rotate(-0.08);
      ctx.scale(a, a);
      ctx.font = "120px Lilita";
      const fsB = Math.min(120, (120 * 470) / ctx.measureText(B.label).width);
      txt(ctx, B.label, 0, 0, fsB, B.col, { stroke: "#0b0b14", sw: 22 });
      ctx.restore();
      const o = easeOutBack((t - 0.6) / 0.2) * (1 - out);
      if (o > 0) {
        ctx.save();
        ctx.translate(540, 1490);
        ctx.scale(o, o);
        ctx.beginPath();
        ctx.arc(0, 0, 70, 0, Math.PI * 2);
        ctx.fillStyle = "#ffd23d";
        ctx.fill();
        ctx.strokeStyle = "#0b0b14";
        ctx.lineWidth = 10;
        ctx.stroke();
        txt(ctx, "OR", 0, 6, 70, "#0b0b14");
        ctx.restore();
      }
    }
    const fl = 0.6 * pulse(t, 0.45, 9);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${fl})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  const scenes = [gpt, cla, gem, grok, meta];
  // persistent comment prompt (bottom), pulses gently, from the end of the cold open
  if (t > T.popEnd + 0.3 && t < T.reveal) {
    const a = easeOutBack((t - T.popEnd - 0.3) / 0.35);
    const bob = 1 + 0.04 * Math.sin(t * 5);
    ctx.save();
    ctx.translate(540, 1835);
    ctx.scale(a * bob, a * bob);
    rr(ctx, -330, -46, 660, 92, 46);
    ctx.fillStyle = "rgba(10,10,24,0.9)";
    ctx.fill();
    ctx.strokeStyle = "#ffd23d";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.font = "48px Lilita";
    const msg = `COMMENT: ${A.label} or ${B.label}?`;
    const w = ctx.measureText(msg).width;
    txt(ctx, msg, 0, 4, w > 600 ? (48 * 600) / w : 48, "#ffffff", { stroke: "#0b0b14", sw: 8 });
    ctx.restore();
  }
  const labels = CFG.stamps;
  scenes.forEach((sc, i) => {
    if (st.scene === sc) stamp(ctx, labels[i][0], labels[i][1], T.marks[i], sc.end, t, i % 2 ? 0.06 : -0.06);
  });
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  return [
    { at: 0.02, kind: "zap", gain: 0.6 },
    { at: 0.45, kind: "thud", gain: 0.9 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    ...T.marks.map((m) => ({ at: m, kind: "thud" as const, gain: 0.6 })),
    { at: T.reveal, kind: "ding", gain: 0.8 },
    { at: T.reveal + 0.2, kind: "pop", gain: 0.7 },
  ];
}

function use(cfg: DebateCfg) {
  if (CFG !== cfg) {
    CFG = cfg;
    A = cfg.A;
    B = cfg.B;
    VOTES = cfg.votes;
    memo = new WeakMap();
  }
}

export function makeDebateStory(cfg: DebateCfg): Story {
  const wrap =
    <T extends unknown[], R>(f: (...a: T) => R) =>
    (...a: T): R => {
      use(cfg);
      return f(...a);
    };
  return {
    back: wrap(back),
    front: wrap(front),
    top: wrap(top),
    shake: wrap(base.shake!),
    titleFrom: wrap(base.titleFrom!),
    revealAt: wrap(base.revealAt!),
    focusY: 478,
    endingCardY: 735,
    cues: wrap(base.cues!),
    musicGaps: wrap(base.musicGaps!),
  };
}

const base: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    return 16 * pulse(t, 0.45, 6) + T.marks.reduce((a, m) => a + 8 * pulse(t, m, 8), 0) + 10 * pulse(t, T.reveal, 5);
  },
  titleFrom: (tl) => times(tl).popEnd + 0.2,
  revealAt: (tl) => times(tl).reveal + 0.6,
  focusY: 478,
  endingCardY: 735,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.reveal - 1.0, T.reveal + 0.2]];
  },
};

export const debateStory = makeDebateStory({
  A: { label: "GENIUS", col: "#3ddc84" },
  B: { label: "DISASTER", col: "#ff3b3b" },
  votes: [
    [0, 0],
    [1, 0.14],
    [-1, 0.2],
    [1, 0.1],
    [0, 0],
  ],
  marks: [/both|genius/i, /genius|earn/i, /disaster/i, /genius|money/i, /fight|friends/i],
  stamps: [
    ["BOTH?!", "#ffd23d"],
    ["GENIUS", "#3ddc84"],
    ["DISASTER", "#ff3b3b"],
    ["GENIUS", "#3ddc84"],
    ["NO FIGHTING!", "#ff5fa2"],
  ],
  icon: (ctx, x, y, s, t) => mask(ctx, x, y, s, t, 1),
});

function pizza(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 8);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 1.3) * 0.06);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  // slice
  ctx.fillStyle = "#ffcf5a";
  ctx.beginPath();
  ctx.moveTo(-140, -120);
  ctx.quadraticCurveTo(0, -175, 140, -120);
  ctx.lineTo(0, 170);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // crust
  ctx.fillStyle = "#c98b3c";
  ctx.beginPath();
  ctx.moveTo(-150, -125);
  ctx.quadraticCurveTo(0, -190, 150, -125);
  ctx.quadraticCurveTo(0, -150, -150, -125);
  ctx.fill();
  ctx.stroke();
  // pepperoni
  ctx.fillStyle = "#d9412b";
  for (const [px, py] of [[-50, -70], [40, -40], [-5, 40]]) {
    ctx.beginPath();
    ctx.arc(px, py, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // pineapple chunks
  ctx.fillStyle = "#ffe14d";
  for (const [px, py, r] of [[60, -95, 0.3], [-70, -20, -0.4], [25, 5, 0.6], [-15, 95, 0.1]]) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(r);
    ctx.fillRect(-16, -12, 32, 24);
    ctx.lineWidth = 4;
    ctx.strokeRect(-16, -12, 32, 24);
    ctx.restore();
  }
  ctx.restore();
}

export const pizzaDebateStory = makeDebateStory({
  A: { label: "YES", col: "#3ddc84" },
  B: { label: "NO WAY", col: "#ff3b3b" },
  votes: [
    [-1, 0.12],
    [1, 0.12],
    [-1, 0.22],
    [1, 0.16],
    [0, 0],
  ],
  marks: [/crime|no/i, /yes|sweet/i, /illegal|no/i, /yes|delicious/i, /fight|share/i],
  stamps: [
    ["NO?! ...YES?!", "#ffd23d"],
    ["YES", "#3ddc84"],
    ["ILLEGAL", "#ff3b3b"],
    ["YES", "#3ddc84"],
    ["SHARE IT!", "#ff5fa2"],
  ],
  icon: pizza,
});

function cereal(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 8);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  // milk carton pouring (left) and cereal box (right) above the bowl
  ctx.save();
  ctx.translate(-120, -150);
  ctx.rotate(0.5 + Math.sin(t * 3) * 0.05);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-40, -70, 80, 130);
  ctx.strokeRect(-40, -70, 80, 130);
  ctx.fillStyle = "#4ea8ff";
  ctx.fillRect(-40, -10, 80, 30);
  ctx.restore();
  ctx.save();
  ctx.translate(120, -150);
  ctx.rotate(-0.5 - Math.sin(t * 3) * 0.05);
  ctx.fillStyle = "#ff8a1f";
  ctx.fillRect(-45, -75, 90, 140);
  ctx.strokeRect(-45, -75, 90, 140);
  ctx.fillStyle = "#ffd23d";
  ctx.beginPath();
  ctx.arc(0, -5, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // bowl
  ctx.fillStyle = "#f3f5f8";
  ctx.beginPath();
  ctx.moveTo(-170, 0);
  ctx.quadraticCurveTo(0, 230, 170, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fffdf5";
  ctx.beginPath();
  ctx.ellipse(0, 0, 170, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // cereal rings
  ctx.fillStyle = "#ffb43d";
  for (const [px, py] of [[-90, -4], [-40, 8], [10, -10], [60, 6], [110, -2], [-10, 14]]) {
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
}

export const cerealDebateStory = makeDebateStory({
  A: { label: "CEREAL FIRST", col: "#ffb43d" },
  B: { label: "MILK FIRST", col: "#4ea8ff" },
  votes: [
    [-1, 0.12],
    [1, 0.14],
    [-1, 0.22],
    [1, 0.14],
    [0, 0],
  ],
  marks: [/milk/i, /cereal/i, /milk/i, /cereal|psycho/i, /fight|together/i],
  stamps: [
    ["MILK?! ...CEREAL?!", "#ffd23d"],
    ["CEREAL FIRST", "#ffb43d"],
    ["MILK FIRST", "#4ea8ff"],
    ["CEREAL FIRST", "#ffb43d"],
    ["NO FIGHTING!", "#ff5fa2"],
  ],
  icon: cereal,
});

function chatPhone(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 8);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 1.4) * 0.05);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  rr(ctx, -120, -200, 240, 400, 36);
  ctx.fillStyle = "#1a1c26";
  ctx.fill();
  ctx.stroke();
  rr(ctx, -100, -170, 200, 340, 18);
  ctx.fillStyle = "#eef3f7";
  ctx.fill();
  // incoming bubble
  rr(ctx, -88, -150, 140, 50, 16);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
  txt(ctx, "hey?", -18, -124, 30, "#0b0b14", { font: UI, weight: "bold", stroke: "#ffffff", sw: 1 });
  rr(ctx, -88, -88, 120, 50, 16);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.stroke();
  txt(ctx, "hello??", -28, -62, 28, "#0b0b14", { font: UI, weight: "bold", stroke: "#ffffff", sw: 1 });
  // "seen" label pulsing
  const p = 0.6 + 0.4 * Math.sin(t * 4);
  txt(ctx, "Seen 3 days ago", 0, 30, 30, `rgba(80,90,110,${p})`, { font: UI, weight: "bold", stroke: "#eef3f7", sw: 1 });
  // typing dots
  ctx.fillStyle = "#9aa3b5";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-30 + i * 30, 100 + Math.sin(t * 8 + i) * 6, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export const replyDebateStory = makeDebateStory({
  A: { label: "REPLY INSTANTLY", col: "#3ddc84" },
  B: { label: "LEAVE ON READ", col: "#4ea8ff" },
  votes: [
    [1, 0.12],
    [1, 0.14],
    [-1, 0.26],
    [-1, 0.1],
    [0, 0],
  ],
  marks: [/instant|reply/i, /reply|seconds/i, /read/i, /lol/i, /fight|online/i],
  stamps: [
    ["WRONG CHAT!", "#ffd23d"],
    ["REPLY INSTANTLY", "#3ddc84"],
    ["LEAVE ON READ", "#4ea8ff"],
    ["3 DAYS LATER: lol", "#ff7ad9"],
    ["DOUBLE TEXTING", "#ff5fa2"],
  ],
  icon: chatPhone,
});

function fridge(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 6);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  rr(ctx, -150, -210, 300, 420, 30);
  ctx.fillStyle = "#e9eef5";
  ctx.fill();
  ctx.stroke();
  // open door (right) swinging a bit
  const sw = 0.15 + 0.08 * Math.sin(t * 2.5);
  ctx.save();
  ctx.translate(150, -210);
  ctx.transform(1 - sw, 0.1 * sw, 0, 1, 0, 0);
  rr(ctx, 0, 0, 150, 420, 24);
  ctx.fillStyle = "#cfd8e4";
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // inside: light + shelves + empty labelled box
  ctx.fillStyle = "#fff6cf";
  rr(ctx, -130, -190, 260, 380, 20);
  ctx.fill();
  ctx.lineWidth = 6;
  for (const yy of [-60, 70]) {
    ctx.beginPath();
    ctx.moveTo(-130, yy);
    ctx.lineTo(130, yy);
    ctx.stroke();
  }
  rr(ctx, -95, -40, 190, 100, 12);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.stroke();
  txt(ctx, "MINE.", 0, -10, 40, "#e0201b", { stroke: "#ffffff", sw: 2 });
  txt(ctx, "DON'T EAT", 0, 30, 28, "#0b0b14", { font: UI, weight: "bold", stroke: "#ffffff", sw: 1 });
  txt(ctx, "(empty)", 0, 120, 34, "#8a93a8", { font: UI, weight: "bold", stroke: "#fff6cf", sw: 1 });
  ctx.restore();
}

export const siblingDebateStory = makeDebateStory({
  A: { label: "TELL MOM", col: "#ffd23d" },
  B: { label: "REVENGE", col: "#ff3b3b" },
  votes: [
    [-1, 0.1],
    [1, 0.16],
    [-1, 0.24],
    [-1, 0.06],
    [0, 0],
  ],
  marks: [/revenge|mom/i, /talk|mom/i, /revenge|phone/i, /snack|hid/i, /fight|together/i],
  stamps: [
    ["ATE THEIRS BACK", "#ffd23d"],
    ["TALK IT OUT", "#ffd23d"],
    ["REVENGE", "#ff3b3b"],
    ["SECRET STASH", "#7ef0c5"],
    ["GROUP HUG?!", "#ff5fa2"],
  ],
  icon: fridge,
});

function groupBoard(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 6);
  ctx.scale(s, s);
  ctx.rotate(-0.04 + Math.sin(t * 1.2) * 0.03);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  rr(ctx, -200, -170, 400, 340, 18);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.stroke();
  txt(ctx, "GROUP PROJECT", 0, -125, 40, "#1b2a6b", { stroke: "#fffaf0", sw: 2 });
  const rows: [string, string][] = [
    ["YOU", "100%"],
    ["Alex", "0%"],
    ["Sam", "0%"],
    ["Jordan", "???"],
  ];
  rows.forEach(([n, p], i) => {
    const yy = -60 + i * 58;
    txt(ctx, n, -150, yy, 36, "#0b0b14", { align: "left", font: UI, weight: "bold", stroke: "#fffaf0", sw: 1 });
    txt(ctx, p, 150, yy, 36, i === 0 ? "#2a9d5b" : "#e0201b", { align: "right", font: UI, weight: "bold", stroke: "#fffaf0", sw: 1 });
  });
  const due = 0.6 + 0.4 * Math.sin(t * 6);
  txt(ctx, "DUE TOMORROW", 0, 150, 32, `rgba(224,32,27,${due})`, { stroke: "#fffaf0", sw: 2 });
  ctx.restore();
}

export const groupDebateStory = makeDebateStory({
  A: { label: "DO IT ALL", col: "#3ddc84" },
  B: { label: "LET IT FAIL", col: "#ff3b3b" },
  votes: [
    [1, 0.08],
    [1, 0.16],
    [-1, 0.26],
    [-1, 0.08],
    [0, 0],
  ],
  marks: [/all|myself/i, /tell|teacher|everyone/i, /fail/i, /nothing|name/i, /fight|together/i],
  stamps: [
    ["WRONG PROJECT!", "#ffd23d"],
    ["SPLIT THE WORK", "#3ddc84"],
    ["LET IT FAIL", "#ff3b3b"],
    ["\"ADD MY NAME?\"", "#ff7ad9"],
    ["GROUP HUG?!", "#ff5fa2"],
  ],
  icon: groupBoard,
});

function iouNote(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 6);
  ctx.scale(s, s);
  ctx.rotate(0.05 + Math.sin(t * 1.3) * 0.03);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  rr(ctx, -210, -150, 420, 300, 14);
  ctx.fillStyle = "#fff7a8";
  ctx.fill();
  ctx.stroke();
  txt(ctx, "I.O.U.", 0, -85, 70, "#0b0b14", { stroke: "#fff7a8", sw: 2 });
  txt(ctx, "$20", 0, 5, 96, "#2a9d5b", { stroke: "#0b0b14", sw: 10 });
  txt(ctx, "\"will pay u back tmrw\"", 0, 80, 30, "#0b0b14", { font: UI, weight: "bold", stroke: "#fff7a8", sw: 1 });
  const p = 0.5 + 0.5 * Math.sin(t * 3);
  txt(ctx, "47 DAYS AGO", 0, 125, 30, `rgba(224,32,27,${0.5 + 0.5 * p})`, { stroke: "#fff7a8", sw: 2 });
  ctx.restore();
}

export const iouDebateStory = makeDebateStory({
  A: { label: "ASK FOR IT", col: "#3ddc84" },
  B: { label: "LET IT GO", col: "#4ea8ff" },
  votes: [
    [-1, 0.08],
    [1, 0.16],
    [1, 0.18],
    [-1, 0.14],
    [0, 0],
  ],
  marks: [/lent|more/i, /ask|kindly/i, /interest/i, /wallet|venmo|forgot/i, /fight|friends/i],
  stamps: [
    ["LENT THEM MORE?!", "#ffd23d"],
    ["ASK NICELY", "#3ddc84"],
    ["+ INTEREST", "#ff7ad9"],
    ["\"FORGOT MY WALLET\"", "#4ea8ff"],
    ["GROUP HUG?!", "#ff5fa2"],
  ],
  icon: iouNote,
});

function lateClock(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 6);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  // big wall clock, hands spinning
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-70, 10, 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-70, 10);
  ctx.lineTo(-70 + Math.sin(t * 3) * 100, 10 - Math.cos(t * 3) * 100);
  ctx.moveTo(-70, 10);
  ctx.lineTo(-70 + Math.sin(t * 0.25) * 60, 10 - Math.cos(t * 0.25) * 60);
  ctx.stroke();
  txt(ctx, "+45 MIN", -70, 100, 34, "#e0201b", { stroke: "#ffffff", sw: 2 });
  // chat bubble "omw"
  rr(ctx, 40, -150, 190, 90, 26);
  ctx.fillStyle = "#3ddc84";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.stroke();
  txt(ctx, "omw!!", 135, -102, 48, "#0b0b14", { stroke: "#3ddc84", sw: 2 });
  txt(ctx, "(still in bed)", 140, -30, 28, "#ffffff", { font: UI, weight: "bold", stroke: "#0b0b14", sw: 5 });
  ctx.restore();
}

export const lateDebateStory = makeDebateStory({
  A: { label: "KEEP WAITING", col: "#ffd23d" },
  B: { label: "LEAVE THEM", col: "#ff3b3b" },
  votes: [
    [1, 0.1],
    [1, 0.12],
    [-1, 0.26],
    [-1, 0.06],
    [0, 0],
  ],
  marks: [/waited|wait/i, /time|earlier/i, /leave|without/i, /omw|shower/i, /fight|together/i],
  stamps: [
    ["WAITED 3 HOURS", "#ffd23d"],
    ["FAKE EARLY TIME", "#3ddc84"],
    ["LEAVE THEM", "#ff3b3b"],
    ["\"OMW\" = IN SHOWER", "#ff7ad9"],
    ["WAIT TOGETHER?!", "#ff5fa2"],
  ],
  icon: lateClock,
});

function charger(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 6);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  // phone at 1% (left)
  rr(ctx, -210, -170, 160, 300, 24);
  ctx.fillStyle = "#1a1c26";
  ctx.fill();
  ctx.stroke();
  rr(ctx, -192, -150, 124, 260, 12);
  ctx.fillStyle = "#2a2d3e";
  ctx.fill();
  const blink = Math.sin(t * 8) > 0 ? "#ff3b3b" : "#7a1a1a";
  rr(ctx, -165, -40, 70, 34, 6);
  ctx.strokeStyle = blink;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = blink;
  ctx.fillRect(-160, -35, 6, 24);
  txt(ctx, "1%", -130, 40, 46, "#ff3b3b", { stroke: "#2a2d3e", sw: 2 });
  // empty plug socket + cable missing (right)
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  rr(ctx, 40, -120, 170, 210, 26);
  ctx.fillStyle = "#f3f5f8";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#0b0b14";
  rr(ctx, 95, -50, 16, 44, 6);
  ctx.fill();
  rr(ctx, 139, -50, 16, 44, 6);
  ctx.fill();
  txt(ctx, "CHARGER:", 125, 125, 34, "#0b0b14", { stroke: "#ffffff", sw: 4 });
  txt(ctx, "MISSING", 125, 165, 40, "#e0201b", { stroke: "#ffffff", sw: 4 });
  ctx.restore();
}

export const chargerDebateStory = makeDebateStory({
  A: { label: "STEAL IT BACK", col: "#ff7ad9" },
  B: { label: "BUY A NEW ONE", col: "#3ddc84" },
  votes: [
    [1, 0.08],
    [-1, 0.14],
    [1, 0.24],
    [1, 0.08],
    [0, 0],
  ],
  marks: [/stole|back/i, /label|buy|name/i, /hide|password/i, /tag|lend/i, /fight|share/i],
  stamps: [
    ["WRONG CABLE!", "#ffd23d"],
    ["LABEL IT", "#3ddc84"],
    ["STEAL IT BACK", "#ff7ad9"],
    ["\"CAN I BORROW?\"", "#4ea8ff"],
    ["SHARE IT?!", "#ff5fa2"],
  ],
  icon: charger,
});

export const billDebateStory = makeDebateStory({
  A: { label: "SPLIT IT EVENLY", col: "#ffd23d" },
  B: { label: "PAY FOR YOURS", col: "#3ddc84" },
  // speaking order: gemini, chatgpt, claude, grok, meta
  votes: [
    [-1, 0.22],
    [1, 0.16],
    [-1, 0.08],
    [-1, 0.1],
    [0, 0],
  ],
  marks: [/lobster|ate/i, /desserts|three/i, /itemize|math/i, /steak|tag/i, /lend|money/i],
  stamps: [
    ["YOU HAD WATER", "#3ddc84"],
    ["3 DESSERTS?!", "#ffd23d"],
    ["ITEMIZE IT", "#3ddc84"],
    ["STEAK FRIEND", "#4ea8ff"],
    ["BROKE AGAIN", "#ff5fa2"],
  ],
  icon: billReceipt,
});

function billReceipt(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 6);
  ctx.scale(s, s);
  ctx.rotate(-0.04 + Math.sin(t * 1.3) * 0.03);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 10;
  rr(ctx, -200, -170, 400, 340, 14);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.stroke();
  txt(ctx, "THE BILL", 0, -118, 54, "#0b0b14", { stroke: "#ffffff", sw: 2 });
  const rows: [string, string][] = [["lobster x2", "$96"], ["steak", "$58"], ["3 desserts", "$36"], ["1 salad (you)", "$10"]];
  rows.forEach(([a, b], i) => {
    txt(ctx, a, -170, -60 + i * 38, 28, "#333", { font: UI, weight: "bold", align: "left", stroke: "#fff", sw: 0 });
    txt(ctx, b, 170, -60 + i * 38, 28, "#333", { font: UI, weight: "bold", align: "right", stroke: "#fff", sw: 0 });
  });
  const p = 0.5 + 0.5 * Math.sin(t * 3);
  txt(ctx, "TOTAL $200", 0, 122, 60, `rgba(224,32,27,${0.6 + 0.4 * p})`, { stroke: "#0b0b14", sw: 8 });
  ctx.restore();
}

