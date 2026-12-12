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
 * "Exam in 1 hour, you studied NOTHING": a classroom with a chalkboard and a big wall clock.
 * Frame 0 already shows a red "F" slamming onto an exam paper (no dark slide). HUD: countdown
 * + "PAGES STUDIED 0/300". Twist on "cancelled": the teacher's note says the exam is cancelled.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const P = { x: 70, y: 400, w: 940, h: 156 };
const FLOOR = 720;

interface Times {
  s: Scene[];
  popEnd: number;
  memorize: number;
  summary: number;
  notes: number;
  yesterday: number;
  group: number;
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
    memorize: wordTime(gpt, /memori/i, 0.4),
    summary: wordTime(cla, /minute|summar/i, 0.5),
    notes: wordTime(gem, /notes/i, 0.5),
    yesterday: wordTime(grok, /yesterday/i, 0.7),
    group: wordTime(meta, /group|hug/i, 0.6),
    reveal: wordTime(end, /cancel/i, 0.5),
  };
  memo.set(tl, T);
  return T;
}

function pagesAt(T: Times, t: number) {
  if (t >= T.reveal) return 300;
  let p = 0;
  if (t > T.memorize) p = Math.min(1, Math.floor((t - T.memorize) * 0.8));
  if (t > T.summary) p = Math.min(300, 1 + Math.floor((t - T.summary) * 120));
  if (t > T.s[2].end) p = 300;
  return p;
}

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const sf = easeInOut((t - T.reveal) / 0.8);
  ctx.save();
  ctx.scale(k, k);
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
  g.addColorStop(0, "#e9d9b8");
  g.addColorStop(1, "#cdb48a");
  ctx.fillStyle = g;
  ctx.fillRect(-60, -60, 1200, FLOOR + 60);
  // chalkboard
  ctx.fillStyle = "#6b4a2b";
  ctx.fillRect(60, 120, 960, 520);
  ctx.fillStyle = "#24453a";
  ctx.fillRect(84, 144, 912, 472);
  ctx.globalAlpha = 0.55;
  txt(ctx, sf > 0.5 ? "NO EXAM TODAY :)" : "FINAL EXAM", 540, 620, 56, "#f4f1e6", { stroke: "#24453a", sw: 2 });
  txt(ctx, "E = mc² ?", 240, 250, 40, "#f4f1e6", { stroke: "#24453a", sw: 2 });
  txt(ctx, "x² + ??? = PANIC", 800, 250, 34, "#f4f1e6", { stroke: "#24453a", sw: 2 });
  ctx.globalAlpha = 1;
  // wall clock (top right) spinning fast until the reveal
  const cx = 930;
  const cy = 90;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const spin = t < T.reveal ? t * 2.5 : T.reveal * 2.5;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(spin) * 46, cy - Math.cos(spin) * 46);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(spin / 12) * 30, cy - Math.cos(spin / 12) * 30);
  ctx.stroke();
  // floor + desks
  const f = ctx.createLinearGradient(0, FLOOR, 0, 1920);
  f.addColorStop(0, "#a5794e");
  f.addColorStop(1, "#5a3c22");
  ctx.fillStyle = f;
  ctx.fillRect(-60, FLOOR, 1200, 1300);
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 3;
  for (let x = -60; x < 1140; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR);
    ctx.lineTo(x - 200, 1920);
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
  ctx.fillStyle = "rgba(14,14,22,0.9)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = done ? "#3ddc84" : "#ff3b3b";
  ctx.stroke();
  const total = Math.max(1, T.reveal - T.popEnd);
  const left = done ? 0 : Math.max(0, 3600 * (1 - (t - T.popEnd) / total));
  const mm = Math.floor(left / 60);
  const ss = Math.floor(left % 60);
  txt(ctx, done ? "EXAM:" : "EXAM IN", 110, P.y + 40, 34, "#c9cee6", { align: "left", stroke: "#0b0b14", sw: 6 });
  const clock = done ? "CANCELLED" : `${mm}:${String(ss).padStart(2, "0")}`;
  txt(ctx, clock, 110, P.y + 104, done ? 60 : 78, done ? "#3ddc84" : mm < 10 && Math.sin(t * 14) > 0 ? "#ffffff" : "#ff3b3b", {
    align: "left",
    stroke: "#0b0b14",
    sw: 10,
  });
  // pages studied
  const pg = pagesAt(T, t);
  txt(ctx, "PAGES STUDIED", 760, P.y + 40, 32, "#c9cee6", { stroke: "#0b0b14", sw: 6 });
  rr(ctx, 560, P.y + 72, 400, 50, 14);
  ctx.fillStyle = "#23263a";
  ctx.fill();
  rr(ctx, 560, P.y + 72, Math.max(16, (400 * pg) / 300), 50, 14);
  ctx.fillStyle = pg >= 300 ? "#3ddc84" : pg > 0 ? "#ffd23d" : "#ff3b3b";
  ctx.fill();
  txt(ctx, `${pg}/300`, 760, P.y + 99, 36, "#ffffff", { stroke: "#0b0b14", sw: 7 });
  ctx.restore();
}

