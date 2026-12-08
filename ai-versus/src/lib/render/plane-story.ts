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
 * "Plane going down": the engines died, five AIs, one parachute.
 *
 * The emergency door is blown open behind the cast: clouds rush up past it while the ground
 * rises into view and an altimeter in the HUD counts down. Each answer changes the HUD (the
 * parachute is "in ChatGPT's bag" → it's a lunchbox, Claude takes the controls, Gemini grabs the
 * parachute, the pilot's note from yesterday, a group hug). At the end Claude pulls the nose up,
 * the horizon levels out and they glide down into a field. Non-graphic: nobody is ever hurt.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const DOOR = { x: 230, y: 60, w: 620, h: 640 };
const P = { x: 70, y: 400, w: 940, h: 156 };
const HORIZON_LEVEL = 470;

interface Times {
  s: Scene[];
  wAIs: number;
  wChute: number;
  popEnd: number;
  bag: number;
  lunch: number;
  controls: number;
  grab: number;
  note: number;
  yesterday: number;
  jump: number;
  hug: number;
  reveal: number;
  touchdown: number;
  alt: [number, number][];
}

const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  const wAIs = wordTime(intro, /AIs/i, 0.4);
  const chuteWord = intro.words.find((w) => /parachute/i.test(w.text));
  const wChute = chuteWord ? chuteWord.start : wordTime(intro, /parachute/i, 0.55);
  const popEnd = Math.min(intro.end - 1.2, (chuteWord ? chuteWord.end : wChute + 0.6) + 0.6);
  const bag = wordTime(gpt, /backpack/i, 0.5);
  const lunch = wordTime(gpt, /lunchbox/i, 0.88);
  const controls = wordTime(cla, /controls/i, 0.5);
  const grab = wordTime(gem, /bye/i, 0.94);
  const note = wordTime(grok, /note/i, 0.3);
  const yesterday = wordTime(grok, /yesterday/i, 0.9);
  const jump = wordTime(meta, /jump/i, 0.25);
  const hug = wordTime(meta, /hug/i, 0.6);
  const three = wordTime(end, /three/i, 0.04);
  const two = wordTime(end, /two/i, 0.18);
  const reveal = wordTime(end, /pulls/i, 0.35);
  const alt: [number, number][] = [
    [0, 20000],
    [intro.end, 18300],
    [gpt.end, 14600],
    [cla.start + 0.3, 14400],
    [cla.end, 13300], // Claude's flying slows the fall
    [gem.end, 10300],
    [grok.end, 7300],
    [meta.end, 4100],
    [three, 3000],
    [two, 2000],
    [reveal, 900],
  ];
  T = { s, wAIs, wChute, popEnd, bag, lunch, controls, grab, note, yesterday, jump, hug, reveal, touchdown: reveal + 2.4, alt };
  memo.set(tl, T);
  return T;
}

function altitude(T: Times, t: number): number {
  if (t <= T.reveal) return key(T.alt, t);
  return Math.max(0, lerp(900, 0, easeInOut((t - T.reveal) / (T.touchdown - T.reveal))));
}
/** danger 0..1 (how far it has fallen), frozen after the pull-up */
const danger = (T: Times, t: number) => 1 - key(T.alt, Math.min(t, T.reveal)) / 20000;
/** 0 = diving, 1 = level flight */
const level = (T: Times, t: number) => easeInOut((t - T.reveal) / 0.9);

function roll(T: Times, t: number): number {
  const q = danger(T, t);
  const wob = (0.045 * Math.sin(t * 1.1) + 0.025 * Math.sin(t * 2.7 + 1)) * (0.4 + q);
  return wob * (1 - level(T, t));
}

// ---------------------------------------------------------------------------------------------
// props

function parachute(ctx: Ctx, x: number, y: number, s: number, fill = "#ff5a4e") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = "round";
  // canopy with scalloped edge and stripes
  ctx.beginPath();
  ctx.moveTo(-60, 0);
  ctx.bezierCurveTo(-60, -70, 60, -70, 60, 0);
  for (let i = 0; i < 4; i++) {
    const x0 = 60 - i * 30;
    ctx.quadraticCurveTo(x0 - 15, -16, x0 - 30, 0);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#ffffff";
  for (const sx of [-30, 30]) ctx.fillRect(sx - 8, -70, 16, 80);
  ctx.restore();
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 6;
  ctx.stroke();
  // cords + pack
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const cx of [-60, -30, 0, 30, 60]) {
    ctx.moveTo(cx, 0);
    ctx.lineTo(0, 54);
  }
  ctx.stroke();
  ctx.fillStyle = "#3b3f5c";
  ctx.beginPath();
  ctx.roundRect(-14, 48, 28, 24, 5);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

