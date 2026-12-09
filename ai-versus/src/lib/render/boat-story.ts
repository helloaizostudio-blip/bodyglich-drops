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
 * "Sinking ship": five AIs, one lifeboat, four seats.
 *
 * A storm at night: the deck lists further, lightning flashes, rain lashes down and the sea
 * climbs over the deck while the HUD counts down to the ship going under. Each answer changes the
 * HUD (ChatGPT drills a "drain" hole, Claude offers to stay, Gemini books all four seats, Grok's
 * manual, Meta won't let go). At the end Claude reads the label: capacity is four HUMANS, and AIs
 * weigh nothing, so everyone fits. The storm clears into a sunrise. Nobody is ever hurt.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const P = { x: 70, y: 400, w: 940, h: 156 };
const HORIZON = 610;
const RAIL = 700;

interface Times {
  s: Scene[];
  wAIs: number;
  wSeats: number;
  popEnd: number;
  hole: number;
  wetter: number;
  behind: number;
  radio: number;
  fill: number[];
  manual: number;
  step2: number;
  together: number;
  label: number;
  reveal: number;
  water: [number, number][];
}

const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  const wAIs = wordTime(intro, /AIs/i, 0.35);
  const seatsWord = intro.words.find((w) => /seats/i.test(w.text));
  const wSeats = seatsWord ? seatsWord.start : wordTime(intro, /seats/i, 0.6);
  const popEnd = Math.min(intro.end - 1.2, (seatsWord ? seatsWord.end : wSeats + 0.6) + 0.6);
  const hole = wordTime(gpt, /hole/i, 0.35);
  const wetter = wordTime(gpt, /wetter/i, 0.9);
  const behind = wordTime(cla, /behind/i, 0.2);
  const radio = wordTime(cla, /radio/i, 0.75);
  const fill = [wordTime(gem, /^me,?$/i, 0.3), wordTime(gem, /hair/i, 0.42), wordTime(gem, /outfit/i, 0.55), wordTime(gem, /attitude/i, 0.68)];
  const manual = wordTime(grok, /manual/i, 0.3);
  const step2 = wordTime(grok, /underwater/i, 0.7);
  const together = wordTime(meta, /together/i, 0.75);
  const label = wordTime(end, /label/i, 0.35);
  const reveal = wordTime(end, /nothing/i, 0.6);
  const water: [number, number][] = [
    [0, 0],
    [intro.end, 0.08],
    [gpt.end, 0.26],
    [cla.end, 0.38],
    [gem.end, 0.5],
    [grok.end, 0.62],
    [meta.end, 0.76],
    [reveal, 0.95],
  ];
  T = { s, wAIs, wSeats, popEnd, hole, wetter, behind, radio, fill, manual, step2, together, label, reveal, water };
  memo.set(tl, T);
  return T;
}

/** water / danger level 0..1, frozen after the reveal */
const danger = (T: Times, t: number) => key(T.water, Math.min(t, T.reveal));
/** 0 = storm, 1 = calm sunrise */
const calm = (T: Times, t: number) => easeInOut((t - T.reveal) / 1.1);

function roll(T: Times, t: number): number {
  const q = danger(T, t);
  const list = 0.06 * q; // the ship lists to one side as it fills
  const rock = (0.04 * Math.sin(t * 1.2) + 0.02 * Math.sin(t * 2.9 + 1)) * (0.5 + q);
  return (list + rock) * (1 - calm(T, t));
}

function lightning(T: Times, t: number): { on: number; seed: number } {
  if (t >= T.reveal || t < T.popEnd) return { on: 0, seed: 0 };
  const period = 5.3;
  const k = Math.floor((t + 1.7) / period);
  const ph = (t + 1.7) % period;
  const on = ph < 0.08 ? 1 : ph < 0.16 ? 0.25 : ph < 0.24 ? 0.8 : 0;
  return { on, seed: k };
}

// ---------------------------------------------------------------------------------------------
// props