function paper(ctx: Ctx, x: number, y: number, s: number, rot: number, grade: string, gradeCol: string, gs: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 6;
  ctx.fillRect(-200, -260, 400, 520);
  ctx.strokeRect(-200, -260, 400, 520);
  txt(ctx, "FINAL EXAM", 0, -205, 48, "#1b2a6b");
  ctx.strokeStyle = "#9fb3d9";
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(-160, -140 + i * 48);
    ctx.lineTo(160, -140 + i * 48);
    ctx.stroke();
  }
  if (gs > 0) {
    ctx.save();
    ctx.translate(90, 90);
    ctx.rotate(-0.2);
    ctx.scale(gs, gs);
    txt(ctx, grade, 0, 0, 260, gradeCol, { stroke: "#0b0b14", sw: 14 });
    ctx.restore();
  }
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  // flying pages after Claude's summary
  if (t > T.summary && t < T.s[2].end + 0.4) {
    const r = rng(31);
    for (let i = 0; i < 14; i++) {
      const u = (t - T.summary - r() * 1.2) / 1.6;
      if (u < 0 || u > 1) continue;
      ctx.save();
      ctx.translate(100 + r() * 880, 1700 - u * 1100);
      ctx.rotate(u * 6 + i);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 3;
      ctx.fillRect(-28, -36, 56, 72);
      ctx.strokeRect(-28, -36, 56, 72);
      ctx.restore();
    }
  }
  if (t >= T.group - 1 && t < T.group + 1.6) {
    const r = rng(77);
    ctx.fillStyle = "#ff5fa2";
    for (let i = 0; i < 12; i++) {
      const u = (t - T.group + 1 - r() * 0.6) / 1.6;
      if (u < 0 || u > 1) continue;
      ctx.globalAlpha = Math.sin(u * Math.PI);
      const x = 160 + r() * 760;
      const y = 1500 - u * 700;
      const s = 24 + r() * 24;
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.35);
      ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.45, y - s, x, y - s * 0.45);
      ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.4, x, y + s * 0.35);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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

function note(lines: [string, number, string][], ctx: Ctx, w = 480, h = 200, bg = "#fff7a8") {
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
  // cold open: exam paper slams in on frame 0, red F stamps at ~0.5 s, then flies off by popEnd
  if (st.scene === intro && t < T.popEnd + 0.5) {
    const out = easeInOut((t - T.popEnd) / 0.45);
    ctx.fillStyle = `rgba(20,10,10,${0.55 * (1 - out)})`;
    ctx.fillRect(0, 0, 1080, 1920);
    const s = 1.6 - 0.25 * easeOutBack(t / 0.25);
    const gs = easeOutBack((t - 0.45) / 0.2);
    paper(ctx, 540 + out * 900, 900 - out * 300, s, -0.06 + out * 0.8, "F", "#e0201b", gs);
    txt(ctx, "EXAM IN 1 HOUR", 540, 1560 + out * 600, 110, "#ffd23d", { stroke: "#0b0b14", sw: 20 });
    txt(ctx, "STUDIED: NOTHING", 540, 1700 + out * 600, 90, "#ffffff", { stroke: "#0b0b14", sw: 18 });
    const fl = 0.7 * pulse(t, 0.45, 9);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${fl})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  if (st.scene === gpt)
    card(ctx, T.memorize, gpt.end, t, -0.05, () =>
      note([["MEMORIZING...", -40, "#10a37f"], ["page 1 of 300", 30, "#0b0b14"]], ctx),
    );
  if (st.scene === cla)
    card(ctx, T.summary, cla.end, t, 0.04, () =>
      note([["60-SECOND SUMMARY", -40, "#d97757"], ["300 pages -> 1 card", 30, "#0b0b14"]], ctx, 560),
    );
  if (st.scene === gem)
    card(ctx, T.notes, gem.end, t, 0.05, () =>
      note([["TOPPER'S NOTES", -40, "#ff7ad9"], ["(borrowed. forever.)", 30, "#0b0b14"]], ctx, 500, 200, "#2a1235"),
    );
  if (st.scene === grok)
    card(ctx, T.yesterday, grok.end, t, -0.04, () => {
      note([["EXAM DATE:", -40, "#0b0b14"], ["YESTERDAY", 30, "#e0201b"]], ctx);
    });
  if (t >= T.reveal) {
    const s = easeOutBack((t - T.reveal - 0.2) / 0.4);
    if (s > 0) {
      ctx.save();
      ctx.translate(540, 1500);
      ctx.rotate(-0.06);
      ctx.scale(s, s);
      rr(ctx, -300, -80, 600, 160, 24);
      ctx.fillStyle = "#3ddc84";
      ctx.fill();
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 10;
      ctx.stroke();
      txt(ctx, "CANCELLED!", 0, 8, 100, "#ffffff", { stroke: "#0b0b14", sw: 16 });
      ctx.restore();
    }
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  const out: SfxCue[] = [
    { at: 0.02, kind: "whoosh", gain: 0.7 },
    { at: 0.45, kind: "thud", gain: 0.9 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    { at: T.memorize, kind: "pop", gain: 0.5 },
    { at: T.summary, kind: "chargeup", gain: 0.5 },
    { at: T.notes, kind: "ding", gain: 0.5 },
    { at: T.yesterday, kind: "thud", gain: 0.7 },
    { at: T.group, kind: "shine", gain: 0.5 },
    { at: T.reveal, kind: "ding", gain: 0.8 },
    { at: T.reveal + 0.2, kind: "pop", gain: 0.7 },
  ];
  for (let t = T.popEnd + 0.4; t < T.reveal - 0.2; t += 1) out.push({ at: t, kind: "tick", gain: 0.12 });
  return out;
}

export const examStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    return 16 * pulse(t, 0.45, 6) + 10 * pulse(t, T.yesterday, 7) + 12 * pulse(t, T.reveal, 5);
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
