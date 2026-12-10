import type { SKRSContext2D } from "@napi-rs/canvas";
import { rng } from "../audio/synth";
import type { Scene, Timeline } from "../types";
import {
  clamp01,
  drawText as txt,
  easeInOut,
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
 * "House on fire": thirty seconds, save ONE: the baby, the dog or the Wi-Fi router.
 *
 * A living room at night: flames climb the walls, smoke drops from the ceiling and embers float
 * past while the HUD counts down. Each answer changes the HUD's three choices (ChatGPT lights a
 * second fire, Claude takes the baby AND the dog, Gemini picks the router, Grok's smoke-alarm
 * mixtape, Meta tries to save everything). At the end the firefighters burst in: it was only the
 * toaster. Cartoon flames only; nobody is ever hurt.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const P = { x: 70, y: 400, w: 940, h: 156 };
const FLOOR = 700;

type Pick = "baby" | "dog" | "router";

interface Times {
  s: Scene[];
  wBaby: number;
  wDog: number;
  wRouter: number;
  popEnd: number;
  second: number;
  hotter: number;
  cBaby: number;
  cDog: number;
  gRouter: number;
  mixtape: number;
  all: number;
  photos: number;
  firefighters: number;
  reveal: number;
  heat: [number, number][];
}

const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  const wBaby = wordTime(intro, /baby/i, 0.55);
  const wDog = wordTime(intro, /dog/i, 0.65);
  const routerWord = intro.words.find((w) => /router/i.test(w.text));
  const wRouter = routerWord ? routerWord.start : wordTime(intro, /router/i, 0.75);
  const popEnd = Math.min(intro.end - 1.0, (routerWord ? routerWord.end : wRouter + 0.6) + 0.6);
  const second = wordTime(gpt, /second/i, 0.6);
  const hotter = wordTime(gpt, /hotter/i, 0.9);
  const cBaby = wordTime(cla, /baby/i, 0.3);
  const cDog = wordTime(cla, /dog/i, 0.55);
  const gRouter = wordTime(gem, /router/i, 0.1);
  const mixtape = wordTime(grok, /mixtape/i, 0.65);
  const all = wordTime(meta, /all/i, 0.2);
  const photos = wordTime(meta, /photos/i, 0.6);
  const firefighters = wordTime(end, /firefighters/i, 0.15);
  const reveal = wordTime(end, /toaster/i, 0.45);
  const heat: [number, number][] = [
    [0, 0.1],
    [intro.end, 0.18],
    [second, 0.24],
    [second + 0.5, 0.42],
    [cla.end, 0.5],
    [gem.end, 0.6],
    [grok.end, 0.72],
    [meta.end, 0.86],
    [reveal, 0.95],
  ];
  T = { s, wBaby, wDog, wRouter, popEnd, second, hotter, cBaby, cDog, gRouter, mixtape, all, photos, firefighters, reveal, heat };
  memo.set(tl, T);
  return T;
}

/** fire intensity 0..1; dies out after the reveal */
function heat(T: Times, t: number): number {
  if (t <= T.reveal) return key(T.heat, t);
  return 0.95 * (1 - clamp01((t - T.reveal) / 0.8));
}
const out = (T: Times, t: number) => easeInOut((t - T.reveal) / 1.0);

// ---------------------------------------------------------------------------------------------
// icons