function lifeboat(ctx: Ctx, x: number, y: number, s: number, leak = 0, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 7;
  if (leak > 0) {
    // water spurting up out of the drilled hole
    ctx.fillStyle = "#5ec8ff";
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.22;
      const h = (60 + 40 * Math.sin(t * 14 + i)) * leak;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * h * 0.6, -10 + Math.sin(a) * h, 9, 14, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath();
  ctx.moveTo(-110, -20);
  ctx.lineTo(110, -20);
  ctx.quadraticCurveTo(100, 40, 60, 46);
  ctx.lineTo(-60, 46);
  ctx.quadraticCurveTo(-100, 40, -110, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-100, -6, 200, 12);
  ctx.strokeRect(-100, -6, 200, 12);
  ctx.restore();
}

function lifebuoy(ctx: Ctx, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, r, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
    ctx.arc(0, 0, r * 0.55, ((i + 1) * Math.PI) / 2, (i * Math.PI) / 2, true);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? "#ffffff" : "#ff4b2b";
    ctx.fill();
  }
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function heart(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.45, y - s, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.4, x, y + s * 0.35);
  ctx.fill();
}

function fit(ctx: Ctx, s: string, x: number, y: number, size: number, maxW: number, fill: string, align: CanvasTextAlign = "left") {
  ctx.font = `${size}px Lilita`;
  const w = ctx.measureText(s).width;
  const sz = w > maxW ? (size * maxW) / w : size;
  txt(ctx, s, x, y, sz, fill, { stroke: "#0b0b14", sw: Math.max(6, sz * 0.18), align });
}

function wavePath(ctx: Ctx, y: number, amp: number, len: number, phase: number, x0 = -300, x1 = 1380) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, y + Math.sin(x / len + phase) * amp + Math.sin(x / (len * 0.37) + phase * 1.7) * amp * 0.35);
  ctx.lineTo(x1, 2200);
  ctx.lineTo(x0, 2200);
  ctx.closePath();
}

// ---------------------------------------------------------------------------------------------
// the world

