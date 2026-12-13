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
 * "Your phone just fell in the toilet": bathroom tiles, a toilet bowl, the phone sinking.
 * Frame 0: the phone is mid-fall with a big SPLASH at ~0.4 s (no dark slide).
 * HUD: "WATER DAMAGE" % climbing + phone battery. Twist on "waterproof": WATERPROOF badge.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const P = { x: 70, y: 400, w: 940, h: 156 };
const FLOOR = 720;

interface Times {
  s: Scene[];
  popEnd: number;
  flush: number;
  gloves: number;
  upgrade: number;
  recording: number;
  photo: number;
  reveal: number;
}
const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  T = {
    s,
    popEnd: Math.min(1.8, intro.end - 1.0),
    flush: wordTime(gpt, /flush/i, 0.4),
    gloves: wordTime(cla, /gloves/i, 0.4),
    upgrade: wordTime(gem, /upgrade/i, 0.5),
    recording: wordTime(grok, /recording/i, 0.6),
    photo: wordTime(meta, /photo|funeral/i, 0.6),
    reveal: wordTime(end, /waterproof/i, 0.5),
  };
  memo.set(tl, T);
  return T;
}

const damage = (T: Times, t: number) =>
  t >= T.reveal ? 0 : Math.min(99, Math.max(0, ((t - T.popEnd) / Math.max(1, T.reveal - T.popEnd)) * 99));

function phone(ctx: Ctx, x: number, y: number, s: number, rot: number, screen = "#4ea8ff") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  rr(ctx, -50, -95, 100, 190, 18);
  ctx.fillStyle = "#1a1c26";
  ctx.fill();
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 6;
  ctx.stroke();
  rr(ctx, -40, -80, 80, 160, 10);
  ctx.fillStyle = screen;
  ctx.fill();
  ctx.restore();
}