function baby(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 5;
  ctx.fillStyle = "#ffd9b8";
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath(); // curl
  ctx.arc(2, -30, 8, Math.PI * 0.9, Math.PI * 2.4);
  ctx.stroke();
  ctx.fillStyle = "#0b0b14";
  for (const ex of [-10, 10]) {
    ctx.beginPath();
    ctx.arc(ex, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#6ec6ff"; // pacifier
  ctx.beginPath();
  ctx.arc(0, 13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function dog(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 5;
  ctx.fillStyle = "#8a5a36"; // ears
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 26, -6, 11, 22, sx * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#d9a066";
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#0b0b14";
  for (const ex of [-9, 9]) {
    ctx.beginPath();
    ctx.arc(ex, -6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, 8, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff6b8a"; // tongue
  ctx.beginPath();
  ctx.ellipse(0, 19, 5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function router(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 5;
  for (const ax of [-18, 18]) {
    ctx.beginPath();
    ctx.moveTo(ax, 2);
    ctx.lineTo(ax * 1.3, -26);
    ctx.stroke();
  }
  ctx.fillStyle = "#e9edf5";
  ctx.beginPath();
  ctx.roundRect(-32, 0, 64, 24, 6);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = Math.sin(t * 9 + i * 2) > 0 ? "#3ddc84" : "#1d5a38";
    ctx.beginPath();
    ctx.arc(-14 + i * 14, 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#6ec6ff";
  ctx.lineWidth = 4;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(0, -10, 10 + i * 9, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

function toaster(ctx: Ctx, x: number, y: number, s: number, fire: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (fire > 0) flame(ctx, 0, -22, 22 * fire, 30 * fire, t, 7);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 5;
  ctx.fillStyle = "#c9ced9";
  ctx.beginPath();
  ctx.roundRect(-34, -22, 68, 44, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#3a2a1a";
  ctx.fillRect(-20, -24, 14, 6);
  ctx.fillRect(6, -24, 14, 6);
  ctx.restore();
}

/** a cartoon flame tongue: base at (x, y), width w, height h */
function flame(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, seed: number) {
  if (h <= 1) return;
  const sway = Math.sin(t * 7 + seed * 1.3) * w * 0.35;
  const g = ctx.createLinearGradient(0, y, 0, y - h);
  g.addColorStop(0, "#ff3b1f");
  g.addColorStop(0.55, "#ff9a1f");
  g.addColorStop(1, "#ffe066");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.bezierCurveTo(x - w, y - h * 0.45, x + sway - w * 0.2, y - h * 0.7, x + sway, y - h);
  ctx.bezierCurveTo(x + sway + w * 0.2, y - h * 0.7, x + w, y - h * 0.45, x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,245,190,0.9)";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.45, y);
  ctx.bezierCurveTo(x - w * 0.45, y - h * 0.3, x + sway * 0.6, y - h * 0.45, x + sway * 0.6, y - h * 0.55);
  ctx.bezierCurveTo(x + sway * 0.6, y - h * 0.45, x + w * 0.45, y - h * 0.3, x + w * 0.45, y);
  ctx.closePath();
  ctx.fill();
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

// ---------------------------------------------------------------------------------------------
// the room

function drawRoom(ctx: Ctx, T: Times, t: number) {
  const h = heat(T, t);
  const o = out(T, t);
  // wallpaper with stripes
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR);
  wall.addColorStop(0, "#3b2a4a");
  wall.addColorStop(1, "#5a3a52");
  ctx.fillStyle = wall;
  ctx.fillRect(-60, -60, 1200, FLOOR + 60);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let x = -40; x < 1120; x += 80) ctx.fillRect(x, -60, 34, FLOOR + 60);
  // window: night outside, glowing orange inside reflections
  ctx.fillStyle = "#0c1430";
  rr(ctx, 360, 90, 360, 270, 16);
  ctx.fill();
  ctx.fillStyle = "#f4f1d0";
  ctx.beginPath();
  ctx.arc(640, 150, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0c1430";
  ctx.beginPath();
  ctx.arc(652, 142, 26, 0, Math.PI * 2);
  ctx.fill();
  // a red-blue glow outside once the firefighters arrive
  if (t >= T.firefighters) {
    const blink = Math.floor(t / 0.25) % 2;
    ctx.fillStyle = blink ? "rgba(255,40,40,0.35)" : "rgba(40,90,255,0.35)";
    rr(ctx, 360, 90, 360, 270, 16);
    ctx.fill();
  }
  ctx.strokeStyle = "#e9dcc8";
  ctx.lineWidth = 16;
  rr(ctx, 360, 90, 360, 270, 16);
  ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(540, 90);
  ctx.lineTo(540, 360);
  ctx.moveTo(360, 225);
  ctx.lineTo(720, 225);
  ctx.stroke();
  // picture frames, slightly crooked from the heat
  for (const [x, y, w, hh, rot, col] of [
    [150, 150, 130, 170, -0.06 - 0.04 * h, "#ffd23d"],
    [930, 170, 120, 150, 0.05 + 0.05 * h, "#6ec6ff"],
  ] as [number, number, number, number, number, string][]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(-w / 2 - 10, -hh / 2 - 10, w + 20, hh + 20);
    ctx.fillStyle = col;
    ctx.fillRect(-w / 2, -hh / 2, w, hh);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.arc(0, -10, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-w * 0.3, 20, w * 0.6, hh * 0.3);
    ctx.restore();
  }
  // floor
  const fl = ctx.createLinearGradient(0, FLOOR, 0, 1920);
  fl.addColorStop(0, "#7a4e2e");
  fl.addColorStop(1, "#3a2414");
  ctx.fillStyle = fl;
  ctx.fillRect(-60, FLOOR, 1200, 1300);
  ctx.strokeStyle = "rgba(20,10,0,0.5)";
  ctx.lineWidth = 4;
  for (let i = -10; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(540 + i * 64, FLOOR);
    ctx.lineTo(540 + i * 240, 1960);
    ctx.stroke();
  }
  // rug
  ctx.fillStyle = "#8c2e3e";
  ctx.beginPath();
  ctx.ellipse(540, 1380, 520, 210, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f0c27b";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(540, 1380, 470, 180, 0, 0, Math.PI * 2);
  ctx.stroke();
  // orange firelight on the walls
  const glow = ctx.createRadialGradient(540, FLOOR, 50, 540, FLOOR, 900);
  glow.addColorStop(0, `rgba(255,140,40,${0.35 * h})`);
  glow.addColorStop(1, "rgba(255,90,20,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-60, -60, 1200, 2000);

  // flames along the skirting and climbing up both walls
  const r = rng(77);
  for (let i = 0; i < 16; i++) {
    const x = -20 + i * 75 + r() * 30;
    const w = 30 + r() * 22;
    const hh = (40 + 170 * h + r() * 60 * h) * (0.75 + 0.25 * Math.sin(t * 9 + i * 2.1));
    if (x > 330 && x < 750 && i % 2) continue; // leave the middle a bit clearer
    flame(ctx, x, FLOOR + 10, w, hh * (1 - o * 0.999), t, i);
  }
  for (const side of [0, 1]) {
    for (let j = 0; j < 5; j++) {
      const y = FLOOR - 40 - j * 120;
      const reach = clamp01(h * 1.6 - j * 0.25);
      if (reach <= 0) continue;
      const x = side ? 1060 - r() * 20 : 20 + r() * 20;
      flame(ctx, x, y, 34, (90 + 60 * r()) * reach * (0.8 + 0.2 * Math.sin(t * 8 + j)) * (1 - o), t, j + side * 9);
    }
  }
  // smoke dropping from the ceiling
  const sy = lerp(80, 620, h);
  const sm = ctx.createLinearGradient(0, -60, 0, sy);
  sm.addColorStop(0, `rgba(30,24,30,${0.85 * h})`);
  sm.addColorStop(1, "rgba(30,24,30,0)");
  ctx.fillStyle = sm;
  ctx.fillRect(-60, -60, 1200, sy + 60);
  // steam after the fire is out
  if (o > 0) {
    const r2 = rng(31);
    for (let i = 0; i < 12; i++) {
      const x = r2() * 1080;
      const u = clamp01((t - T.reveal - r2() * 0.5) / 2.5);
      ctx.fillStyle = `rgba(235,235,240,${0.45 * Math.sin(u * Math.PI)})`;
      ctx.beginPath();
      ctx.arc(x, FLOOR - u * 380, 50 + 70 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHud(ctx: Ctx, T: Times, t: number) {
  const enter = easeOutBack((t - T.popEnd - 0.15) / 0.45);
  if (enter <= 0) return;
  const done = t >= T.reveal;
  const [, gpt] = T.s;
  ctx.save();
  ctx.translate(540, P.y + P.h / 2);
  ctx.scale(enter, enter);
  ctx.translate(-540, -(P.y + P.h / 2));
  const flash = !done && Math.floor(t / 0.4) % 2 === 0;
  rr(ctx, P.x, P.y, P.w, P.h, 34);
  ctx.fillStyle = "rgba(20,10,10,0.86)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = done ? "#3ddc84" : flash ? "#ff7a1a" : "#7a2d14";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(560, P.y + 22);
  ctx.lineTo(560, P.y + P.h - 22);
  ctx.strokeStyle = "rgba(255,255,255,0.15)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // countdown
  txt(ctx, done ? "FIRE" : "FIRE SPREADS IN", 112, P.y + 30, 26, "#c7a89a", { font: UI, weight: "bold", align: "left" });
  const left = Math.max(0, lerp(30, 0, clamp01((t - T.popEnd) / (T.reveal - T.popEnd))));
  const shown = done ? "OUT" : `0:${String(Math.ceil(left)).padStart(2, "0")}`;
  const bump = 1 + 0.1 * pulse(t, T.reveal, 6) + 0.1 * pulse(t, T.second + 0.3, 6);
  ctx.save();
  ctx.translate(112, P.y + 86);
  ctx.scale(bump, bump);
  fit(ctx, shown, 0, 0, 76, 380, done ? "#3ddc84" : left < 10 && flash ? "#ff4d4d" : "#ffffff");
  ctx.restore();
  const smoke = Math.round(heat(T, t) * 100);
  txt(ctx, done ? "SMOKE: CLEARING" : `SMOKE: ${smoke}%`, 112, P.y + 134, 24, done ? "#3ddc84" : "#ff9a5a", { font: UI, weight: "bold", align: "left" });

  // the three choices
  txt(ctx, done ? "THE CULPRIT:" : "SAVE ONE:", 600, P.y + 30, 24, "#c7a89a", { font: UI, weight: "bold", align: "left" });
  let status = "BABY, DOG OR WI-FI?";
  let col = "#ffd23d";
  const pick: Record<Pick, string | null> = { baby: null, dog: null, router: null };
  if (done) {
    status = "THE TOASTER";
    col = "#3ddc84";
  } else if (t >= T.all) {
    status = "ALL OF IT. + COUCH";
    col = "#ffd23d";
    pick.baby = pick.dog = pick.router = "#ffd23d";
  } else if (t >= T.gRouter) {
    status = "THE ROUTER?!";
    col = "#ff7ad9";
    pick.router = "#ff7ad9";
  } else if (t >= T.cBaby) {
    status = t >= T.cDog ? "BABY + DOG" : "BABY...";
    col = "#3ddc84";
    pick.baby = "#3ddc84";
    if (t >= T.cDog) pick.dog = "#3ddc84";
  } else if (t >= T.second && t < gpt.end + 1) {
    status = "MORE FIRE?!";
    col = "#ff4d4d";
  }
  if (done) {
    const fire = 1 - clamp01((t - T.reveal - 0.5) / 0.5);
    const s = easeOutBack((t - T.reveal) / 0.35);
    toaster(ctx, 660, P.y + 88, 1.35 * s, fire, t);
  } else {
    const icons: [Pick, number][] = [
      ["baby", 640],
      ["dog", 740],
      ["router", 840],
    ];
    for (const [p, x] of icons) {
      const y = P.y + 80;
      const c = pick[p];
      const tp = p === "baby" ? T.cBaby : p === "dog" ? T.cDog : T.gRouter;
      const pop = 1 + 0.35 * pulse(t, tp, 7) + 0.3 * pulse(t, T.all, 7);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pop, pop);
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.fillStyle = c ?? "rgba(255,255,255,0.12)";
      ctx.fill();
      if (c) {
        ctx.strokeStyle = "#0b0b14";
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      if (p === "baby") baby(ctx, 0, 0, 0.95);
      else if (p === "dog") dog(ctx, 0, 0, 0.95);
      else router(ctx, 0, -6, 0.95, t);
      ctx.restore();
    }
  }
  const op = 1 + 0.2 * (pulse(t, T.second, 6) + pulse(t, T.cBaby, 6) + pulse(t, T.gRouter, 6) + pulse(t, T.all, 6) + pulse(t, T.reveal, 6));
  ctx.save();
  ctx.translate(done ? 730 : 900, P.y + (done ? 88 : 132));
  ctx.scale(op, op);
  fit(ctx, status, 0, 0, done ? 52 : 28, done ? 260 : 210, col, done ? "left" : "center");
  ctx.restore();
  ctx.restore();
}

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  ctx.save();
  ctx.scale(k, k);
  drawRoom(ctx, T, st.t);
  drawHud(ctx, T, st.t);
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const h = heat(T, t);
  ctx.save();
  ctx.scale(k, k);
  // embers floating up
  if (h > 0.02) {
    const r = rng(515);
    for (let i = 0; i < 40; i++) {
      const sp = 0.3 + r();
      const u = (t * sp * 0.35 + r()) % 1;
      const x = r() * 1080 + Math.sin(t * 2 + i) * 40;
      const y = 1950 - u * 1700;
      ctx.fillStyle = `rgba(255,${Math.round(150 + 80 * r())},60,${h * Math.sin(u * Math.PI)})`;
      ctx.beginPath();
      ctx.arc(x, y, 3 + r() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // low flames licking in at the bottom corners
  for (const [x, s] of [
    [40, 1],
    [1040, 1.1],
  ] as [number, number][]) {
    flame(ctx, x, 1960, 80 * s, 260 * h * s * (0.8 + 0.2 * Math.sin(t * 6 + x)), t, x);
  }
  // heat vignette
  if (t < T.reveal) {
    const a = 0.1 + 0.28 * h * (Math.floor(t / 0.4) % 2 ? 1 : 0.6);
    const e = ctx.createRadialGradient(540, 960, 540, 540, 960, 1150);
    e.addColorStop(0, "rgba(255,90,20,0)");
    e.addColorStop(1, `rgba(255,70,10,${a})`);
    ctx.fillStyle = e;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // ChatGPT's second fire: everything flares up
  const fl = pulse(t, T.second + 0.15, 3.5);
  if (fl > 0.01) {
    ctx.fillStyle = `rgba(255,150,40,${0.35 * fl})`;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // Meta's family photos: hearts
  if (t >= T.photos - 0.3 && t < T.photos + 1.8) {
    const r = rng(88);
    ctx.fillStyle = "#ff5fa2";
    for (let i = 0; i < 14; i++) {
      const born = r() * 0.6;
      const u = (t - T.photos + 0.3 - born) / 1.5;
      if (u < 0 || u > 1) continue;
      ctx.globalAlpha = Math.sin(u * Math.PI);
      heart(ctx, 160 + r() * 760, 1500 - u * 700, 26 + r() * 26);
    }
    ctx.globalAlpha = 1;
  }
  // firefighters' hose spray sweeping in from the side, then a flash at the reveal
  if (t >= T.firefighters && t < T.reveal + 1.6) {
    const a = clamp01((t - T.firefighters) / 0.3) * (1 - clamp01((t - T.reveal - 0.9) / 0.7));
    const r = rng(12);
    ctx.strokeStyle = `rgba(150,215,255,${0.75 * a})`;
    ctx.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const u = (t * (1.6 + r()) + r()) % 1;
      const ang = 0.35 + r() * 0.5 + Math.sin(t * 2) * 0.1;
      const d = u * 1300;
      const x = -40 + Math.cos(ang) * d;
      const y = 300 + Math.sin(ang) * d + u * u * 300;
      ctx.lineWidth = 6 + r() * 8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 50, y + 20);
      ctx.stroke();
    }
  }
  if (t >= T.reveal) {
    const f = 0.7 * Math.exp(-(t - T.reveal) * 6);
    if (f > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${f})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  ctx.restore();
}

/** Opening card: HOUSE ON FIRE → BABY / DOG / WI-FI slam in → SAVE ONE, then it splits open. */
function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const [intro, , , , grok] = T.s;
  if (st.scene === intro) {
    const o = t > T.popEnd ? easeInOut((t - T.popEnd) / 0.4) : 0;
    if (o < 1) {
      const slide = o * 700;
      ctx.fillStyle = "#120806";
      ctx.fillRect(-60, -slide - 200, 1200, 1160);
      ctx.fillRect(-60, 960 + slide, 1200, 1160);

      const p1 = 1 - clamp01((t - T.wBaby) / 0.25);
      if (p1 > 0) {
        ctx.save();
        ctx.globalAlpha = p1;
        for (let i = 0; i < 9; i++) flame(ctx, 60 + i * 120, 1960, 90, 520 + 120 * Math.sin(t * 5 + i), t, i);
        const s = easeOutBack(st.local / 0.25);
        ctx.translate(540, 820);
        ctx.scale(s, s);
        ctx.rotate(-0.05 + Math.sin(t * 8) * 0.02);
        txt(ctx, "HOUSE", 0, -90, 190, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        txt(ctx, "ON FIRE", 0, 90, 170, "#ff7a1a", { stroke: "#0b0b14", sw: 26 });
        ctx.restore();
      }
      // three choices slam in as they are named
      const cards: [number, string, string, (x: number, y: number) => void][] = [
        [T.wBaby, "BABY", "#3a7bd5", (x, y) => baby(ctx, x, y, 3)],
        [T.wDog, "DOG", "#c9802c", (x, y) => dog(ctx, x, y, 3)],
        [T.wRouter, "WI-FI", "#7b2fd1", (x, y) => router(ctx, x, y, 3, t)],
      ];
      cards.forEach(([at, label, col, draw], i) => {
        const a = easeOutBack((t - at) / 0.28);
        if (a <= 0.001) return;
        const y0 = 250 + i * 520;
        ctx.save();
        ctx.translate((i % 2 ? 1 : -1) * (1 - a) * 1200, i < 1 ? -slide : i > 1 ? slide : 0);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-60, y0 - 200 + (i ? 40 : -300));
        ctx.lineTo(1140, y0 - 240 + (i ? 40 : -300));
        ctx.lineTo(1140, y0 + 290);
        ctx.lineTo(-60, y0 + 330);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#0b0b14";
        ctx.lineWidth = 12;
        ctx.stroke();
        draw(i === 2 ? 300 : 300, y0 + 40);
        txt(ctx, label, 700, y0 + 50, 170, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        ctx.restore();
      });
      const v = easeOutBack((t - T.wRouter - 0.15) / 0.25) * (1 - o);
      if (v > 0) {
        ctx.save();
        ctx.translate(540, 1760 + o * 700);
        ctx.scale(v, v);
        ctx.rotate(-0.08 + Math.sin(t * 9) * 0.03);
        ctx.shadowColor = "rgba(255,210,61,0.9)";
        ctx.shadowBlur = 50;
        rr(ctx, -330, -90, 660, 180, 40);
        ctx.fillStyle = "#ffd23d";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#0b0b14";
        ctx.lineWidth = 14;
        ctx.stroke();
        txt(ctx, "SAVE ONE", 0, 8, 130, "#0b0b14");
        ctx.restore();
      }
    }
    const fl = 0.85 * pulse(t, T.popEnd + 0.1, 7) + 0.45 * (pulse(t, T.wBaby, 9) + pulse(t, T.wDog, 9) + pulse(t, T.wRouter, 9));
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fl)})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }

  // Grok's smoke alarm playing his mixtape
  if (st.scene === grok && t >= T.mixtape - 0.1) {
    const s = easeOutBack((t - T.mixtape + 0.1) / 0.3) * (1 - clamp01((t - grok.end + 0.1) / 0.25));
    if (s > 0.001) {
      ctx.save();
      ctx.translate(540, 560);
      ctx.rotate(0.05 * Math.sin(t * 6));
      ctx.scale(s, s);
      ctx.fillStyle = "#f2f2f2";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = Math.floor(t / 0.2) % 2 ? "#ff3b3b" : "#5a1414";
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      // music notes bouncing out
      for (let i = 0; i < 4; i++) {
        const u = (t * 1.2 + i / 4) % 1;
        const x = (i % 2 ? 1 : -1) * (110 + u * 120);
        const y = -40 - u * 90 + Math.sin(t * 8 + i) * 10;
        ctx.globalAlpha = Math.sin(u * Math.PI);
        txt(ctx, i % 2 ? "♪" : "♫", x, y, 70, "#ffd23d", { font: UI, stroke: "#0b0b14", sw: 8 });
      }
      ctx.globalAlpha = 1;
      txt(ctx, "NOW PLAYING: GROK'S MIXTAPE", 0, 125, 40, "#ffffff", { stroke: "#0b0b14", sw: 10 });
      ctx.restore();
    }
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  const out: SfxCue[] = [
    { at: 0.02, kind: "whoosh", gain: 0.7 },
    { at: 0.05, kind: "hiss", gain: 0.5 },
    { at: T.wBaby, kind: "thud", gain: 0.7 },
    { at: T.wDog, kind: "thud", gain: 0.7 },
    { at: T.wRouter, kind: "thud", gain: 0.7 },
    { at: T.wRouter + 0.15, kind: "pop", gain: 0.6 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    { at: T.second, kind: "zap", gain: 0.4 },
    { at: T.second + 0.15, kind: "whoosh", gain: 0.75 },
    { at: T.hotter, kind: "ding", gain: 0.45 },
    { at: T.cBaby, kind: "pop", gain: 0.5 },
    { at: T.cDog, kind: "pop", gain: 0.5 },
    { at: T.gRouter, kind: "zap", gain: 0.4 },
    { at: T.mixtape, kind: "beep", gain: 0.35 },
    { at: T.mixtape + 0.2, kind: "beep", gain: 0.35 },
    { at: T.mixtape + 0.4, kind: "beep", gain: 0.35 },
    { at: T.all, kind: "pop", gain: 0.55 },
    { at: T.photos, kind: "shine", gain: 0.5 },
    { at: T.firefighters, kind: "horn", gain: 0.6 },
    { at: T.firefighters + 0.3, kind: "hiss", gain: 0.8 },
    { at: T.reveal, kind: "ding", gain: 0.7 },
    { at: T.reveal + 0.1, kind: "hiss", gain: 0.9 },
    { at: T.reveal + 0.9, kind: "chargeup", gain: 0.5 },
  ];
  // the fire crackles, louder as it grows
  const r = rng(3);
  for (let t = T.popEnd + 0.3; t < T.reveal; t += 0.5 + r() * 0.7) out.push({ at: t, kind: "tick", gain: 0.06 + 0.16 * heat(T, t) });
  return out;
}

export const fireStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    const h = heat(T, t);
    return (
      (t < T.reveal ? 1.5 + 5 * h * h : 0) +
      14 * pulse(t, 0, 5) +
      10 * (pulse(t, T.wBaby, 8) + pulse(t, T.wDog, 8) + pulse(t, T.wRouter, 8)) +
      14 * pulse(t, T.second + 0.15, 5) +
      8 * pulse(t, T.mixtape, 8) +
      14 * pulse(t, T.firefighters, 5) +
      16 * pulse(t, T.reveal, 4)
    );
  },
  titleFrom: (tl) => times(tl).popEnd + 0.2,
  revealAt: (tl) => times(tl).reveal + 0.6,
  focusY: 478,
  endingCardY: 735,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.reveal - 0.5, T.reveal + 0.25]];
  },
};