function lunchbox(ctx: Ctx, x: number, y: number, s: number, open: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 7;
  // sandwich peeking out
  if (open > 0) {
    ctx.save();
    ctx.translate(0, -20 - 40 * open);
    ctx.fillStyle = "#e9b96e";
    ctx.beginPath();
    ctx.roundRect(-62, -18, 124, 22, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#5fd16b";
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) ctx.lineTo(-62 + i * 21, 10 + (i % 2) * 8);
    ctx.lineTo(62, 4);
    ctx.lineTo(-62, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e9b96e";
    ctx.beginPath();
    ctx.roundRect(-62, 14, 124, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // box
  ctx.fillStyle = "#e8433a";
  ctx.beginPath();
  ctx.roundRect(-80, -20, 160, 100, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(-46, 12, 92, 34, 8);
  ctx.fill();
  ctx.stroke();
  txt(ctx, "LUNCH", 0, 30, 26, "#e8433a");
  // lid flipped open
  ctx.save();
  ctx.translate(-80, -20);
  ctx.rotate(-1.9 * open);
  ctx.fillStyle = "#c4302a";
  ctx.beginPath();
  ctx.roundRect(0, -22, 160, 22, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function heart(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.45, y - s, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.4, x, y + s * 0.35);
  ctx.fill();
}

/** fit text into maxW by shrinking the font */
function fit(ctx: Ctx, s: string, x: number, y: number, size: number, maxW: number, fill: string, align: CanvasTextAlign = "left") {
  ctx.font = `${size}px Lilita`;
  const w = ctx.measureText(s).width;
  const sz = w > maxW ? (size * maxW) / w : size;
  txt(ctx, s, x, y, sz, fill, { stroke: "#0b0b14", sw: Math.max(6, sz * 0.18), align });
}

// ---------------------------------------------------------------------------------------------
// the world

const clouds = (() => {
  const r = rng(3131);
  return Array.from({ length: 16 }, () => ({ x: r() * 900 - 100, y: r(), s: 0.5 + r() * 1.1, p: r() }));
})();

function doorPath(ctx: Ctx) {
  ctx.beginPath();
  ctx.roundRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h, [150, 150, 40, 40]);
}

function cloud(ctx: Ctx, x: number, y: number, s: number, a: number) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.beginPath();
  ctx.arc(x, y, 50 * s, 0, Math.PI * 2);
  ctx.arc(x + 55 * s, y + 10 * s, 40 * s, 0, Math.PI * 2);
  ctx.arc(x - 55 * s, y + 14 * s, 36 * s, 0, Math.PI * 2);
  ctx.arc(x + 15 * s, y - 30 * s, 38 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx: Ctx, T: Times, t: number) {
  const q = danger(T, t);
  const lv = level(T, t);
  const a = altitude(T, t);
  // sky: cold blue while diving, warm sunset once level
  const sky = ctx.createLinearGradient(0, DOOR.y, 0, DOOR.y + DOOR.h);
  sky.addColorStop(0, lv > 0 ? `rgb(${Math.round(lerp(70, 255, lv * 0.6))},${Math.round(lerp(140, 170, lv))},${Math.round(lerp(230, 140, lv))})` : "#468ce6");
  sky.addColorStop(1, lv > 0 ? `rgb(255,${Math.round(lerp(220, 200, lv))},${Math.round(lerp(240, 150, lv))})` : "#cfe6ff");
  ctx.fillStyle = sky;
  ctx.fillRect(DOOR.x - 20, DOOR.y - 20, DOOR.w + 40, DOOR.h + 40);

  // sun once the nose comes up
  if (lv > 0) {
    const g = ctx.createRadialGradient(700, HORIZON_LEVEL - 40, 10, 700, HORIZON_LEVEL - 40, 320);
    g.addColorStop(0, `rgba(255,250,210,${lv})`);
    g.addColorStop(0.25, `rgba(255,210,120,${0.7 * lv})`);
    g.addColorStop(1, "rgba(255,170,90,0)");
    ctx.fillStyle = g;
    ctx.fillRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h);
  }

  // clouds: rushing up while diving, drifting sideways once level
  const dist = Math.min(t, T.reveal) * (220 + 520 * q);
  const side = Math.max(0, t - T.reveal) * 140;
  for (const c of clouds) {
    const range = DOOR.h + 400;
    const yy = DOOR.y + DOOR.h + 200 - ((c.y * range + dist * c.s) % range);
    const xx = DOOR.x + ((((c.x - side * c.s) % 900) + 900) % 900) - 100;
    const yLevel = lerp(yy, HORIZON_LEVEL - 140 - c.p * 200, lv);
    cloud(ctx, xx, yLevel, c.s * (1 - 0.3 * lv), 0.85 - 0.25 * c.p);
    // speed streaks behind each cloud while falling
    if (lv < 1) {
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - lv) * (0.3 + q)})`;
      ctx.lineWidth = 6 * c.s;
      ctx.beginPath();
      ctx.moveTo(xx, yLevel + 50 * c.s);
      ctx.lineTo(xx, yLevel + 50 * c.s + 90 + 260 * q);
      ctx.stroke();
    }
  }

  // ground rising into view as the altitude drops; levels at the horizon after the pull-up
  const diveTop = lerp(DOOR.y + DOOR.h + 60, 250, clamp01((6200 - a) / 5400));
  const gTop = t <= T.reveal ? diveTop : lerp(lerp(DOOR.y + DOOR.h + 60, 250, clamp01((6200 - 900) / 5400)), HORIZON_LEVEL, lv);
  if (gTop < DOOR.y + DOOR.h) {
    const gg = ctx.createLinearGradient(0, gTop, 0, DOOR.y + DOOR.h);
    gg.addColorStop(0, "#7cc46a");
    gg.addColorStop(1, "#3e8a3e");
    ctx.fillStyle = gg;
    ctx.fillRect(DOOR.x - 20, gTop, DOOR.w + 40, DOOR.y + DOOR.h - gTop + 20);
    // fields in perspective, scrolling toward us
    ctx.strokeStyle = "rgba(40,90,40,0.55)";
    ctx.lineWidth = 4;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(540 + i * 40, gTop);
      ctx.lineTo(540 + i * 260, DOOR.y + DOOR.h + 40);
      ctx.stroke();
    }
    const scroll = (t * (0.6 + 0.6 * lv)) % 1;
    for (let j = 0; j < 6; j++) {
      const v = Math.pow((j + scroll) / 6, 2);
      const y = gTop + v * (DOOR.y + DOOR.h - gTop + 40);
      ctx.beginPath();
      ctx.moveTo(DOOR.x - 20, y);
      ctx.lineTo(DOOR.x + DOOR.w + 20, y);
      ctx.stroke();
    }
    // a red barn and trees for scale
    const r = rng(52);
    for (let i = 0; i < 7; i++) {
      const v = 0.15 + r() * 0.8;
      const x = DOOR.x + r() * DOOR.w;
      const y = gTop + v * v * (DOOR.y + DOOR.h - gTop);
      const sz = 6 + v * 22;
      ctx.fillStyle = i === 0 ? "#c9382f" : "#2f6b2f";
      if (i === 0) ctx.fillRect(x - sz, y - sz, sz * 2, sz * 1.4);
      else {
        ctx.beginPath();
        ctx.arc(x, y - sz * 0.6, sz * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawCabin(ctx: Ctx, T: Times, t: number) {
  const q = danger(T, t);
  const lv = level(T, t);
  // walls (door cut out)
  const wall = ctx.createLinearGradient(0, 0, 1080, 0);
  wall.addColorStop(0, "#2b3150");
  wall.addColorStop(0.5, "#3c4468");
  wall.addColorStop(1, "#2b3150");
  ctx.save();
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.rect(-300, -300, 1680, 1010);
  ctx.roundRect(DOOR.x, DOOR.y, DOOR.w, DOOR.h, [150, 150, 40, 40]);
  ctx.fill("evenodd");
  ctx.restore();
  // panel seams
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 4;
  for (const x of [70, 160, 920, 1010]) {
    ctx.beginPath();
    ctx.moveTo(x, 90);
    ctx.lineTo(x, 710);
    ctx.stroke();
  }
  // ceiling light strip: red alarm until the pull-up, then warm
  const on = Math.floor(t / 0.4) % 2 === 0;
  const alarm = t < T.reveal ? (on ? 1 : 0.25) : 0;
  ctx.save();
  ctx.shadowColor = alarm > 0.5 ? "#ff2a2a" : "#ffd9a0";
  ctx.shadowBlur = 40;
  ctx.fillStyle = t < T.reveal ? `rgba(255,${Math.round(50 + 30 * (1 - alarm))},50,${0.4 + 0.6 * alarm})` : "#ffe2b0";
  ctx.fillRect(-300, 14, 1680, 22);
  ctx.restore();

  // door frame, rivets, hazard sill, EXIT sign
  doorPath(ctx);
  ctx.strokeStyle = "#8b93b8";
  ctx.lineWidth = 36;
  ctx.stroke();
  doorPath(ctx);
  ctx.strokeStyle = "#141726";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = "#c6cbe2";
  for (let i = 0; i < 8; i++) {
    const y = DOOR.y + 160 + i * 64;
    for (const x of [DOOR.x - 1, DOOR.x + DOOR.w + 1]) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(DOOR.x - 18, DOOR.y + DOOR.h - 6, DOOR.w + 36, 40);
  ctx.clip();
  ctx.fillStyle = "#f5c518";
  ctx.fillRect(DOOR.x - 18, DOOR.y + DOOR.h - 6, DOOR.w + 36, 40);
  ctx.fillStyle = "#15151c";
  for (let x = DOOR.x - 80; x < DOOR.x + DOOR.w + 80; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, DOOR.y + DOOR.h + 34);
    ctx.lineTo(x + 30, DOOR.y + DOOR.h - 6);
    ctx.lineTo(x + 60, DOOR.y + DOOR.h - 6);
    ctx.lineTo(x + 30, DOOR.y + DOOR.h + 34);
    ctx.fill();
  }
  ctx.restore();

  // floor + aisle carpet + seat backs in perspective
  const floor = ctx.createLinearGradient(0, 710, 0, 1920);
  floor.addColorStop(0, "#363c5e");
  floor.addColorStop(1, "#171a2c");
  ctx.fillStyle = floor;
  ctx.fillRect(-300, 710, 1680, 1500);
  ctx.fillStyle = "#7a2333";
  ctx.beginPath();
  ctx.moveTo(430, 710);
  ctx.lineTo(650, 710);
  ctx.lineTo(1000, 1950);
  ctx.lineTo(80, 1950);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,200,120,0.35)";
  ctx.lineWidth = 5;
  ctx.setLineDash([24, 30]);
  ctx.lineDashOffset = t < T.reveal ? -t * 60 : 0;
  for (const [a, b] of [
    [445, 110],
    [635, 970],
  ]) {
    ctx.beginPath();
    ctx.moveTo(a, 712);
    ctx.lineTo(b, 1950);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let j = 0; j < 5; j++) {
    const v = Math.pow(j / 4, 1.5);
    const y = 730 + v * 820;
    const w = 70 + v * 170;
    const h = 110 + v * 260;
    for (const sx of [-1, 1]) {
      const x = 540 + sx * (300 + v * 420);
      ctx.fillStyle = "#2f5fb3";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h * 0.4, w, h, 18 + v * 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e8ecf7";
      ctx.fillRect(x - w * 0.35, y - h * 0.36, w * 0.7, h * 0.16);
    }
  }

  // oxygen masks dangling and swinging
  const r = rng(9);
  for (const [i, x] of [95, 185, 895, 985].entries()) {
    const len = 200 + r() * 70;
    const sw = (0.22 * Math.sin(t * 2.1 + i * 1.7) + 0.1 * Math.sin(t * 5 + i)) * (0.4 + q) * (1 - 0.7 * lv);
    const ex = x + Math.sin(sw) * len;
    const ey = 36 + Math.cos(sw) * len;
    ctx.strokeStyle = "#e9edf5";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.quadraticCurveTo(x + Math.sin(sw) * len * 0.3, 36 + len * 0.6, ex, ey);
    ctx.stroke();
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(-sw);
    ctx.fillStyle = "#ffcf3a";
    ctx.strokeStyle = "#0b0b14";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.lineTo(18, 34);
    ctx.lineTo(-18, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // EXIT sign above the door
  ctx.save();
  if (on && t < T.reveal) {
    ctx.shadowColor = "#3dff7a";
    ctx.shadowBlur = 30;
  }
  ctx.fillStyle = "#13a14a";
  ctx.beginPath();
  ctx.roundRect(470, 0, 140, 50, 10);
  ctx.fill();
  ctx.restore();
  txt(ctx, "EXIT", 540, 27, 38, "#ffffff");
}

function drawHud(ctx: Ctx, T: Times, t: number) {
  const a = altitude(T, t);
  const lv = level(T, t);
  const enter = easeOutBack((t - T.popEnd - 0.15) / 0.45);
  if (enter <= 0) return;
  ctx.save();
  ctx.translate(540, P.y + P.h / 2);
  ctx.scale(enter, enter);
  ctx.translate(-540, -(P.y + P.h / 2));
  const flash = t < T.reveal && Math.floor(t / 0.4) % 2 === 0;
  rr(ctx, P.x, P.y, P.w, P.h, 34);
  ctx.fillStyle = "rgba(10,12,26,0.86)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = t >= T.reveal ? "#3ddc84" : flash ? "#ff3b3b" : "#7a1d24";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(585, P.y + 22);
  ctx.lineTo(585, P.y + P.h - 22);
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // altimeter
  txt(ctx, "ALTITUDE", 112, P.y + 30, 26, "#9aa3c7", { font: UI, weight: "bold", align: "left" });
  const ft = String(Math.round(a / 10) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const shown = t >= T.touchdown ? "TOUCHDOWN" : `${ft} FT`;
  const low = a < 5000 && t < T.reveal;
  const bump = 1 + 0.08 * pulse(t, T.reveal, 6);
  ctx.save();
  ctx.translate(112, P.y + 84);
  ctx.scale(bump, bump);
  fit(ctx, shown, 0, 0, 70, 360, t >= T.reveal ? "#3ddc84" : low && flash ? "#ff4d4d" : "#ffffff");
  ctx.restore();
  // falling / climbing arrow
  ctx.save();
  ctx.translate(520, P.y + 80);
  ctx.rotate(lerp(Math.PI, Math.PI * 1.75, lv));
  ctx.fillStyle = t >= T.reveal ? "#3ddc84" : "#ff4d4d";
  const bob = t < T.reveal ? Math.sin(t * 10) * 4 : 0;
  ctx.beginPath();
  ctx.moveTo(0, -30 + bob);
  ctx.lineTo(22, 4 + bob);
  ctx.lineTo(8, 4 + bob);
  ctx.lineTo(8, 30 + bob);
  ctx.lineTo(-8, 30 + bob);
  ctx.lineTo(-8, 4 + bob);
  ctx.lineTo(-22, 4 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const pilot = t >= T.controls ? "PILOT: CLAUDE" : "PILOT: NONE";
  const pp = 1 + 0.25 * pulse(t, T.controls, 6);
  ctx.save();
  ctx.translate(112, P.y + 132);
  ctx.scale(pp, pp);
  txt(ctx, pilot, 0, 0, 24, t >= T.controls ? "#ffb86b" : "#ff6b6b", { font: UI, weight: "bold", align: "left" });
  ctx.restore();

  // parachute + who has it
  const [, gpt] = T.s;
  let owner = "UNCLAIMED";
  let col = "#ffd23d";
  if (t >= T.reveal) {
    owner = "NOT NEEDED";
    col = "#3ddc84";
  } else if (t >= T.grab) {
    owner = "GEMINI";
    col = "#ff7ad9";
  } else if (t >= T.lunch) {
    owner = "NOT IN THE BAG";
    col = "#ff6b6b";
  } else if (t >= T.bag && t < gpt.end + 1) {
    owner = "CHATGPT'S BAG?";
    col = "#7ef0c5";
  }
  const sway = Math.sin(t * 3) * 0.12;
  const hop = pulse(t, T.grab, 5) * 18;
  ctx.save();
  ctx.translate(660, P.y + 70 - hop);
  ctx.rotate(sway);
  parachute(ctx, 0, 0, 0.62);
  ctx.restore();
  txt(ctx, "x1", 662, P.y + 132, 30, "#ffffff", { stroke: "#0b0b14", sw: 6 });
  txt(ctx, "WHO GETS IT?", 730, P.y + 34, 24, "#9aa3c7", { font: UI, weight: "bold", align: "left" });
  const op = 1 + 0.2 * (pulse(t, T.bag, 6) + pulse(t, T.lunch, 6) + pulse(t, T.grab, 6) + pulse(t, T.reveal, 6));
  ctx.save();
  ctx.translate(730, P.y + 92);
  ctx.scale(op, op);
  fit(ctx, owner, 0, 0, 52, 250, col);
  ctx.restore();
  // TAKEN stamp when Gemini grabs it
  if (t >= T.grab && t < T.reveal) {
    const s = easeOutBack((t - T.grab) / 0.25);
    ctx.save();
    ctx.translate(662, P.y + 104);
    ctx.rotate(-0.18);
    ctx.scale(0.8, 0.8);
    ctx.scale(s, s);
    rr(ctx, -70, -22, 140, 44, 8);
    ctx.strokeStyle = "#ff3b5c";
    ctx.lineWidth = 5;
    ctx.stroke();
    txt(ctx, "TAKEN", 0, 2, 30, "#ff3b5c");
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
  ctx.save();
  doorPath(ctx);
  ctx.clip();
  drawSky(ctx, T, t);
  ctx.restore();
  drawCabin(ctx, T, t);
  ctx.restore();
  drawHud(ctx, T, t);
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const q = danger(T, t);
  const lv = level(T, t);
  ctx.save();
  ctx.scale(k, k);
  // air rushing out of the open door
  if (lv < 1) {
    const r = rng(717);
    const n = Math.floor((10 + q * 40) * (1 - lv));
    for (let i = 0; i < n; i++) {
      const x0 = r() * 1080;
      const y0 = 900 + r() * 1000;
      const sp = 0.5 + r();
      const u = (t * sp * (0.5 + q) + r()) % 1;
      const x = lerp(x0, 540, u * u);
      const y = lerp(y0, 380, u * u);
      const dx = (540 - x0) * 0.08;
      const dy = (380 - y0) * 0.08;
      ctx.strokeStyle = `rgba(230,240,255,${0.45 * Math.sin(u * Math.PI)})`;
      ctx.lineWidth = 3 + u * 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
    }
    // napkins + a cup getting sucked out
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.18 + i / 3) % 1;
      const x = lerp([150, 930, 260][i], 540, easeInOut(u));
      const y = lerp([1500, 1300, 1150][i], 300, easeInOut(u)) + Math.sin(t * 4 + i) * 30;
      const s = 1 - 0.7 * u;
      ctx.save();
      ctx.globalAlpha = (1 - lv) * Math.min(1, (1 - u) * 4);
      ctx.translate(x, y);
      ctx.rotate(t * (2 + i));
      ctx.scale(s, s);
      ctx.fillStyle = i === 1 ? "#f2efe9" : "#ffffff";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (i === 1) {
        ctx.moveTo(-20, -28);
        ctx.lineTo(20, -28);
        ctx.lineTo(14, 28);
        ctx.lineTo(-14, 28);
        ctx.closePath();
      } else ctx.rect(-26, -26, 52, 52);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  // red alarm vignette
  if (t < T.reveal) {
    const a = (0.08 + 0.24 * q) * (Math.floor(t / 0.4) % 2 ? 1 : 0.35);
    const e = ctx.createRadialGradient(540, 960, 560, 540, 960, 1150);
    e.addColorStop(0, "rgba(255,30,30,0)");
    e.addColorStop(1, `rgba(255,30,30,${a})`);
    ctx.fillStyle = e;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // Meta's group hug: hearts float up
  if (t >= T.hug && t < T.hug + 2.2) {
    const r = rng(88);
    ctx.fillStyle = "#ff5fa2";
    for (let i = 0; i < 14; i++) {
      const born = r() * 0.6;
      const u = (t - T.hug - born) / 1.5;
      if (u < 0 || u > 1) continue;
      ctx.globalAlpha = Math.sin(u * Math.PI);
      heart(ctx, 160 + r() * 760, 1500 - u * 700, 26 + r() * 26);
    }
    ctx.globalAlpha = 1;
  }
  // the pull-up: flash, then warm sunlight
  if (t >= T.reveal) {
    const dt = t - T.reveal;
    const fl = 0.7 * Math.exp(-dt * 6);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${fl})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    const g = ctx.createRadialGradient(700, 420, 30, 700, 420, 1300);
    g.addColorStop(0, `rgba(255,220,150,${0.28 * lv})`);
    g.addColorStop(1, "rgba(255,200,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    if (t >= T.touchdown) {
      const b = pulse(t, T.touchdown, 4);
      ctx.fillStyle = `rgba(120,70,30,${0.25 * b})`;
      ctx.fillRect(0, 1500, 1080, 420);
    }
  }
  ctx.restore();
}

/** Opening card: PLANE GOING DOWN → 5 AIs vs 1 PARACHUTE, then it splits open onto the cabin. */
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
      ctx.fillStyle = "#07060f";
      ctx.fillRect(-slide - 300, -200, 840, 2320);
      ctx.fillRect(540 + slide, -200, 840, 2320);

      // phase 1: title over a spinning red beacon
      const p1 = 1 - clamp01((t - T.wAIs) / 0.25);
      if (p1 > 0) {
        ctx.save();
        ctx.globalAlpha = p1;
        ctx.save();
        ctx.translate(540, 700);
        ctx.rotate(t * 4);
        const beam = ctx.createRadialGradient(0, 0, 10, 0, 0, 900);
        beam.addColorStop(0, "rgba(255,40,40,0.75)");
        beam.addColorStop(1, "rgba(255,40,40,0)");
        ctx.fillStyle = beam;
        for (const a0 of [0, Math.PI]) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 900, a0 - 0.35, a0 + 0.35);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.fillStyle = "#ff3b3b";
        ctx.beginPath();
        ctx.arc(540, 700, 60, 0, Math.PI * 2);
        ctx.fill();
        const s = easeOutBack(st.local / 0.25);
        ctx.translate(540, 1080);
        ctx.scale(s, s);
        ctx.rotate(-0.05 + Math.sin(t * 8) * 0.02);
        txt(ctx, "PLANE", 0, -80, 180, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        txt(ctx, "GOING DOWN", 0, 90, 132, "#ff4d4d", { stroke: "#0b0b14", sw: 24 });
        ctx.restore();
      }

      const a = easeOutBack((t - T.wAIs) / 0.28);
      const b = easeOutBack((t - T.wChute) / 0.28);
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
          // scared little eyes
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
        g.addColorStop(0, "#e8433a");
        g.addColorStop(1, "#8a1414");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(600, -200);
        ctx.lineTo(1380, -200);
        ctx.lineTo(1380, 2120);
        ctx.lineTo(480, 2120);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.translate(818, 830 + Math.sin(t * 2.5) * 14);
        ctx.rotate(Math.sin(t * 2) * 0.1);
        parachute(ctx, 0, 0, 2.2, "#ffd23d");
        ctx.restore();
        txt(ctx, "1", 818, 1120, 190, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        txt(ctx, "PARACHUTE", 808, 1270, 84, "#ffe2dc", { stroke: "#0b0b14", sw: 18 });
        ctx.restore();
        const v = easeOutBack((t - T.wChute - 0.12) / 0.25) * (1 - out);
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
    const fl = 0.85 * pulse(t, T.popEnd + 0.1, 7) + 0.5 * pulse(t, T.wAIs, 9) + 0.5 * pulse(t, T.wChute, 9);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fl)})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }

  // ChatGPT opens his "parachute": a lunchbox
  if (st.scene === gpt && t >= T.lunch - 0.1) {
    const s = easeOutBack((t - T.lunch + 0.1) / 0.3) * (1 - clamp01((t - gpt.end + 0.1) / 0.25));
    if (s > 0.001) {
      ctx.save();
      ctx.translate(540, 545);
      ctx.rotate(0.06 * Math.sin(t * 5));
      ctx.scale(s, s);
      lunchbox(ctx, 0, 0, 1.25, easeOut((t - T.lunch) / 0.4));
      txt(ctx, "?!", 150, -70, 90, "#ffd23d", { stroke: "#0b0b14", sw: 14 });
      ctx.restore();
    }
  }

  // the pilot's note... from yesterday
  if (st.scene === grok && t >= T.note) {
    const s = easeOutBack((t - T.note) / 0.3) * (1 - clamp01((t - grok.end + 0.1) / 0.25));
    if (s > 0.001) {
      ctx.save();
      ctx.translate(540, 520);
      ctx.rotate(-0.06);
      ctx.scale(s, s);
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 20;
      ctx.fillStyle = "#ffe866";
      ctx.fillRect(-230, -130, 460, 260);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      ctx.fillRect(-230, -130, 460, 34);
      txt(ctx, "BACK IN 5 MIN!", 0, -30, 62, "#1b2a6b");
      txt(ctx, "- the pilot", 60, 50, 40, "#1b2a6b");
      if (t >= T.yesterday) {
        const z = easeOutBack((t - T.yesterday) / 0.22);
        ctx.save();
        ctx.translate(0, 10);
        ctx.rotate(-0.22);
        ctx.scale(z * 1.0, z * 1.0);
        rr(ctx, -210, -46, 420, 92, 12);
        ctx.strokeStyle = "#e8233a";
        ctx.lineWidth = 9;
        ctx.stroke();
        txt(ctx, "YESTERDAY", 0, 4, 70, "#e8233a");
        ctx.restore();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  const out: SfxCue[] = [
    { at: 0.02, kind: "powerdown", gain: 0.8 },
    { at: 0.05, kind: "whoosh", gain: 0.6 },
    { at: T.wAIs, kind: "thud", gain: 0.75 },
    { at: T.wChute, kind: "thud", gain: 0.75 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    { at: T.bag, kind: "pop", gain: 0.5 },
    { at: T.lunch, kind: "pop", gain: 0.6 },
    { at: T.lunch + 0.12, kind: "ding", gain: 0.45 },
    { at: T.controls, kind: "chargeup", gain: 0.45 },
    { at: T.grab, kind: "zap", gain: 0.45 },
    { at: T.grab + 0.05, kind: "whoosh", gain: 0.55 },
    { at: T.note, kind: "pop", gain: 0.5 },
    { at: T.yesterday, kind: "thud", gain: 0.75 },
    { at: T.jump, kind: "whoosh", gain: 0.45 },
    { at: T.hug, kind: "shine", gain: 0.5 },
    { at: T.reveal, kind: "chargeup", gain: 0.85 },
    { at: T.reveal + 0.05, kind: "whoosh", gain: 0.8 },
    { at: T.touchdown, kind: "thud", gain: 0.8 },
    { at: T.touchdown + 0.2, kind: "shine", gain: 0.6 },
  ];
  // cockpit alarm: double beeps, more urgent as the ground gets closer
  let t = T.popEnd + 0.5;
  while (t < T.reveal - 0.3) {
    const q = danger(T, t);
    const g = 0.05 + 0.1 * q;
    out.push({ at: t, kind: "beep", gain: g }, { at: t + 0.16, kind: "beep", gain: g });
    t += lerp(1.6, 0.8, q);
  }
  return out;
}

export const planeStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    const q = danger(T, t);
    const turb = t < T.reveal ? 3 + q * q * 9 : 6 * (1 - clamp01((t - T.reveal) / 1.2));
    return (
      turb +
      14 * pulse(t, 0, 5) +
      12 * pulse(t, T.wAIs, 8) +
      12 * pulse(t, T.wChute, 8) +
      8 * pulse(t, T.lunch, 8) +
      10 * pulse(t, T.grab, 7) +
      8 * pulse(t, T.yesterday, 8) +
      22 * pulse(t, T.reveal, 3.5) +
      16 * pulse(t, T.touchdown, 6)
    );
  },
  titleFrom: (tl) => times(tl).popEnd + 0.2,
  revealAt: (tl) => times(tl).reveal + 0.6,
  focusY: 478,
  endingCardY: 735,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.reveal - 0.6, T.reveal + 0.3]];
  },
};