function toilet(ctx: Ctx, t: number, T: Times) {
  // seat + bowl seen from the front, centered under the HUD
  const cx = 540;
  const cy = 1020;
  ctx.fillStyle = "#f3f5f8";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 8;
  // tank
  rr(ctx, cx - 170, 640, 340, 220, 24);
  ctx.fill();
  ctx.stroke();
  rr(ctx, cx + 90, 680, 60, 22, 8);
  ctx.fillStyle = "#c9ced8";
  ctx.fill();
  ctx.stroke();
  // bowl rim
  ctx.fillStyle = "#f3f5f8";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 260, 110, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // water
  const wob = Math.sin(t * 6) * 4;
  ctx.fillStyle = "#7cc8f0";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 200 + wob, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  // ripples around the sunk phone
  const r = (t * 0.8) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - r)})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 14, 40 + r * 140, 14 + r * 46, 0, 0, Math.PI * 2);
  ctx.stroke();
  // phone under water (after the fall)
  if (t > 0.45) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 10, 200, 72, 0, 0, Math.PI * 2);
    ctx.clip();
    const glitch = t < T.reveal && Math.sin(t * 19) > 0.6;
    phone(ctx, cx + Math.sin(t * 1.3) * 10, cy + 20, 0.55, 1.35, t >= T.reveal ? "#3ddc84" : glitch ? "#ff3b3b" : "#4ea8ff");
    ctx.fillStyle = "rgba(124,200,240,0.45)";
    ctx.fillRect(cx - 220, cy - 80, 440, 180);
    ctx.restore();
  }
  // base
  ctx.fillStyle = "#e4e8ee";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx - 200, cy + 60);
  ctx.quadraticCurveTo(cx, cy + 320, cx + 200, cy + 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  // tiled wall
  ctx.fillStyle = "#cfe7ee";
  ctx.fillRect(-60, -60, 1200, FLOOR + 60);
  ctx.strokeStyle = "#a9cbd6";
  ctx.lineWidth = 4;
  for (let x = -60; x < 1140; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FLOOR);
    ctx.stroke();
  }
  for (let y = 0; y < FLOOR; y += 90) {
    ctx.beginPath();
    ctx.moveTo(-60, y);
    ctx.lineTo(1140, y);
    ctx.stroke();
  }
  // floor tiles
  ctx.fillStyle = "#e9edf2";
  ctx.fillRect(-60, FLOOR, 1200, 1300);
  ctx.strokeStyle = "#c4ccd6";
  for (let x = -300; x < 1400; x += 120) {
    ctx.beginPath();
    ctx.moveTo(540 + (x - 540) * 0.5, FLOOR);
    ctx.lineTo(x * 1.6 - 300, 1920);
    ctx.stroke();
  }
  toilet(ctx, t, T);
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
  ctx.fillStyle = "rgba(14,14,22,0.9)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = done ? "#3ddc84" : "#4ea8ff";
  ctx.stroke();
  const d = damage(T, t);
  txt(ctx, done ? "PHONE STATUS" : "WATER DAMAGE", 110, P.y + 40, 34, "#c9cee6", { align: "left", stroke: "#0b0b14", sw: 6 });
  txt(ctx, done ? "PERFECT" : `${Math.floor(d)}%`, 110, P.y + 104, 78, done ? "#3ddc84" : d > 70 && Math.sin(t * 14) > 0 ? "#ffffff" : "#ff3b3b", {
    align: "left",
    stroke: "#0b0b14",
    sw: 10,
  });
  let tag = "IN THE TOILET";
  let col = "#4ea8ff";
  if (done) {
    tag = "WATERPROOF";
    col = "#3ddc84";
  } else if (t >= T.recording && t < T.s[4].end + 0.5) {
    tag = "STILL RECORDING";
    col = "#ff3b3b";
  } else if (t >= T.flush && t < T.s[1].end + 0.5) {
    tag = "FLUSHING?!";
    col = "#ffd23d";
  }
  rr(ctx, 600, P.y + 34, 370, 90, 18);
  ctx.fillStyle = "#0b0b14";
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.font = "44px Lilita";
  const w = ctx.measureText(tag).width;
  txt(ctx, tag, 785, P.y + 81, w > 330 ? (44 * 330) / w : 44, col, { stroke: "#0b0b14", sw: 7 });
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  // splash droplets at the fall and at the flush
  for (const [at, n] of [
    [0.42, 26],
    [T.flush + 0.2, 18],
  ] as [number, number][]) {
    const u = (t - at) / 0.9;
    if (u < 0 || u > 1) continue;
    const r = rng(Math.floor(at * 100));
    ctx.fillStyle = `rgba(124,200,240,${1 - u})`;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.1 + 0.8 * r());
      const v = 500 + r() * 600;
      const x = 540 + Math.cos(a) * v * u;
      const y = 1000 + Math.sin(a) * v * u + 900 * u * u;
      ctx.beginPath();
      ctx.arc(x, y, 8 + r() * 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // flush swirl
  if (t > T.flush && t < T.s[1].end) {
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(540, 1030, 60 + i * 50, 20 + i * 18, t * 6 + i, 0, Math.PI * 1.3);
      ctx.stroke();
    }
  }
  if (t >= T.photo - 1 && t < T.photo + 1.6) {
    const fl = pulse(t, T.photo + 0.1, 6);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${0.8 * fl})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  if (t >= T.reveal) {
    const r = rng(9);
    const cols = ["#ff5fa2", "#ffd23d", "#3ddc84", "#4ea8ff"];
    for (let i = 0; i < 40; i++) {
      const u = (t - T.reveal - r() * 0.5) / 2.2;
      if (u < 0 || u > 1) continue;
      ctx.fillStyle = cols[i % 4];
      ctx.fillRect(r() * 1080, -40 + u * 1900, 14, 22);
    }
  }
  ctx.restore();
}

function card(ctx: Ctx, at: number, endAt: number, t: number, rot: number, draw: () => void) {
  const s = easeOutBack((t - at) / 0.3) * (1 - clamp01((t - endAt + 0.1) / 0.25));
  if (s <= 0.001) return;
  ctx.save();
  ctx.translate(540, 600);
  ctx.rotate(rot);
  ctx.scale(s, s);
  draw();
  ctx.restore();
}

