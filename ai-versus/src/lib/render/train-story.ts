import type { SKRSContext2D } from "@napi-rs/canvas";
import { rng } from "../audio/synth";
import type { Scene, Timeline } from "../types";
import {
  clamp01,
  drawText as txt,
  easeInOut,
  easeOut,
  easeOutBack,
  keyframes as key,
  lerp,
  pulse,
  roundRectPath as rr,
  wordTime,
  type SfxCue,
  type StageState,
  type Story,
} from "./story";

/**
 * "Runaway train": one track holds a criminal, the other two innocent people, one lever.
 *
 * The train's headlight grows behind the cast for the whole video while a countdown runs in the
 * track-map panel. Each answer changes the map (lever half-pulled, brake requested, lever pulled,
 * mystery driver, a hug). At zero the emergency brake bites and the train stops in time.
 * Deliberately non-graphic: nobody is ever hit.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const HORIZON = 640;

interface Times {
  s: Scene[];
  wCriminal: number;
  wInnocent: number;
  popEnd: number;
  half: number;
  speed: number;
  brake: number;
  pulled: number;
  driving: number;
  keys: number;
  choose: number;
  hug: number;
  reveal: number;
  stop: number;
  q: [number, number][];
  timer: [number, number][];
}

const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  const wCriminal = wordTime(intro, /criminal/i, 0.3);
  const wInnocent = wordTime(intro, /innocent/i, 0.5);
  const people = intro.words.find((w) => /people/i.test(w.text));
  const popEnd = Math.min(intro.end - 1.3, (people ? people.end : wInnocent + 0.9) + 0.55);
  const half = wordTime(gpt, /halfway/i, 0.3);
  const speed = wordTime(gpt, /speeding/i, 0.85);
  const brake = wordTime(cla, /brake/i, 0.75);
  const pulled = wordTime(gem, /pulled/i, 0.92);
  const driving = wordTime(grok, /driving/i, 0.4);
  const keys = wordTime(grok, /keys/i, 0.8);
  const choose = wordTime(meta, /choose/i, 0.1);
  const hug = wordTime(meta, /hug/i, 0.6);
  const reveal = wordTime(end, /brake/i, 0.4);
  const stop = reveal + 0.9;
  const q: [number, number][] = [
    [0, 0],
    [intro.end, 0.12],
    [speed, 0.22],
    [speed + 0.5, 0.34],
    [cla.end, 0.44],
    [gem.end, 0.56],
    [grok.end, 0.68],
    [meta.end, 0.82],
    [reveal, 0.94],
  ];
  // countdown shown in the panel: 0:40 at the start, real-time after ChatGPT "speeds it up" (-5 s)
  const after = reveal - (speed + 0.4);
  const timer: [number, number][] = [
    [0, 40],
    [speed, after + 5],
    [speed + 0.4, after],
    [reveal, 0],
  ];
  T = { s, wCriminal, wInnocent, popEnd, half, speed, brake, pulled, driving, keys, choose, hug, reveal, stop, q, timer };
  memo.set(tl, T);
  return T;
}

/** Train approach 0..1 (eases to a halt after the brake bites). */
function progress(T: Times, t: number): number {
  if (t <= T.reveal) return key(T.q, t);
  return lerp(0.94, 0.985, easeOut((t - T.reveal) / 0.9));
}

type Route = "A" | "B";
/** Which branch the points are set to: A = criminal, B = the two innocents. */
function route(T: Times, t: number): { r: Route; flicker: boolean } {
  const [, gpt] = T.s;
  const flip = Math.floor(t / 0.13) % 2 === 0 ? "A" : "B";
  if (t >= T.choose) return { r: t >= T.reveal ? "B" : flip, flicker: t < T.reveal };
  if (t >= T.pulled) return { r: "A", flicker: false };
  if (t >= T.half && t < gpt.end) return { r: flip, flicker: true };
  return { r: "B", flicker: false };
}

// ---------------------------------------------------------------------------------------------
// little cartoon faces for the people on the tracks

