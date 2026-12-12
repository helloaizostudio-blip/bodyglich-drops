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
 * "Zombies at the bunker door": the door is giving way, there is room in the safe room for
 * only ONE more. A concrete bunker lit by a flickering bulb, a steel door that dents with each
 * bang, green hands pushing through the gap. HUD: door strength bar + a "SAFE ROOM: 1 SPOT" tag.
 * Twist on "pizza": the "zombie" banging was the pizza delivery guy all along.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const P = { x: 70, y: 400, w: 940, h: 156 };
const FLOOR = 720;

interface Times {
  s: Scene[];
  wZ: number;
  wOne: number;
  popEnd: number;
  nicely: number;
  door: number;
  lock: number;
  chat: number;
  hug: number;
  reveal: number;
}
const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  const wZ = wordTime(intro, /zombie/i, 0.2);
  const oneW = intro.words.find((w) => /^one/i.test(w.text) && w.start > wZ);
  const wOne = oneW ? oneW.start : wordTime(intro, /one/i, 0.6);
  const popEnd = Math.min(1.8, intro.end - 1.2, (oneW ? oneW.end : wOne + 0.4) + 0.7);
  T = {
    s,
    wZ,
    wOne,
    popEnd,
    nicely: wordTime(gpt, /nicely/i, 0.5),
    door: wordTime(cla, /door/i, 0.4),
    lock: wordTime(gem, /lock/i, 0.4),
    chat: wordTime(grok, /chat|group/i, 0.6),
    hug: wordTime(meta, /hug/i, 0.6),
    reveal: wordTime(end, /pizza/i, 0.5),
  };
  memo.set(tl, T);
  return T;
}

const bangs = (T: Times) => {
  const out: number[] = [];
  for (let t = T.popEnd + 0.5; t < T.reveal - 0.3; t += 1.6) out.push(t);
  return out;
};
const bangAmt = (T: Times, t: number) => bangs(T).reduce((a, b) => a + pulse(t, b, 7), 0);