function note(ctx: Ctx, lines: [string, number, string][], w = 500, h = 200, bg = "#ffffff") {
  rr(ctx, -w / 2, -h / 2, w, h, 20);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 6;
  ctx.stroke();
  for (const [s, y, c] of lines) txt(ctx, s, 0, y, 44, c);
}

function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const [intro, gpt, cla, gem, grok] = T.s;
  // cold open: phone falling into the bowl, SPLASH, then big text; all gone by popEnd
  if (st.scene === intro && t < T.popEnd + 0.5) {
    const out = easeInOut((t - T.popEnd) / 0.45);
    if (t < 0.45) {
      const u = t / 0.45;
      phone(ctx, 540 + (1 - u) * 120, 250 + u * u * 760, 1.6 - u * 0.9, (1 - u) * 2.2 + 1.3);
    }
    const sp = easeOutBack((t - 0.42) / 0.25) * (1 - out);
    if (sp > 0) {
      ctx.save();
      ctx.translate(540, 760);
      ctx.rotate(-0.08);
      ctx.scale(sp, sp);
      txt(ctx, "SPLASH!", 0, 0, 170, "#4ea8ff", { stroke: "#0b0b14", sw: 26 });
      ctx.restore();
    }
    txt(ctx, "YOUR PHONE", 540, 1560 + out * 600, 110, "#ffd23d", { stroke: "#0b0b14", sw: 20 });
    txt(ctx, "IS IN THE TOILET", 540, 1690 + out * 600, 96, "#ffffff", { stroke: "#0b0b14", sw: 18 });
  }
  if (st.scene === gpt)
    card(ctx, T.flush, gpt.end, t, -0.05, () => note(ctx, [["STEP 1: FLUSH", -40, "#10a37f"], ["it comes back cleaner?", 30, "#0b0b14"]], 560));
  if (st.scene === cla)
    card(ctx, T.gloves, cla.end, t, 0.04, () => note(ctx, [["GLOVES ON", -40, "#d97757"], ["rescue mission: GO", 30, "#0b0b14"]]));
  if (st.scene === gem)
    card(ctx, T.upgrade, gem.end, t, 0.05, () => note(ctx, [["NEW PHONE", -40, "#ff7ad9"], ["(on YOUR card)", 30, "#ffffff"]], 500, 200, "#2a1235"));
  if (st.scene === grok)
    card(ctx, T.recording, grok.end, t, -0.04, () => {
      note(ctx, [["● REC 00:47", -40, "#ff3b3b"], ["front camera...", 30, "#0b0b14"]]);
    });
  if (t >= T.reveal) {
    const s = easeOutBack((t - T.reveal - 0.2) / 0.4);
    if (s > 0) {
      ctx.save();
      ctx.translate(540, 1500);
      ctx.rotate(-0.06);
      ctx.scale(s, s);
      rr(ctx, -330, -80, 660, 160, 24);
      ctx.fillStyle = "#3ddc84";
      ctx.fill();
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 10;
      ctx.stroke();
      txt(ctx, "WATERPROOF!", 0, 8, 100, "#ffffff", { stroke: "#0b0b14", sw: 16 });
      ctx.restore();
    }
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  return [
    { at: 0.02, kind: "whoosh", gain: 0.7 },
    { at: 0.42, kind: "thud", gain: 0.9 },
    { at: 0.44, kind: "hiss", gain: 0.6 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    { at: T.flush, kind: "hiss", gain: 0.7 },
    { at: T.gloves, kind: "pop", gain: 0.5 },
    { at: T.upgrade, kind: "ding", gain: 0.5 },
    { at: T.recording, kind: "beep", gain: 0.5 },
    { at: T.photo + 0.1, kind: "shine", gain: 0.6 },
    { at: T.reveal, kind: "ding", gain: 0.8 },
    { at: T.reveal + 0.2, kind: "pop", gain: 0.7 },
  ];
}

export const toiletStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    return 16 * pulse(t, 0.42, 6) + 10 * pulse(t, T.flush, 6) + 12 * pulse(t, T.reveal, 5);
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