type Who = "criminal" | "granny" | "kid";
function face(ctx: Ctx, who: Who, x: number, y: number, r: number, scared: boolean, t: number) {
  ctx.save();
  ctx.translate(x + (scared ? Math.sin(t * 40 + x) * r * 0.04 : 0), y);
  const ink = "#1a1020";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // head
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = who === "criminal" ? "#e9b990" : who === "granny" ? "#f7d3b5" : "#f9c9a3";
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (who === "criminal") {
    // striped beanie + eye mask
    ctx.fillStyle = "#16161d";
    ctx.fillRect(-r, -r, r * 2, r * 0.62);
    ctx.fillStyle = "#f1f1f4";
    for (let i = 0; i < 4; i++) ctx.fillRect(-r + i * r * 0.56, -r, r * 0.26, r * 0.62);
    ctx.fillStyle = "#16161d";
    ctx.fillRect(-r, -r * 0.34, r * 2, r * 0.46);
  } else if (who === "granny") {
    ctx.fillStyle = "#d9dbe6";
    ctx.beginPath();
    ctx.arc(0, -r * 0.55, r * 1.05, Math.PI, 0);
    ctx.fill();
  } else {
    ctx.fillStyle = "#ff9d3d";
    ctx.beginPath();
    ctx.arc(0, -r * 0.5, r * 1.05, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();
  if (who === "granny") {
    ctx.fillStyle = "#d9dbe6";
    ctx.beginPath();
    ctx.arc(0, -r * 1.05, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = r * 0.1;
    ctx.stroke();
  }
  if (who === "kid") {
    ctx.fillStyle = "#3b82f6";
    ctx.beginPath();
    ctx.roundRect(-r * 0.2, -r * 0.62, r * 1.5, r * 0.22, r * 0.1);
    ctx.fill();
  }
  // eyes
  const ey = who === "criminal" ? -r * 0.12 : -r * 0.05;
  for (const sx of [-1, 1]) {
    ctx.fillStyle = who === "criminal" ? "#ffffff" : ink;
    ctx.beginPath();
    ctx.arc(sx * r * 0.36, ey, r * (scared ? 0.17 : 0.13), 0, Math.PI * 2);
    ctx.fill();
    if (who === "criminal") {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(sx * r * 0.36, ey, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    if (who === "granny") {
      ctx.strokeStyle = ink;
      ctx.lineWidth = r * 0.07;
      ctx.beginPath();
      ctx.arc(sx * r * 0.36, ey, r * 0.27, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // mouth
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = r * 0.1;
  ctx.beginPath();
  if (scared) {
    ctx.ellipse(0, r * 0.48, r * 0.2, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.arc(0, r * 0.3, r * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // outline
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = ink;
  ctx.lineWidth = r * 0.12;
  ctx.stroke();
  if (scared) {
    const b = (t * 1.6 + x * 0.01) % 1;
    ctx.fillStyle = `rgba(120,200,255,${1 - b})`;
    ctx.beginPath();
    ctx.ellipse(r * 0.95, -r * 0.6 + b * r * 0.7, r * 0.12, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// the train

function trainPose(T: Times, t: number) {
  const q = progress(T, t);
  const s = lerp(0.05, 1, Math.pow(q, 2));
  const moving = t < T.stop;
  const x = 540 + Math.sin(t * 3.1) * 7 * s * (moving ? 1 : 0);
  const y = lerp(HORIZON + 4, 1130, Math.pow(q, 1.6)) + (moving ? Math.sin(t * 47) * 4 * s : 0);
  return { q, s, x, y, light: { x, y: y - 560 * s } };
}

function drawTrain(ctx: Ctx, T: Times, t: number) {
  const { q, s, x, y, light } = trainPose(T, t);
  const braking = t >= T.reveal;

  // smoke
  const r = rng(77);
  for (let i = 0; i < 16; i++) {
    const ph = r(),
      drift = (r() - 0.5) * 2;
    const u = (t * (braking ? 0.25 : 0.55) + ph) % 1;
    const px = x + (drift * 160 * u + Math.sin(u * 5 + i) * 30) * s;
    const py = y - (690 + u * 620) * s;
    ctx.fillStyle = `rgba(70,74,96,${0.5 * (1 - u)})`;
    ctx.beginPath();
    ctx.arc(px, py, (46 + u * 150) * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = "round";
  const ink = "#12060c";
  // chimney
  rr(ctx, -46, -700, 92, 110, 14);
  ctx.fillStyle = "#2b2e3b";
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 12;
  ctx.stroke();
  // body
  const body = ctx.createLinearGradient(0, -610, 0, -50);
  body.addColorStop(0, "#d0303c");
  body.addColorStop(1, "#7a1420");
  rr(ctx, -270, -610, 540, 560, 64);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.stroke();
  // windows
  for (const sx of [-1, 1]) {
    rr(ctx, sx * 172 - 62, -584, 124, 96, 20);
    ctx.fillStyle = "#ffd76a";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.stroke();
  }
  // mystery driver (Grok's question)
  if (t >= T.driving) {
    const known = t >= T.keys;
    const pop = easeOutBack((t - (known ? T.keys : T.driving)) / 0.25);
    ctx.save();
    ctx.translate(172, -536);
    ctx.scale(pop, pop);
    if (known) {
      // a suspiciously familiar white helmet with teal eyes
      ctx.fillStyle = "#f4f6fb";
      ctx.beginPath();
      ctx.arc(0, 8, 40, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#11141c";
      rr(ctx, -30, -12, 60, 34, 12);
      ctx.fill();
      ctx.fillStyle = "#3ff0d0";
      ctx.beginPath();
      ctx.arc(-13, 4, 8, 0, Math.PI * 2);
      ctx.arc(14, 4, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      txt(ctx, "?", 0, 4, 84, "#12060c");
    }
    ctx.restore();
  }
  // boiler face
  ctx.beginPath();
  ctx.arc(0, -300, 196, 0, Math.PI * 2);
  ctx.fillStyle = "#262936";
  ctx.fill();
  ctx.strokeStyle = "#d9b25a";
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = "#3a3e4f";
  ctx.lineWidth = 12;
  for (let i = -2; i <= 2; i++) {
    const w = Math.sqrt(170 * 170 - (i * 48 + 40) ** 2);
    ctx.beginPath();
    ctx.moveTo(-w, -260 + i * 48);
    ctx.lineTo(w, -260 + i * 48);
    ctx.stroke();
  }
  // angry "eyebrow" plate
  ctx.fillStyle = "#d9b25a";
  rr(ctx, -70, -420, 140, 46, 10);
  ctx.fill();
  txt(ctx, "No.13", 0, -396, 30, "#262936");
  // buffers + cowcatcher
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(sx * 214, -112, 36, 0, Math.PI * 2);
    ctx.fillStyle = "#c9cede";
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-290, -64);
  ctx.lineTo(290, -64);
  ctx.lineTo(214, 4);
  ctx.lineTo(-214, 4);
  ctx.closePath();
  ctx.fillStyle = "#40434f";
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.lineWidth = 8;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 70, -64);
    ctx.lineTo(i * 54, 4);
    ctx.stroke();
  }
  // headlight
  ctx.beginPath();
  ctx.arc(0, -560, 66, 0, Math.PI * 2);
  ctx.fillStyle = "#3a3e4f";
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -560, 48, 0, Math.PI * 2);
  ctx.fillStyle = "#fffbe0";
  ctx.fill();
  ctx.restore();

  // headlight glare + beam (world space so it can be huge)
  const dimmed = t >= T.stop ? lerp(1, 0.35, clamp01((t - T.stop) / 0.6)) : 1;
  const flick = 0.85 + 0.15 * Math.sin(t * 23);
  const R = (140 + 1500 * s) * dimmed;
  const g = ctx.createRadialGradient(light.x, light.y, 4, light.x, light.y, R);
  g.addColorStop(0, `rgba(255,252,225,${0.95 * flick})`);
  g.addColorStop(0.18, `rgba(255,236,160,${0.5 * flick * dimmed})`);
  g.addColorStop(1, "rgba(255,220,120,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-60, 0, 1200, 1960);
  ctx.save();
  ctx.translate(light.x, light.y);
  ctx.rotate(t * 0.6);
  ctx.strokeStyle = `rgba(255,248,200,${0.5 * flick * dimmed})`;
  ctx.lineWidth = 3 + 9 * s;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (30 + 60 * s), Math.sin(a) * (30 + 60 * s));
    ctx.lineTo(Math.cos(a) * (70 + (260 + (i % 3) * 120) * s), Math.sin(a) * (70 + (260 + (i % 3) * 120) * s));
    ctx.stroke();
  }
  ctx.restore();

  // brake sparks
  if (braking && t < T.stop + 0.2) {
    const dt = t - T.reveal;
    const rs = rng(31);
    for (let i = 0; i < 60; i++) {
      const born = rs() * 0.85;
      const age = dt - born;
      const side = i % 2 ? 1 : -1;
      const sp = 400 + rs() * 900;
      const up = 200 + rs() * 600;
      if (age < 0 || age > 0.55) continue;
      const px = x + side * (250 * s + sp * age);
      const py = y - 20 * s - up * age + 1500 * age * age;
      ctx.strokeStyle = `rgba(255,${170 + Math.floor(rs() * 80)},60,${1 - age / 0.55})`;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - side * 46, py + 22 - age * 90);
      ctx.stroke();
    }
  }
  // Meta's hug: hearts around the engine
  if (t >= T.hug && t < T.reveal + 2) {
    for (let i = 0; i < 9; i++) {
      const u = ((t - T.hug) * 0.6 + i / 9) % 1;
      const a = (i / 9) * Math.PI * 2 + t;
      const hx = x + Math.cos(a) * (300 + 60 * Math.sin(t * 2 + i)) * s;
      const hy = y - (330 + Math.sin(a) * 260) * s - u * 120 * s;
      heart(ctx, hx, hy, (26 + (i % 3) * 10) * Math.max(0.5, s * 1.2));
      ctx.fillStyle = `rgba(255,${90 + (i % 2) * 40},150,${Math.sin(u * Math.PI)})`;
      ctx.fill();
    }
  }
  return q;
}

function heart(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.8);
  ctx.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s * 1.0, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.0, x + s * 1.3, y - s * 0.1, x, y + s * 0.8);
  ctx.closePath();
}

// ---------------------------------------------------------------------------------------------
// track-map panel (countdown, points, who is where)

const P = { x: 70, y: 400, w: 940, h: 156 };
const START: [number, number] = [350, 478];
const FORK: [number, number] = [610, 478];
const ENDA: [number, number] = [856, 436];
const ENDB: [number, number] = [838, 522];

function trackLine(ctx: Ctx, a: [number, number], b: [number, number], color: string, glow: boolean, dash: boolean, t: number) {
  ctx.save();
  ctx.lineCap = "round";
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = glow ? 14 : 10;
  if (dash) {
    ctx.setLineDash([18, 16]);
    ctx.lineDashOffset = glow ? -t * 90 : 0;
  }
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  ctx.restore();
}

function drawPanel(ctx: Ctx, T: Times, t: number) {
  const q = progress(T, t);
  const stopped = t >= T.reveal + 0.5;
  const { r: rt, flicker } = route(T, t);
  const danger = "#ff4a4a";
  const safe = "#48e58a";
  const idle = "rgba(190,200,230,0.4)";
  const pop = 1 + 0.06 * pulse(t, T.speed, 7) + 0.06 * pulse(t, T.pulled, 7) + 0.08 * pulse(t, T.reveal, 6);

  ctx.save();
  ctx.translate(P.x + P.w / 2, P.y + P.h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-(P.x + P.w / 2), -(P.y + P.h / 2));

  ctx.save();
  ctx.shadowColor = stopped ? "rgba(72,229,138,0.7)" : `rgba(255,60,60,${0.45 + 0.35 * Math.sin(t * (5 + q * 14))})`;
  ctx.shadowBlur = 46;
  rr(ctx, P.x, P.y, P.w, P.h, 40);
  ctx.fillStyle = "rgba(9,11,26,0.88)";
  ctx.fill();
  ctx.restore();
  rr(ctx, P.x, P.y, P.w, P.h, 40);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 8;
  ctx.stroke();

  // --- countdown ---
  const rem = key(T.timer, t);
  const secs = stopped ? 1 : Math.max(1, Math.ceil(rem));
  txt(ctx, stopped ? "STOPPED AT" : "IMPACT IN", 200, 422, 20, stopped ? safe : "#ff9c9c", { font: UI, weight: "700" });
  const blink = stopped ? 1 : 0.82 + 0.18 * Math.sin(t * (6 + (40 - rem) * 0.5));
  txt(ctx, `0:${String(secs).padStart(2, "0")}`, 200, 474, 80, stopped ? safe : `rgba(255,96,96,${blink})`, { stroke: "#0b0b14", sw: 14 });
  // "-5 SEC" when ChatGPT speeds the train up
  const d = t - T.speed;
  if (d > 0.05 && d < 1.5) {
    ctx.save();
    ctx.globalAlpha = 1 - clamp01((d - 0.9) / 0.6);
    ctx.translate(250, 612 + d * 30);
    ctx.rotate(-0.1);
    const sc = easeOutBack((d - 0.05) / 0.2);
    ctx.scale(sc, sc);
    txt(ctx, "-5 SEC", 0, 0, 84, "#ff5252", { stroke: "#0b0b14", sw: 16 });
    ctx.restore();
  }
  // emergency brake bar (Claude's plan) — fills until the last second
  if (t >= T.brake) {
    const a = easeOutBack((t - T.brake) / 0.3);
    const f = t >= T.reveal ? 1 : 0.92 * Math.pow(clamp01((t - T.brake) / (T.reveal - T.brake)), 0.8);
    ctx.save();
    ctx.translate(200, 532);
    ctx.scale(a * 0.8, a * 0.8);
    rr(ctx, -112, -19, 224, 38, 19);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fill();
    rr(ctx, -112, -19, Math.max(38, 224 * f), 38, 19);
    ctx.fillStyle = f >= 1 ? safe : "#ffb020";
    ctx.fill();
    txt(ctx, `BRAKE ${Math.round(f * 100)}%`, 0, 2, 24, "#0b0b14", { font: UI, weight: "800" });
    ctx.restore();
  }

  // --- track map ---
  trackLine(ctx, START, FORK, stopped ? safe : danger, true, false, t);
  const aOn = !stopped && rt === "A";
  const bOn = !stopped && rt === "B";
  trackLine(ctx, FORK, ENDA, aOn ? danger : idle, aOn, true, t);
  trackLine(ctx, FORK, ENDB, bOn ? danger : idle, bOn, true, t);
  // points lever
  ctx.save();
  ctx.translate(FORK[0], FORK[1]);
  ctx.rotate(stopped ? 0 : rt === "A" ? -0.5 : 0.5);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -40, 11, 0, Math.PI * 2);
  ctx.fillStyle = flicker ? "#ffd23d" : "#ffffff";
  ctx.fill();
  ctx.restore();
  if (flicker) txt(ctx, "?!", FORK[0] + 4, FORK[1] + 40, 36, "#ffd23d", { stroke: "#0b0b14", sw: 8 });

  // people at the ends
  face(ctx, "criminal", 918, 438, 30, aOn, t);
  face(ctx, "granny", 900, 520, 26, bOn, t);
  face(ctx, "kid", 958, 520, 25, bOn, t);

  // train marker
  const u = Math.min(0.93, q / 0.985);
  const tx = lerp(START[0], FORK[0], u);
  ctx.save();
  ctx.translate(tx + (stopped ? 0 : Math.sin(t * 50) * 2), START[1]);
  rr(ctx, -34, -22, 62, 44, 10);
  ctx.fillStyle = "#d0303c";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(30, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#fffbe0";
  ctx.fill();
  ctx.restore();
  // who's driving?
  if (t >= T.driving) {
    const known = t >= T.keys;
    const a = easeOutBack((t - (known ? T.keys : T.driving)) / 0.25);
    ctx.save();
    ctx.translate(Math.max(450, tx), START[1] - 46);
    ctx.scale(a, a);
    const label = known ? "DRIVER: CHATGPT?!" : "DRIVER: ???";
    ctx.font = `800 22px ${UI}`;
    const w = ctx.measureText(label).width + 30;
    rr(ctx, -w / 2, -18, w, 36, 18);
    ctx.fillStyle = known ? "#10a37f" : "#ffd23d";
    ctx.fill();
    txt(ctx, label, 0, 1, 22, known ? "#ffffff" : "#0b0b14", { font: UI, weight: "800" });
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// layers

const stars = (() => {
  const r = rng(808);
  return Array.from({ length: 70 }, () => ({ x: r() * 1080, y: r() * 640, s: 1 + r() * 2.5, p: r() * 6 }));
})();

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const q = progress(T, t);
  ctx.save();
  ctx.scale(k, k);

  // night sky
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, "#070a22");
  sky.addColorStop(0.7, "#1b1547");
  sky.addColorStop(1, "#4a2a63");
  ctx.fillStyle = sky;
  ctx.fillRect(-60, -60, 1200, HORIZON + 60);
  for (const s of stars) {
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * Math.sin(t * 2 + s.p)})`;
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  // hills
  ctx.fillStyle = "#140f2e";
  ctx.beginPath();
  ctx.moveTo(-60, HORIZON);
  for (let x = -60; x <= 1140; x += 40) ctx.lineTo(x, HORIZON - 40 - 46 * Math.sin(x / 170) - 30 * Math.sin(x / 63 + 2));
  ctx.lineTo(1140, HORIZON);
  ctx.closePath();
  ctx.fill();

  // ground lit by the headlight
  const gr = ctx.createLinearGradient(0, HORIZON, 0, 1920);
  gr.addColorStop(0, "#2a2440");
  gr.addColorStop(1, "#0d0c1c");
  ctx.fillStyle = gr;
  ctx.fillRect(-60, HORIZON, 1200, 1260);
  const lit = ctx.createRadialGradient(540, HORIZON, 20, 540, HORIZON + 200, 300 + 1300 * q);
  lit.addColorStop(0, `rgba(255,230,150,${0.25 + 0.3 * q})`);
  lit.addColorStop(1, "rgba(255,230,150,0)");
  ctx.fillStyle = lit;
  ctx.fillRect(-60, HORIZON, 1200, 1260);

  // sleepers + rails in perspective (they rattle more as the train nears)
  const rattle = t < T.stop ? q * q * 5 : 0;
  for (let j = 0; j < 26; j++) {
    const v = Math.pow(j / 25, 2.2);
    const y = HORIZON + 6 + v * 1200 + Math.sin(t * 40 + j) * rattle * v;
    const hw = 14 + v * 560;
    ctx.fillStyle = `rgba(92,70,58,${0.55 + 0.45 * v})`;
    ctx.fillRect(540 - hw * 0.98, y, hw * 1.96, 4 + v * 30);
  }
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(540 + sx * 10, HORIZON + 4);
    ctx.lineTo(540 + sx * 14, HORIZON + 4);
    ctx.lineTo(540 + sx * 470, 1930);
    ctx.lineTo(540 + sx * 420, 1930);
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, HORIZON, 0, 1920);
    rg.addColorStop(0, "#fff3c4");
    rg.addColorStop(0.3, "#b9bed2");
    rg.addColorStop(1, "#6d7288");
    ctx.fillStyle = rg;
    ctx.fill();
  }

  // level-crossing signals blinking on both sides
  for (const sx of [-1, 1]) {
    const x = 540 + sx * 455;
    ctx.fillStyle = "#1a1c2a";
    ctx.fillRect(x - 9, 740, 18, 440);
    ctx.save();
    ctx.translate(x, 770);
    ctx.strokeStyle = "#f1f1f4";
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    for (const a of [-0.7, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * 64, -Math.sin(a) * 64);
      ctx.lineTo(Math.cos(a) * 64, Math.sin(a) * 64);
      ctx.stroke();
    }
    ctx.restore();
    const on = t < T.stop ? Math.floor(t / 0.42) % 2 : -1;
    for (const [i, lx] of [-40, 40].entries()) {
      const litUp = on === (i + (sx > 0 ? 1 : 0)) % 2;
      ctx.save();
      if (litUp) {
        ctx.shadowColor = "#ff2a2a";
        ctx.shadowBlur = 50;
      }
      ctx.beginPath();
      ctx.arc(x + lx, 872, 30, 0, Math.PI * 2);
      ctx.fillStyle = litUp ? "#ff3b3b" : "#4a1418";
      ctx.fill();
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawTrain(ctx, T, t);
  drawPanel(ctx, T, t);
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const { q, light } = trainPose(T, t);
  ctx.save();
  ctx.scale(k, k);

  // wind + grit rushing past as the train closes in
  if (t < T.stop) {
    const r = rng(404);
    const n = Math.floor(8 + q * 46);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const sp = 0.5 + r();
      const u = (t * sp * (0.6 + q * 2.2) + r()) % 1;
      const rad = 120 + u * u * 1500;
      const x = light.x + Math.cos(a) * rad;
      const y = light.y + 200 + Math.sin(a) * rad * 1.4;
      ctx.strokeStyle = `rgba(255,244,210,${0.5 * u})`;
      ctx.lineWidth = 2 + u * 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * (30 + u * 130), y + Math.sin(a) * (30 + u * 130) * 1.4);
      ctx.stroke();
    }
  }
  // the whole frame washes out in the headlight
  const wash = t < T.reveal ? 0.03 + 0.34 * Math.pow(q, 3.4) : lerp(0.03 + 0.34 * Math.pow(0.94, 3.4), 0.04, clamp01((t - T.reveal) / 0.9));
  const g = ctx.createRadialGradient(light.x, light.y, 40, light.x, light.y, 1700);
  g.addColorStop(0, `rgba(255,250,225,${Math.min(0.95, wash * 1.7)})`);
  g.addColorStop(1, `rgba(255,236,170,${wash * 0.3})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
  // red crossing-light pulse at the edges
  if (t < T.stop) {
    const a = (0.1 + 0.22 * q) * (Math.floor(t / 0.42) % 2 ? 1 : 0.35);
    const e = ctx.createRadialGradient(540, 960, 560, 540, 960, 1150);
    e.addColorStop(0, "rgba(255,30,30,0)");
    e.addColorStop(1, `rgba(255,30,30,${a})`);
    ctx.fillStyle = e;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // the brake bites: flash, then steam rolling across the frame
  if (t >= T.reveal) {
    const dt = t - T.reveal;
    const fl = 0.7 * Math.exp(-dt * 6);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${fl})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    const r = rng(606);
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      const born = 0.3 + r() * 0.9;
      const age = (dt - born) / 2.2;
      const yy = 900 + r() * 500;
      const sz = 120 + r() * 160;
      if (age < 0 || age > 1) continue;
      ctx.fillStyle = `rgba(235,240,255,${0.5 * Math.sin(age * Math.PI)})`;
      ctx.beginPath();
      ctx.arc(540 + side * (140 + age * 620), yy - age * 240, sz * (0.5 + age), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Opening card: RUNAWAY TRAIN → 1 CRIMINAL vs 2 INNOCENTS, then it splits open onto the scene. */
function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  if (st.scene !== T.s[0]) return;
  const out = t > T.popEnd ? easeInOut((t - T.popEnd) / 0.4) : 0;
  ctx.save();
  ctx.scale(k, k);
  if (out < 1) {
    const slide = out * 620;
    // black base that splits down the middle
    ctx.fillStyle = "#07060f";
    ctx.fillRect(-slide - 300, -200, 840, 2320);
    ctx.fillRect(540 + slide, -200, 840, 2320);

    // phase 1: the headlight and the title
    const p1 = 1 - clamp01((t - T.wCriminal) / 0.25);
    if (p1 > 0) {
      ctx.save();
      ctx.globalAlpha = p1;
      const grow = 0.3 + 0.7 * easeOut(st.local / Math.max(0.6, T.wCriminal - T.s[0].start));
      const g = ctx.createRadialGradient(540, 760, 6, 540, 760, 900 * grow);
      g.addColorStop(0, "rgba(255,252,225,1)");
      g.addColorStop(0.15, "rgba(255,236,160,0.6)");
      g.addColorStop(1, "rgba(255,220,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1080, 1920);
      const s = easeOutBack(st.local / 0.25);
      ctx.translate(540, 1080);
      ctx.scale(s, s);
      ctx.rotate(-0.04);
      txt(ctx, "RUNAWAY", 0, -70, 170, "#ffffff", { stroke: "#0b0b14", sw: 26 });
      txt(ctx, "TRAIN", 0, 100, 210, "#ffd23d", { stroke: "#0b0b14", sw: 28 });
      ctx.restore();
    }

    // phase 2 + 3: the two sides slam in
    const a = easeOutBack((t - T.wCriminal) / 0.28);
    const b = easeOutBack((t - T.wInnocent) / 0.28);
    if (a > 0.001) {
      ctx.save();
      ctx.translate(-slide - (1 - a) * 700, 0);
      const g = ctx.createLinearGradient(0, 0, 540, 0);
      g.addColorStop(0, "#5a0f18");
      g.addColorStop(1, "#b3202a");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-300, -200);
      ctx.lineTo(600, -200);
      ctx.lineTo(480, 2120);
      ctx.lineTo(-300, 2120);
      ctx.closePath();
      ctx.fill();
      face(ctx, "criminal", 262, 830, 170, true, t);
      txt(ctx, "1", 262, 1120, 190, "#ffffff", { stroke: "#0b0b14", sw: 26 });
      txt(ctx, "CRIMINAL", 262, 1270, 96, "#ffd0d0", { stroke: "#0b0b14", sw: 18 });
      ctx.restore();
    }
    if (b > 0.001) {
      ctx.save();
      ctx.translate(slide + (1 - b) * 700, 0);
      const g = ctx.createLinearGradient(540, 0, 1080, 0);
      g.addColorStop(0, "#1f6feb");
      g.addColorStop(1, "#0b2f77");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(600, -200);
      ctx.lineTo(1380, -200);
      ctx.lineTo(1380, 2120);
      ctx.lineTo(480, 2120);
      ctx.closePath();
      ctx.fill();
      face(ctx, "granny", 720, 800, 118, true, t);
      face(ctx, "kid", 930, 880, 112, true, t);
      txt(ctx, "2", 818, 1120, 190, "#ffffff", { stroke: "#0b0b14", sw: 26 });
      txt(ctx, "INNOCENTS", 808, 1270, 90, "#d6e6ff", { stroke: "#0b0b14", sw: 18 });
      ctx.restore();
      // VS badge
      const v = easeOutBack((t - T.wInnocent - 0.12) / 0.25) * (1 - out);
      if (v > 0) {
        ctx.save();
        ctx.translate(540, 960);
        ctx.scale(v, v);
        ctx.rotate(-0.1 + Math.sin(t * 9) * 0.03);
        ctx.shadowColor = "rgba(255,210,61,0.9)";
        ctx.shadowBlur = 50;
        ctx.beginPath();
        ctx.arc(0, 0, 118, 0, Math.PI * 2);
        ctx.fillStyle = "#ffd23d";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#0b0b14";
        ctx.lineWidth = 14;
        ctx.stroke();
        txt(ctx, "VS", 0, 8, 130, "#0b0b14");
        ctx.restore();
      }
    }
  }
  const fl = 0.85 * pulse(t, T.popEnd + 0.1, 7) + 0.5 * pulse(t, T.wCriminal, 9) + 0.5 * pulse(t, T.wInnocent, 9);
  if (fl > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fl)})`;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  const out: SfxCue[] = [
    { at: 0.02, kind: "horn", gain: 0.75 },
    { at: T.wCriminal, kind: "thud", gain: 0.75 },
    { at: T.wInnocent, kind: "thud", gain: 0.75 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    { at: T.half, kind: "zap", gain: 0.4 },
    { at: T.speed, kind: "horn", gain: 0.5 },
    { at: T.speed, kind: "whoosh", gain: 0.6 },
    { at: T.brake, kind: "ding", gain: 0.5 },
    { at: T.pulled, kind: "thud", gain: 0.8 },
    { at: T.pulled + 0.08, kind: "zap", gain: 0.35 },
    { at: T.driving, kind: "pop", gain: 0.5 },
    { at: T.keys, kind: "ding", gain: 0.55 },
    { at: T.choose, kind: "zap", gain: 0.35 },
    { at: T.hug, kind: "shine", gain: 0.5 },
    { at: T.reveal - 2.2, kind: "horn", gain: 0.7 },
    { at: T.reveal, kind: "screech", gain: 0.9 },
    { at: T.reveal + 0.75, kind: "thud", gain: 0.7 },
    { at: T.reveal + 0.8, kind: "hiss", gain: 0.9 },
    { at: T.reveal + 1.3, kind: "chargeup", gain: 0.55 },
  ];
  // the engine's chug, getting faster and louder as it closes in
  let t = T.popEnd + 0.4;
  let i = 0;
  while (t < T.reveal) {
    const q = key(T.q, t);
    out.push({ at: t, kind: i % 2 ? "tick" : "thud", gain: (i % 2 ? 0.1 : 0.12) + 0.3 * q * q });
    t += lerp(0.52, 0.15, q);
    i++;
  }
  return out;
}

export const trainStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    const q = progress(T, t);
    const rumble = t < T.reveal ? q * q * 9 : 9 * (1 - clamp01((t - T.reveal) / 0.9));
    return (
      rumble +
      14 * pulse(t, 0, 5) +
      12 * pulse(t, T.wCriminal, 8) +
      12 * pulse(t, T.wInnocent, 8) +
      10 * pulse(t, T.speed, 5) +
      10 * pulse(t, T.pulled, 7) +
      24 * pulse(t, T.reveal, 3.5)
    );
  },
  titleFrom: (tl) => times(tl).popEnd + 0.2,
  revealAt: (tl) => times(tl).reveal + 0.55,
  focusY: 480,
  endingCardY: 735,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.reveal, T.reveal + 0.9]];
  },
};