function hand(ctx: Ctx, x: number, y: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = "#7fbf5a";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 5;
  rr(ctx, -70, -22, 90, 44, 18);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    rr(ctx, 14, -24 + i * 12, 42 - Math.abs(i - 1.5) * 6, 11, 5);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const sf = easeInOut((t - T.reveal) / 0.8);
  ctx.save();
  ctx.scale(k, k);
  // concrete wall
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
  g.addColorStop(0, "#2b2f2a");
  g.addColorStop(1, "#454a40");
  ctx.fillStyle = g;
  ctx.fillRect(-60, -60, 1200, FLOOR + 60);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 3;
  for (let y = 40; y < FLOOR; y += 90)
    for (let x = (y / 90) % 2 ? -60 : 0; x < 1120; x += 180) ctx.strokeRect(x, y, 180, 90);
  // steel door (center), dents on each bang
  const b = bangAmt(T, t) * (1 - sf);
  const open = sf;
  ctx.save();
  ctx.translate(540 + Math.sin(t * 50) * 6 * b, 0);
  ctx.fillStyle = "#14160f";
  ctx.fillRect(330, 110, 420, FLOOR - 110);
  // doorway light when opened
  if (open > 0) {
    const lg = ctx.createLinearGradient(0, 110, 0, FLOOR);
    lg.addColorStop(0, `rgba(255,214,140,${0.9 * open})`);
    lg.addColorStop(1, `rgba(255,170,90,${0.6 * open})`);
    ctx.fillStyle = lg;
    ctx.fillRect(330, 110, 420, FLOOR - 110);
  }
  ctx.translate(330, 0);
  ctx.scale(1 - 0.85 * open, 1);
  ctx.fillStyle = "#6c7480";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 8;
  ctx.fillRect(0, 110, 420, FLOOR - 110);
  ctx.strokeRect(0, 110, 420, FLOOR - 110);
  ctx.fillStyle = "#4f5661";
  for (const y of [190, 420]) ctx.fillRect(40, y, 340, 150);
  // rivets
  ctx.fillStyle = "#a7b0bd";
  for (let y = 140; y < FLOOR; y += 70)
    for (const x of [18, 402]) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  // dent cracks
  ctx.strokeStyle = `rgba(0,0,0,${0.3 + 0.5 * b})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(210, 380);
  ctx.lineTo(170, 330);
  ctx.moveTo(210, 380);
  ctx.lineTo(260, 340);
  ctx.moveTo(210, 380);
  ctx.lineTo(220, 450);
  ctx.stroke();
  ctx.restore();
  // green hands reaching around the door edge
  if (sf < 1 && t > T.popEnd) {
    const a = 1 - sf;
    ctx.globalAlpha = a;
    hand(ctx, 330 + Math.sin(t * 3) * 10, 300 + b * 10, 1, Math.PI - 0.2);
    hand(ctx, 750 - Math.sin(t * 2.6) * 10, 380, 1, 0.25);
    hand(ctx, 750 - Math.sin(t * 3.3) * 10, 560, 0.9, -0.15);
    ctx.globalAlpha = 1;
  }
  // flickering bulb
  const fl = sf > 0.5 ? 1 : Math.sin(t * 23) > -0.85 ? 1 : 0.35;
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(180, 0);
  ctx.lineTo(180, 70);
  ctx.stroke();
  const bg = ctx.createRadialGradient(180, 80, 5, 180, 80, 500);
  bg.addColorStop(0, `rgba(255,240,180,${0.45 * fl})`);
  bg.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = bg;
  ctx.fillRect(-60, -60, 1200, 900);
  ctx.fillStyle = fl > 0.5 ? "#fff3b8" : "#6b6650";
  ctx.beginPath();
  ctx.arc(180, 84, 18, 0, Math.PI * 2);
  ctx.fill();
  // floor
  const f = ctx.createLinearGradient(0, FLOOR, 0, 1920);
  f.addColorStop(0, "#3a3d36");
  f.addColorStop(1, "#151612");
  ctx.fillStyle = f;
  ctx.fillRect(-60, FLOOR, 1200, 1300);
  drawHud(ctx, T, t);
  ctx.restore();
}

function drawHud(ctx: Ctx, T: Times, t: number) {
  const enter = easeOutBack((t - T.popEnd - 0.15) / 0.45);
  if (enter <= 0) return;
  const done = t >= T.reveal;
  ctx.save();
  ctx.translate(540, P.y + P.h / 2);
  ctx.scale(enter, enter);
  ctx.translate(-540, -(P.y + P.h / 2));
  rr(ctx, P.x, P.y, P.w, P.h, 26);
  ctx.fillStyle = "rgba(12,14,10,0.88)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = done ? "#3ddc84" : "#7fbf5a";
  ctx.stroke();
  txt(ctx, done ? "DOOR: IT'S PIZZA" : "DOOR HOLDS", 110, P.y + 42, 40, done ? "#3ddc84" : "#ffffff", { align: "left", stroke: "#0b0b14", sw: 8 });
  // strength bar drops with each bang
  const hits = bangs(T).filter((b) => b <= t).length;
  const total = Math.max(1, bangs(T).length);
  const hp = done ? 1 : Math.max(0.06, 1 - (hits / total) * 0.94);
  rr(ctx, 110, P.y + 78, 500, 46, 14);
  ctx.fillStyle = "#1f221b";
  ctx.fill();
  rr(ctx, 110, P.y + 78, 500 * hp, 46, 14);
  ctx.fillStyle = done ? "#3ddc84" : hp < 0.3 && Math.sin(t * 16) > 0 ? "#ff3b3b" : hp < 0.5 ? "#ffb02e" : "#7fbf5a";
  ctx.fill();
  txt(ctx, `${Math.round(hp * 100)}%`, 360, P.y + 103, 34, "#ffffff", { stroke: "#0b0b14", sw: 7 });
  // safe room tag
  let tag = "SAFE ROOM: 1 SPOT";
  let col = "#ffd23d";
  if (done) {
    tag = "TIP: 20%";
    col = "#3ddc84";
  } else if (t >= T.lock && t < T.s[3].end + 0.6) {
    tag = "TAKEN BY GEMINI";
    col = "#ff7ad9";
  }
  rr(ctx, 650, P.y + 34, 320, 90, 18);
  ctx.fillStyle = "#0b0b14";
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.font = "40px Lilita";
  const w = ctx.measureText(tag).width;
  txt(ctx, tag, 810, P.y + 81, w > 290 ? (40 * 290) / w : 40, col, { stroke: "#0b0b14", sw: 7 });
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  if (t < T.reveal && t > T.popEnd) {
    const v = ctx.createRadialGradient(540, 960, 560, 540, 960, 1150);
    v.addColorStop(0, "rgba(60,120,40,0)");
    v.addColorStop(1, `rgba(60,120,40,${0.2 + 0.25 * bangAmt(T, t)})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // dust from bangs
  for (const b of bangs(T)) {
    const u = (t - b) / 0.9;
    if (u < 0 || u > 1) continue;
    const r = rng(Math.floor(b * 100));
    ctx.fillStyle = `rgba(200,200,180,${0.5 * (1 - u)})`;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(380 + r() * 320, 200 + r() * 400 + u * 120, 5 + r() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (t >= T.hug - 1 && t < T.hug + 1.6) {
    const r = rng(77);
    ctx.fillStyle = "#ff5fa2";
    for (let i = 0; i < 12; i++) {
      const u = (t - T.hug + 1 - r() * 0.6) / 1.6;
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
    const f = 0.6 * Math.exp(-(t - T.reveal) * 5);
    if (f > 0.01) {
      ctx.fillStyle = `rgba(255,236,190,${f})`;
      ctx.fillRect(0, 0, 1080, 1920);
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

function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const [intro, gpt, , gem, grok] = T.s;
  if (st.scene === intro) {
    const o = t > T.popEnd ? easeInOut((t - T.popEnd) / 0.4) : 0;
    if (o < 1) {
      const slide = o * 620;
      ctx.fillStyle = "#0b0d09";
      ctx.fillRect(-slide - 300, -200, 840, 2320);
      ctx.fillRect(540 + slide, -200, 840, 2320);
      ctx.save();
      ctx.translate(0, -slide * 2);
      const z = easeOutBack(st.local / 0.3);
      if (z > 0) {
        ctx.save();
        ctx.translate(540, 760);
        ctx.scale(z, z);
        hand(ctx, -120, 0, 2.4, Math.PI - 0.3 + Math.sin(t * 4) * 0.1);
        hand(ctx, 120, 60, 2.4, 0.3 - Math.sin(t * 4) * 0.1);
        txt(ctx, "ZOMBIES", 0, 330, 160, "#7fbf5a", { stroke: "#0b0b14", sw: 26 });
        ctx.restore();
      }
      const one = easeOutBack((t - T.wOne) / 0.3);
      if (one > 0) {
        ctx.save();
        ctx.translate(540, 1330);
        ctx.scale(one, one);
        ctx.rotate(-0.06);
        rr(ctx, -360, -90, 720, 180, 30);
        ctx.fillStyle = "#ffd23d";
        ctx.fill();
        ctx.strokeStyle = "#0b0b14";
        ctx.lineWidth = 12;
        ctx.stroke();
        txt(ctx, "1 SPOT LEFT", 0, 8, 110, "#0b0b14");
        ctx.restore();
      }
      ctx.restore();
    }
    const fl = 0.85 * pulse(t, T.popEnd + 0.1, 7) + 0.5 * (pulse(t, T.wZ, 9) + pulse(t, T.wOne, 9));
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fl)})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  if (st.scene === gpt)
    card(ctx, T.nicely, gpt.end, t, -0.05, () => {
      rr(ctx, -240, -100, 480, 200, 26);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 6;
      ctx.stroke();
      txt(ctx, "DEAR ZOMBIES,", 0, -40, 48, "#10a37f");
      txt(ctx, "please be nice :)", 0, 30, 40, "#0b0b14", { font: UI, weight: "bold" });
    });
  if (st.scene === gem)
    card(ctx, T.lock, gem.end, t, 0.05, () => {
      rr(ctx, -230, -90, 460, 180, 26);
      ctx.fillStyle = "#2a1235";
      ctx.fill();
      ctx.strokeStyle = "#ff7ad9";
      ctx.lineWidth = 8;
      ctx.stroke();
      txt(ctx, "VIP ONLY", 0, 8, 70, "#ff7ad9", { stroke: "#0b0b14", sw: 12 });
    });
  if (st.scene === grok)
    card(ctx, T.chat, grok.end, t, -0.04, () => {
      rr(ctx, -250, -100, 500, 200, 26);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 6;
      ctx.stroke();
      txt(ctx, "ZOMBIE GROUP CHAT", 0, -50, 40, "#0b0b14");
      txt(ctx, "\"brainsss?\"", 0, 10, 40, "#5a8f3c", { font: UI, weight: "bold" });
      txt(ctx, "Grok was added", 0, 62, 30, "#777", { font: UI, weight: "bold" });
    });
  // reveal: pizza box
  if (t >= T.reveal) {
    const s = easeOutBack((t - T.reveal - 0.3) / 0.4);
    if (s > 0) {
      ctx.save();
      ctx.translate(540, 1500);
      ctx.scale(s, s);
      ctx.rotate(-0.05);
      ctx.fillStyle = "#d9a86c";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 8;
      ctx.fillRect(-230, -60, 460, 120);
      ctx.strokeRect(-230, -60, 460, 120);
      txt(ctx, "PIZZA!", 0, 6, 80, "#c4161c", { stroke: "#ffffff", sw: 10 });
      ctx.restore();
    }
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  return [
    { at: 0.05, kind: "hiss", gain: 0.5 },
    { at: T.wZ, kind: "thud", gain: 0.8 },
    { at: T.wOne, kind: "thud", gain: 0.8 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    ...bangs(T).map((b) => ({ at: b, kind: "thud" as const, gain: 0.55 })),
    { at: T.nicely, kind: "pop", gain: 0.5 },
    { at: T.door, kind: "thud", gain: 0.5 },
    { at: T.lock, kind: "ding", gain: 0.5 },
    { at: T.chat, kind: "pop", gain: 0.5 },
    { at: T.hug, kind: "shine", gain: 0.5 },
    { at: T.reveal, kind: "ding", gain: 0.8 },
    { at: T.reveal + 0.3, kind: "pop", gain: 0.7 },
  ];
}

export const zombieStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    return (t < T.reveal ? 10 * bangAmt(T, t) : 0) + 14 * pulse(t, 0, 5) + 12 * (pulse(t, T.wZ, 8) + pulse(t, T.wOne, 8));
  },
  titleFrom: (tl) => times(tl).popEnd + 0.2,
  revealAt: (tl) => times(tl).reveal + 0.6,
  focusY: 478,
  endingCardY: 735,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.reveal - 1.2, T.reveal + 0.2]];
  },
};