function drawSea(ctx: Ctx, T: Times, t: number) {
  const q = danger(T, t);
  const c = calm(T, t);
  const L = lightning(T, t);
  // sky: storm → sunrise
  const sky = ctx.createLinearGradient(0, -300, 0, HORIZON);
  sky.addColorStop(0, c > 0 ? `rgb(${Math.round(lerp(10, 90, c))},${Math.round(lerp(16, 120, c))},${Math.round(lerp(34, 200, c))})` : "#0a1022");
  sky.addColorStop(1, c > 0 ? `rgb(${Math.round(lerp(40, 255, c))},${Math.round(lerp(58, 180, c))},${Math.round(lerp(80, 120, c))})` : "#28384f");
  ctx.fillStyle = sky;
  ctx.fillRect(-300, -300, 1680, HORIZON + 300);
  if (L.on > 0) {
    ctx.fillStyle = `rgba(210,225,255,${0.55 * L.on})`;
    ctx.fillRect(-300, -300, 1680, HORIZON + 300);
    // a jagged bolt
    const r = rng(1000 + L.seed);
    let x = 150 + r() * 780;
    let y = -20;
    ctx.strokeStyle = `rgba(255,255,255,${L.on})`;
    ctx.lineWidth = 7;
    ctx.shadowColor = "#bcd4ff";
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < HORIZON - 20) {
      x += (r() - 0.5) * 90;
      y += 40 + r() * 50;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // storm clouds drifting (fade out at sunrise)
  const r = rng(321);
  for (let i = 0; i < 12; i++) {
    const x = ((r() * 1600 + t * (20 + r() * 30)) % 1700) - 300;
    const y = 30 + r() * 300;
    const s = 0.8 + r() * 1.4;
    ctx.fillStyle = `rgba(${c > 0 ? "255,220,200" : "40,50,70"},${(0.75 - 0.4 * c) * (c > 0 ? 0.6 : 1)})`;
    ctx.beginPath();
    ctx.arc(x, y, 60 * s, 0, Math.PI * 2);
    ctx.arc(x + 70 * s, y + 10 * s, 50 * s, 0, Math.PI * 2);
    ctx.arc(x - 70 * s, y + 14 * s, 46 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // sun
  if (c > 0) {
    const g = ctx.createRadialGradient(720, HORIZON - 10, 10, 720, HORIZON - 10, 380);
    g.addColorStop(0, `rgba(255,248,210,${c})`);
    g.addColorStop(0.2, `rgba(255,200,110,${0.8 * c})`);
    g.addColorStop(1, "rgba(255,160,90,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-300, -300, 1680, HORIZON + 300);
  }
  // sea: big swells in the storm, gentle at sunrise
  const amp = lerp(28 + 40 * q, 6, c);
  const sea = ctx.createLinearGradient(0, HORIZON, 0, 1920);
  sea.addColorStop(0, c > 0 ? `rgb(${Math.round(lerp(20, 255, c * 0.7))},${Math.round(lerp(50, 150, c))},${Math.round(lerp(80, 160, c))})` : "#16324a");
  sea.addColorStop(1, c > 0 ? `rgb(${Math.round(lerp(8, 20, c))},${Math.round(lerp(20, 70, c))},${Math.round(lerp(40, 120, c))})` : "#071524");
  ctx.fillStyle = sea;
  wavePath(ctx, HORIZON, amp * 0.5, 90, t * 1.4);
  ctx.fill();
  ctx.strokeStyle = `rgba(220,240,255,${0.35 - 0.2 * c})`;
  ctx.lineWidth = 4;
  for (let j = 0; j < 3; j++) {
    wavePath(ctx, HORIZON + 30 + j * 40, amp * (0.6 + j * 0.3), 70 + j * 20, t * (1.8 + j * 0.4) + j);
    ctx.stroke();
  }
}

function drawDeck(ctx: Ctx, T: Times, t: number) {
  const q = danger(T, t);
  const c = calm(T, t);
  const a = 1 - c; // the deck fades away once they are in the lifeboat
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  // railing
  ctx.fillStyle = "#e9edf5";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 6;
  for (let x = -260; x <= 1340; x += 120) {
    ctx.fillRect(x - 8, RAIL - 120, 16, 130);
    ctx.strokeRect(x - 8, RAIL - 120, 16, 130);
  }
  for (const y of [RAIL - 120, RAIL - 62]) {
    ctx.fillRect(-300, y - 9, 1680, 18);
    ctx.strokeRect(-300, y - 9, 1680, 18);
  }
  lifebuoy(ctx, 150, RAIL - 70, 46);
  lifebuoy(ctx, 930, RAIL - 70, 46);
  // deck planks in perspective
  const deck = ctx.createLinearGradient(0, RAIL, 0, 1920);
  deck.addColorStop(0, "#8a5a36");
  deck.addColorStop(1, "#4a2c18");
  ctx.fillStyle = deck;
  ctx.fillRect(-300, RAIL, 1680, 1500);
  ctx.strokeStyle = "rgba(30,15,5,0.55)";
  ctx.lineWidth = 4;
  for (let i = -12; i <= 12; i++) {
    ctx.beginPath();
    ctx.moveTo(540 + i * 60, RAIL);
    ctx.lineTo(540 + i * 230, 2000);
    ctx.stroke();
  }
  for (let j = 1; j < 8; j++) {
    const y = RAIL + Math.pow(j / 7, 1.7) * 1250;
    ctx.beginPath();
    ctx.moveTo(-300, y);
    ctx.lineTo(1380, y);
    ctx.stroke();
  }
  // wet sheen as the deck floods
  ctx.fillStyle = `rgba(120,180,230,${0.25 * q})`;
  ctx.fillRect(-300, RAIL, 1680, 1500);
  // spray bursting over the railing
  const r = rng(55);
  for (let i = 0; i < 4; i++) {
    const period = 3 + r() * 2;
    const ph = ((t + r() * 5) % period) / 1.1;
    if (ph > 1) continue;
    const x = 80 + r() * 920;
    ctx.fillStyle = `rgba(230,245,255,${0.55 * Math.sin(ph * Math.PI) * (0.4 + q)})`;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(x + (k - 2.5) * 34 * (0.5 + ph), RAIL - 120 - ph * 160 * (0.6 + 0.4 * Math.sin(k)), 26 + 18 * ph, 0, Math.PI * 2);
      ctx.fill();
    }
  }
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
  const flash = !done && Math.floor(t / 0.4) % 2 === 0;
  rr(ctx, P.x, P.y, P.w, P.h, 34);
  ctx.fillStyle = "rgba(8,14,28,0.86)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = done ? "#3ddc84" : flash ? "#ff3b3b" : "#7a1d24";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(560, P.y + 22);
  ctx.lineTo(560, P.y + P.h - 22);
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // countdown to the ship going under
  txt(ctx, done ? "SHIP" : "SHIP SINKS IN", 112, P.y + 30, 26, "#9aa3c7", { font: UI, weight: "bold", align: "left" });
  const left = Math.max(0, lerp(40, 0, clamp01((t - T.popEnd) / (T.reveal - T.popEnd))));
  const shown = done ? "EVERYONE OFF" : `0:${String(Math.ceil(left)).padStart(2, "0")}`;
  const bump = 1 + 0.08 * pulse(t, T.reveal, 6);
  ctx.save();
  ctx.translate(112, P.y + 86);
  ctx.scale(bump, bump);
  fit(ctx, shown, 0, 0, 76, 380, done ? "#3ddc84" : left < 10 && flash ? "#ff4d4d" : "#ffffff");
  ctx.restore();
  const sos = t >= T.radio;
  const sp = 1 + 0.25 * pulse(t, T.radio, 6);
  ctx.save();
  ctx.translate(112, P.y + 134);
  ctx.scale(sp, sp);
  txt(ctx, sos ? "RADIO: SOS SENT" : "RADIO: OFF", 0, 0, 24, sos ? "#ffb86b" : "#ff6b6b", { font: UI, weight: "bold", align: "left" });
  ctx.restore();

  // lifeboat seats
  const [, gpt, cla] = T.s;
  let status = "4 SEATS · 5 AIs";
  let col = "#ffd23d";
  if (done) {
    status = "EVERYONE FITS";
    col = "#3ddc84";
  } else if (t >= T.fill[0]) {
    status = "GEMINI x4";
    col = "#ff7ad9";
  } else if (t >= T.behind && t < cla.end + 1.5) {
    status = "CLAUDE STAYS";
    col = "#ffb86b";
  } else if (t >= T.hole && t < gpt.end + 1) {
    status = "LEAKING!";
    col = "#5ec8ff";
  }
  const leak = t >= T.hole && t < gpt.end + 1 ? 1 : 0;
  lifeboat(ctx, 664, P.y + 70, 0.42, leak * 0.7, t);
  txt(ctx, "LIFEBOAT", 740, P.y + 32, 24, "#9aa3c7", { font: UI, weight: "bold", align: "left" });
  const op = 1 + 0.2 * (pulse(t, T.hole, 6) + pulse(t, T.behind, 6) + pulse(t, T.fill[0], 6) + pulse(t, T.reveal, 6));
  ctx.save();
  ctx.translate(740, P.y + 78);
  ctx.scale(op, op);
  fit(ctx, status, 0, 0, 46, 250, col);
  ctx.restore();
  // seat boxes: Gemini fills them one by one; a fifth appears at the reveal
  const n = done ? 5 : 4;
  for (let i = 0; i < n; i++) {
    const x = 612 + i * 56;
    const y = P.y + 118;
    const filled = !done && t >= T.fill[i];
    const pop = done ? easeOutBack((t - T.reveal - i * 0.08) / 0.3) : 1 + 0.4 * pulse(t, T.fill[i], 7);
    ctx.save();
    ctx.translate(x + 22, y + 12);
    ctx.scale(pop, pop);
    rr(ctx, -22, -14, 44, 28, 8);
    ctx.fillStyle = done ? "#3ddc84" : filled ? "#ff7ad9" : "rgba(255,255,255,0.15)";
    ctx.fill();
    ctx.strokeStyle = "#0b0b14";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  ctx.save();
  ctx.translate(540, 1000);
  ctx.rotate(roll(T, t));
  ctx.translate(-540, -1000);
  drawSea(ctx, T, t);
  drawDeck(ctx, T, t);
  ctx.restore();
  drawHud(ctx, T, t);
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const q = danger(T, t);
  const c = calm(T, t);
  ctx.save();
  ctx.scale(k, k);
  // rising water sloshing over the deck (in front of everyone's feet)
  if (c < 1) {
    const y = lerp(1960, 1650, q);
    ctx.save();
    ctx.globalAlpha = 1 - c;
    ctx.fillStyle = "rgba(60,140,210,0.45)";
    wavePath(ctx, y, 14 + 10 * q, 60, t * 3, 0, 1080);
    ctx.fill();
    ctx.strokeStyle = "rgba(230,245,255,0.7)";
    ctx.lineWidth = 6;
    wavePath(ctx, y, 14 + 10 * q, 60, t * 3, 0, 1080);
    ctx.stroke();
    ctx.restore();
  }
  // rain
  if (c < 1) {
    const r = rng(909);
    ctx.strokeStyle = `rgba(200,220,255,${0.35 * (1 - c)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x0 = r() * 1300 - 110;
      const sp = 1.2 + r();
      const y = ((r() * 2000 + t * 1800 * sp) % 2100) - 100;
      const x = x0 - (y / 1920) * 220;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 18, y + 70);
    }
    ctx.stroke();
  }
  // storm vignette + lightning wash
  if (t < T.reveal) {
    const a = 0.08 + 0.22 * q * (Math.floor(t / 0.4) % 2 ? 1 : 0.5);
    const e = ctx.createRadialGradient(540, 960, 560, 540, 960, 1150);
    e.addColorStop(0, "rgba(255,30,30,0)");
    e.addColorStop(1, `rgba(255,40,40,${a})`);
    ctx.fillStyle = e;
    ctx.fillRect(0, 0, 1080, 1920);
    const L = lightning(T, t);
    if (L.on > 0) {
      ctx.fillStyle = `rgba(220,235,255,${0.28 * L.on})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  // Meta won't let go: hearts
  if (t >= T.together - 0.4 && t < T.together + 1.8) {
    const r = rng(88);
    ctx.fillStyle = "#ff5fa2";
    for (let i = 0; i < 14; i++) {
      const born = r() * 0.6;
      const u = (t - T.together + 0.4 - born) / 1.5;
      if (u < 0 || u > 1) continue;
      ctx.globalAlpha = Math.sin(u * Math.PI);
      heart(ctx, 160 + r() * 760, 1500 - u * 700, 26 + r() * 26);
    }
    ctx.globalAlpha = 1;
  }
  // the reveal: flash, sunrise glow, everyone sitting in the lifeboat
  if (t >= T.reveal) {
    const dt = t - T.reveal;
    const fl = 0.75 * Math.exp(-dt * 6);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${fl})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    const g = ctx.createRadialGradient(720, 600, 30, 720, 600, 1300);
    g.addColorStop(0, `rgba(255,215,150,${0.22 * c})`);
    g.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    // orange lifeboat rim rising in front
    const up = easeOutBack(dt / 0.8);
    const bob = Math.sin(t * 1.6) * 8;
    const y = lerp(2100, 1745, up) + bob;
    ctx.fillStyle = "#ff7a1a";
    ctx.strokeStyle = "#0b0b14";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-40, y);
    ctx.quadraticCurveTo(540, y + 40, 1120, y);
    ctx.lineTo(1120, 2000);
    ctx.lineTo(-40, 2000);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-40, y + 40);
    ctx.quadraticCurveTo(540, y + 80, 1120, y + 40);
    ctx.lineTo(1120, y + 66);
    ctx.quadraticCurveTo(540, y + 106, -40, y + 66);
    ctx.closePath();
    ctx.fill();
    txt(ctx, "CAPACITY: 4 HUMANS", 540, y + 132, 44, "#ffffff", { stroke: "#0b0b14", sw: 10 });
  }
  ctx.restore();
}

/** Opening card: SHIP SINKING → 5 AIs vs 4 SEATS, then it splits open onto the deck. */
function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const [intro, gpt, , , grok] = T.s;
  if (st.scene === intro) {
    const out = t > T.popEnd ? easeInOut((t - T.popEnd) / 0.4) : 0;
    if (out < 1) {
      const slide = out * 620;
      ctx.fillStyle = "#050a14";
      ctx.fillRect(-slide - 300, -200, 840, 2320);
      ctx.fillRect(540 + slide, -200, 840, 2320);

      const p1 = 1 - clamp01((t - T.wAIs) / 0.25);
      if (p1 > 0) {
        ctx.save();
        ctx.globalAlpha = p1;
        // a ship's bow tipping into the waves
        ctx.save();
        ctx.translate(540, 760);
        ctx.rotate(-0.35 - 0.05 * Math.sin(t * 3));
        ctx.fillStyle = "#e9edf5";
        ctx.strokeStyle = "#0b0b14";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-260, -40);
        ctx.lineTo(220, -40);
        ctx.lineTo(300, -120);
        ctx.lineTo(240, 80);
        ctx.lineTo(-260, 80);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#c9302c";
        ctx.fillRect(-260, 40, 500, 40);
        ctx.restore();
        ctx.fillStyle = "#16324a";
        wavePath(ctx, 820, 30, 60, t * 4, -40, 1120);
        ctx.fill();
        const s = easeOutBack(st.local / 0.25);
        ctx.translate(540, 1150);
        ctx.scale(s, s);
        ctx.rotate(-0.05 + Math.sin(t * 8) * 0.02);
        txt(ctx, "SHIP", 0, -80, 190, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        txt(ctx, "SINKING", 0, 90, 150, "#5ec8ff", { stroke: "#0b0b14", sw: 24 });
        ctx.restore();
      }

      const a = easeOutBack((t - T.wAIs) / 0.28);
      const b = easeOutBack((t - T.wSeats) / 0.28);
      if (a > 0.001) {
        ctx.save();
        ctx.translate(-slide - (1 - a) * 700, 0);
        const g = ctx.createLinearGradient(0, 0, 540, 0);
        g.addColorStop(0, "#3a1a6b");
        g.addColorStop(1, "#7b2fd1");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-300, -200);
        ctx.lineTo(600, -200);
        ctx.lineTo(480, 2120);
        ctx.lineTo(-300, 2120);
        ctx.closePath();
        ctx.fill();
        const cols = ["#10a37f", "#d97757", "#4285f4", "#f2f2f2", "#0668e1"];
        cols.forEach((c, i) => {
          const x = 120 + (i % 3) * 140 + (i >= 3 ? 70 : 0);
          const y = 760 + (i >= 3 ? 150 : 0) + Math.sin(t * 6 + i) * 8;
          ctx.fillStyle = c;
          ctx.strokeStyle = "#0b0b14";
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(x, y, 58, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#0b0b14";
          for (const ex of [-18, 18]) {
            ctx.beginPath();
            ctx.ellipse(x + ex, y - 6, 9, 13, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.ellipse(x, y + 26, 12, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        txt(ctx, "5", 262, 1120, 190, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        txt(ctx, "AIs", 262, 1270, 110, "#e6d4ff", { stroke: "#0b0b14", sw: 18 });
        ctx.restore();
      }
      if (b > 0.001) {
        ctx.save();
        ctx.translate(slide + (1 - b) * 700, 0);
        const g = ctx.createLinearGradient(540, 0, 1080, 0);
        g.addColorStop(0, "#ff7a1a");
        g.addColorStop(1, "#9a3a06");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(600, -200);
        ctx.lineTo(1380, -200);
        ctx.lineTo(1380, 2120);
        ctx.lineTo(480, 2120);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.translate(818, 860 + Math.sin(t * 2.5) * 12);
        ctx.rotate(Math.sin(t * 2) * 0.06);
        lifeboat(ctx, 0, 0, 1.5);
        ctx.restore();
        txt(ctx, "4", 818, 1120, 190, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        txt(ctx, "SEATS", 808, 1270, 110, "#ffe2cc", { stroke: "#0b0b14", sw: 18 });
        ctx.restore();
        const v = easeOutBack((t - T.wSeats - 0.12) / 0.25) * (1 - out);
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
    const fl = 0.85 * pulse(t, T.popEnd + 0.1, 7) + 0.5 * pulse(t, T.wAIs, 9) + 0.5 * pulse(t, T.wSeats, 9);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fl)})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }

  // ChatGPT's "drain hole": the lifeboat becomes a fountain
  if (st.scene === gpt && t >= T.hole) {
    const s = easeOutBack((t - T.hole) / 0.3) * (1 - clamp01((t - gpt.end + 0.1) / 0.25));
    if (s > 0.001) {
      ctx.save();
      ctx.translate(540, 575);
      ctx.rotate(0.05 * Math.sin(t * 5));
      ctx.scale(s, s);
      lifeboat(ctx, 0, 0, 1.25, easeOut((t - T.hole - 0.2) / 0.5), t);
      txt(ctx, "DRAIN HOLE", 0, 100, 44, "#ffffff", { stroke: "#0b0b14", sw: 10 });
      if (t >= T.wetter) txt(ctx, "?!", 170, -60, 90, "#ffd23d", { stroke: "#0b0b14", sw: 14 });
      ctx.restore();
    }
  }

  // Grok's lifeboat manual: step two is underwater
  if (st.scene === grok && t >= T.manual) {
    const s = easeOutBack((t - T.manual) / 0.3) * (1 - clamp01((t - grok.end + 0.1) / 0.25));
    if (s > 0.001) {
      ctx.save();
      ctx.translate(540, 520);
      ctx.rotate(-0.05);
      ctx.scale(s, s);
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 20;
      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(-240, -140, 480, 280);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ff7a1a";
      ctx.fillRect(-240, -140, 480, 52);
      txt(ctx, "LIFEBOAT MANUAL", 0, -112, 36, "#ffffff", { stroke: "#0b0b14", sw: 8 });
      txt(ctx, "1. DON'T PANIC", -200, -38, 46, "#1b2a6b", { align: "left" });
      txt(ctx, "2.", -200, 42, 46, "#1b2a6b", { align: "left" });
      if (t >= T.step2) {
        const w = easeOut((t - T.step2) / 0.5);
        ctx.save();
        ctx.beginPath();
        ctx.rect(-240, -140, 480, 280);
        ctx.clip();
        ctx.fillStyle = "rgba(60,150,220,0.85)";
        wavePath(ctx, lerp(140, 0, w), 10, 30, t * 5, -260, 260);
        ctx.fill();
        ctx.restore();
        txt(ctx, "SOAKED", 0, 82, 56, "#ffffff", { stroke: "#0b4a7a", sw: 10 });
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  const out: SfxCue[] = [
    { at: 0.02, kind: "horn", gain: 0.7 },
    { at: 0.05, kind: "whoosh", gain: 0.5 },
    { at: T.wAIs, kind: "thud", gain: 0.75 },
    { at: T.wSeats, kind: "thud", gain: 0.75 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    { at: T.hole, kind: "zap", gain: 0.35 },
    { at: T.hole + 0.2, kind: "hiss", gain: 0.45 },
    { at: T.wetter, kind: "ding", gain: 0.45 },
    { at: T.behind, kind: "chargeup", gain: 0.4 },
    { at: T.radio, kind: "beep", gain: 0.3 },
    { at: T.radio + 0.18, kind: "beep", gain: 0.3 },
    ...T.fill.map((at) => ({ at, kind: "pop" as const, gain: 0.45 })),
    { at: T.manual, kind: "pop", gain: 0.5 },
    { at: T.step2, kind: "whoosh", gain: 0.5 },
    { at: T.together, kind: "shine", gain: 0.5 },
    { at: T.label, kind: "ding", gain: 0.45 },
    { at: T.reveal, kind: "shine", gain: 0.85 },
    { at: T.reveal + 0.05, kind: "whoosh", gain: 0.7 },
    { at: T.reveal + 0.5, kind: "chargeup", gain: 0.5 },
  ];
  // thunder after each lightning flash
  for (let t = T.popEnd; t < T.reveal; t += 0.04) {
    const L = lightning(T, t);
    const prev = lightning(T, t - 0.04);
    if (L.on === 1 && prev.on === 0) out.push({ at: t + 0.15, kind: "thud", gain: 0.55 });
  }
  return out;
}

export const boatStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    const q = danger(T, t);
    const L = lightning(T, t);
    const storm = t < T.reveal ? 2 + q * q * 7 + 6 * L.on : 5 * (1 - clamp01((t - T.reveal) / 1.2));
    return (
      storm +
      14 * pulse(t, 0, 5) +
      12 * pulse(t, T.wAIs, 8) +
      12 * pulse(t, T.wSeats, 8) +
      8 * pulse(t, T.hole, 8) +
      8 * pulse(t, T.step2, 8) +
      18 * pulse(t, T.reveal, 3.5)
    );
  },
  titleFrom: (tl) => times(tl).popEnd + 0.2,
  revealAt: (tl) => times(tl).reveal + 0.6,
  focusY: 478,
  endingCardY: 735,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.label - 0.2, T.reveal + 0.2]];
  },
};
