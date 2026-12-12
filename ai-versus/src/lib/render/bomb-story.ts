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
 * "Red or blue wire": a cartoon bomb, sixty seconds, five AIs, one pair of scissors.
 *
 * A dim warehouse with a swinging lamp and red warning lights. The HUD *is* the bomb's panel:
 * an LED countdown on the left, the red and blue wires on the right. ChatGPT cuts both (the timer
 * speeds up), Claude reads the manual, Gemini snips red (nothing happens), Grok spots a
 * "made by ChatGPT" sticker, Meta wants one last group photo. At zero Claude pulls the battery:
 * the display goes blank. Nothing ever explodes.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const P = { x: 70, y: 400, w: 940, h: 156 };
const FLOOR = 720;

interface Times {
  s: Scene[];
  wRed: number;
  wBlue: number;
  popEnd: number;
  both: number;
  faster: number;
  manual: number;
  snip: number;
  sticker: number;
  made: number;
  cheese: number;
  battery: number;
  reveal: number;
  timer: [number, number][];
}

const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  const wRed = wordTime(intro, /red/i, 0.45);
  const blueWord = intro.words.find((w) => /blue/i.test(w.text));
  const wBlue = blueWord ? blueWord.start : wordTime(intro, /blue/i, 0.55);
  const popEnd = Math.min(1.8, intro.end - 1.2, (blueWord ? blueWord.end : wBlue + 0.5) + 0.6);
  const both = wordTime(gpt, /both/i, 0.3);
  const faster = wordTime(gpt, /faster/i, 0.9);
  const manual = wordTime(cla, /manual/i, 0.4);
  const snip = wordTime(gem, /snip/i, 0.95);
  const sticker = wordTime(grok, /sticker/i, 0.4);
  const made = wordTime(grok, /chatgpt/i, 0.85);
  const cheese = wordTime(meta, /cheese/i, 0.92);
  const battery = wordTime(end, /battery/i, 0.45);
  const reveal = battery;
  // countdown shown on the LED (seconds); ChatGPT's double cut knocks 15 s off
  const tail = reveal - (faster + 0.3);
  const timer: [number, number][] = [
    [0, 60],
    [popEnd, 60],
    [faster, Math.max(tail + 15, 20)],
    [faster + 0.3, tail],
    [reveal, 0.4],
  ];
  T = { s, wRed, wBlue, popEnd, both, faster, manual, snip, sticker, made, cheese, battery, reveal, timer };
  memo.set(tl, T);
  return T;
}

const tension = (T: Times, t: number) => clamp01((Math.min(t, T.reveal) - T.popEnd) / (T.reveal - T.popEnd));
const safe = (T: Times, t: number) => easeInOut((t - T.reveal) / 0.9);

function fit(ctx: Ctx, s: string, x: number, y: number, size: number, maxW: number, fill: string, align: CanvasTextAlign = "left") {
  ctx.font = `${size}px Lilita`;
  const w = ctx.measureText(s).width;
  const sz = w > maxW ? (size * maxW) / w : size;
  txt(ctx, s, x, y, sz, fill, { stroke: "#0b0b14", sw: Math.max(6, sz * 0.18), align });
}

function heart(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.45, y - s, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.4, x, y + s * 0.35);
  ctx.fill();
}

/** classic round cartoon bomb */
function bombIcon(ctx: Ctx, x: number, y: number, s: number, t: number, lit = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 6;
  ctx.fillStyle = "#2a2d3e";
  ctx.beginPath();
  ctx.arc(0, 10, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath();
  ctx.ellipse(-22, -12, 14, 22, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a4f66";
  ctx.fillRect(-16, -62, 32, 20);
  ctx.strokeRect(-16, -62, 32, 20);
  ctx.strokeStyle = "#c8a46a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.quadraticCurveTo(20, -90, 40, -84);
  ctx.stroke();
  if (lit) {
    const f = 0.7 + 0.3 * Math.sin(t * 30);
    ctx.fillStyle = "#ffd23d";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 6;
      ctx.beginPath();
      ctx.arc(40 + Math.cos(a) * 12 * f, -84 + Math.sin(a) * 12 * f, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath();
    ctx.arc(40, -84, 8 * f, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------

function drawWarehouse(ctx: Ctx, T: Times, t: number) {
  const q = tension(T, t);
  const sf = safe(T, t);
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR);
  wall.addColorStop(0, "#14161f");
  wall.addColorStop(1, "#2a2d3e");
  ctx.fillStyle = wall;
  ctx.fillRect(-60, -60, 1200, FLOOR + 60);
  // corrugated wall
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  for (let x = -40; x < 1120; x += 46) ctx.fillRect(x, 0, 20, FLOOR);
  // stacked crates on both sides
  const crate = (x: number, y: number, w: number) => {
    ctx.fillStyle = "#8a6238";
    ctx.strokeStyle = "#2b1a0c";
    ctx.lineWidth = 6;
    ctx.fillRect(x, y, w, w);
    ctx.strokeRect(x, y, w, w);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + w);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y + w);
    ctx.stroke();
  };
  crate(-20, FLOOR - 200, 200);
  crate(30, FLOOR - 360, 160);
  crate(900, FLOOR - 220, 220);
  crate(940, FLOOR - 380, 160);
  // floor
  const fl = ctx.createLinearGradient(0, FLOOR, 0, 1920);
  fl.addColorStop(0, "#3a3d4e");
  fl.addColorStop(1, "#15161f");
  ctx.fillStyle = fl;
  ctx.fillRect(-60, FLOOR, 1200, 1300);
  // hazard tape on the floor
  ctx.save();
  ctx.beginPath();
  ctx.rect(-60, FLOOR + 40, 1200, 36);
  ctx.clip();
  ctx.fillStyle = "#f5c518";
  ctx.fillRect(-60, FLOOR + 40, 1200, 36);
  ctx.fillStyle = "#15151c";
  for (let x = -100; x < 1180; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR + 76);
    ctx.lineTo(x + 30, FLOOR + 40);
    ctx.lineTo(x + 60, FLOOR + 40);
    ctx.lineTo(x + 30, FLOOR + 76);
    ctx.fill();
  }
  ctx.restore();
  // swinging lamp + its cone of light
  const sw = Math.sin(t * 1.4) * (0.12 + 0.12 * q) * (1 - sf);
  ctx.save();
  ctx.translate(540, -20);
  ctx.rotate(sw);
  ctx.strokeStyle = "#0b0b14";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 120);
  ctx.stroke();
  const cone = ctx.createLinearGradient(0, 140, 0, 1500);
  cone.addColorStop(0, `rgba(255,236,170,${0.35 + 0.15 * sf})`);
  cone.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(-50, 150);
  ctx.lineTo(50, 150);
  ctx.lineTo(520, 1500);
  ctx.lineTo(-520, 1500);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3b3f55";
  ctx.beginPath();
  ctx.moveTo(-60, 160);
  ctx.lineTo(60, 160);
  ctx.lineTo(30, 115);
  ctx.lineTo(-30, 115);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff1c0";
  ctx.beginPath();
  ctx.arc(0, 160, 18, 0, Math.PI);
  ctx.fill();
  ctx.restore();
  // rotating red warning beacons in the corners (green once safe)
  for (const x of [120, 960]) {
    const a = t * 5 + x;
    ctx.save();
    ctx.translate(x, 70);
    const g = ctx.createRadialGradient(0, 0, 5, 0, 0, 420);
    const c = sf > 0.5 ? "61,220,132" : "255,40,40";
    g.addColorStop(0, `rgba(${c},0.55)`);
    g.addColorStop(1, `rgba(${c},0)`);
    ctx.rotate(a);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 420, -0.3, 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = sf > 0.5 ? "#3ddc84" : "#ff3b3b";
    ctx.beginPath();
    ctx.arc(x, 70, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function wire(ctx: Ctx, y: number, color: string, cut: number, t: number) {
  // a wavy cable across the right half of the panel; `cut` 0..1 opens a gap in the middle
  const x0 = 600;
  const x1 = 990;
  const mid = (x0 + x1) / 2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  const seg = (a: number, b: number, dy: number) => {
    ctx.beginPath();
    for (let x = a; x <= b; x += 6) {
      const yy = y + Math.sin(x / 26 + t * 0.6) * 7 + dy * ((x - (dy > 0 ? a : b)) / 60) ** 2 * 0;
      if (x === a) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  };
  if (cut <= 0) seg(x0, x1, 0);
  else {
    const gap = 55 * cut;
    ctx.save();
    seg(x0, mid - gap, 0);
    seg(mid + gap, x1, 0);
    ctx.restore();
    // copper ends + a little spark
    ctx.fillStyle = "#e3a35a";
    for (const x of [mid - gap, mid + gap]) {
      ctx.beginPath();
      ctx.arc(x, y + Math.sin(x / 26 + t * 0.6) * 7, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHud(ctx: Ctx, T: Times, t: number) {
  const enter = easeOutBack((t - T.popEnd - 0.15) / 0.45);
  if (enter <= 0) return;
  const done = t >= T.reveal;
  ctx.save();
  ctx.translate(540, P.y + P.h / 2);
  ctx.scale(enter, enter);
  ctx.translate(-540, -(P.y + P.h / 2));
  const beepRate = lerp(1, 6, tension(T, t));
  const blink = !done && Math.sin(t * Math.PI * 2 * beepRate) > 0;
  rr(ctx, P.x, P.y, P.w, P.h, 26);
  ctx.fillStyle = "#3a3f52";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = done ? "#3ddc84" : blink ? "#ff3b3b" : "#0b0b14";
  ctx.stroke();
  // screws
  ctx.fillStyle = "#8b93b8";
  for (const [x, y] of [
    [P.x + 22, P.y + 22],
    [P.x + P.w - 22, P.y + 22],
    [P.x + 22, P.y + P.h - 22],
    [P.x + P.w - 22, P.y + P.h - 22],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // LED screen
  rr(ctx, 110, P.y + 22, 420, 112, 14);
  ctx.fillStyle = "#0a0608";
  ctx.fill();
  const sec = key(T.timer, Math.min(t, T.reveal));
  const mm = Math.floor(sec / 60);
  const ss = Math.floor(sec % 60);
  const cs = Math.floor((sec % 1) * 100);
  const sf = safe(T, t);
  let led = `${mm}:${String(ss).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  if (done) led = sf > 0.4 ? "--:--" : "0:00.40";
  const sp = 1 + 0.12 * pulse(t, T.faster, 6);
  ctx.save();
  ctx.translate(320, P.y + 80);
  ctx.scale(sp, sp);
  ctx.font = `bold 78px ${UI}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = done ? "#3ddc84" : "#ff2a2a";
  ctx.shadowBlur = 24;
  ctx.fillStyle = done ? "#3ddc84" : sec < 10 && blink ? "#ffffff" : "#ff3b3b";
  ctx.fillText(led, 0, 0);
  ctx.restore();
  if (t >= T.faster && t < T.reveal) {
    const a = clamp01((t - T.faster) / 0.2) * (t < T.s[1].end + 1 ? 1 : 0);
    if (a > 0) txt(ctx, "x2 SPEED", 320, P.y + 147, 24, `rgba(255,210,61,${a})`, { font: UI, weight: "bold" });
  }
  // the wires
  const [, gpt] = T.s;
  const cutBoth = clamp01((t - T.both) / 0.2) * (t < gpt.end + 0.6 ? 1 : 0);
  const redCut = Math.max(cutBoth, clamp01((t - T.snip) / 0.2));
  const blueCut = cutBoth;
  txt(ctx, done ? "BATTERY: REMOVED" : "CUT ONE:", 600, P.y + 26, 22, done ? "#3ddc84" : "#c9cee6", { font: UI, weight: "bold", align: "left" });
  wire(ctx, P.y + 66, "#ff3b3b", redCut, t);
  wire(ctx, P.y + 112, "#3b8bff", blueCut, t);
  // status sticker on the panel
  let status = "";
  let col = "#ffd23d";
  if (done) {
    status = "SAFE";
    col = "#3ddc84";
  } else if (t >= T.made) {
    status = "MADE BY CHATGPT";
    col = "#7ef0c5";
  } else if (t >= T.snip && t < T.s[3].end + 1) {
    status = "...NOTHING?";
    col = "#ff7ad9";
  } else if (t >= T.both && t < gpt.end + 0.6) {
    status = "BOTH?!";
    col = "#ff4d4d";
  }
  if (status) {
    const s = easeOutBack(
      (t - (done ? T.reveal : t >= T.made ? T.made : t >= T.snip ? T.snip : T.both)) / 0.25,
    );
    ctx.save();
    ctx.translate(880, P.y + 150);
    ctx.rotate(-0.06);
    ctx.scale(s, s);
    ctx.font = `44px Lilita`;
    const w = Math.min(330, ctx.measureText(status).width + 36);
    rr(ctx, -w / 2, -26, w, 52, 12);
    ctx.fillStyle = "#0b0b14";
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.stroke();
    fit(ctx, status, 0, 2, 34, w - 24, col, "center");
    ctx.restore();
  }
  ctx.restore();
}

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  ctx.save();
  ctx.scale(k, k);
  drawWarehouse(ctx, T, st.t);
  drawHud(ctx, T, st.t);
  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const q = tension(T, t);
  ctx.save();
  ctx.scale(k, k);
  // red pulse with each beep, faster as time runs out
  if (t < T.reveal && t > T.popEnd) {
    const rate = lerp(1, 6, q);
    const b = Math.max(0, Math.sin(t * Math.PI * 2 * rate));
    const e = ctx.createRadialGradient(540, 960, 560, 540, 960, 1150);
    e.addColorStop(0, "rgba(255,30,30,0)");
    e.addColorStop(1, `rgba(255,30,30,${(0.08 + 0.25 * q) * b})`);
    ctx.fillStyle = e;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // Meta's group photo: a camera flash + hearts
  const fl = pulse(t, T.cheese + 0.1, 5);
  if (fl > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${0.85 * fl})`;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  if (t >= T.cheese - 1.2 && t < T.cheese + 1.4) {
    const r = rng(88);
    ctx.fillStyle = "#ff5fa2";
    for (let i = 0; i < 12; i++) {
      const born = r() * 0.6;
      const u = (t - T.cheese + 1.2 - born) / 1.6;
      if (u < 0 || u > 1) continue;
      ctx.globalAlpha = Math.sin(u * Math.PI);
      heart(ctx, 160 + r() * 760, 1500 - u * 700, 24 + r() * 26);
    }
    ctx.globalAlpha = 1;
  }
  // the battery comes out: a big "click", the battery flies off, relief
  if (t >= T.reveal) {
    const dt = t - T.reveal;
    const f = 0.6 * Math.exp(-dt * 6);
    if (f > 0.01) {
      ctx.fillStyle = `rgba(200,255,220,${f})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    if (dt < 1.6) {
      const x = 760 + dt * 420;
      const y = 470 - dt * 520 + dt * dt * 420;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(dt * 9);
      ctx.fillStyle = "#3ddc84";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 6;
      rr(ctx, -50, -24, 100, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c9cee6";
      ctx.fillRect(50, -10, 12, 20);
      txt(ctx, "9V", 0, 2, 34, "#0b0b14");
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Opening card: a lit bomb, then RED vs BLUE slam in, then it splits open. */
function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  ctx.save();
  ctx.scale(k, k);
  const [intro, , cla, , grok] = T.s;
  if (st.scene === intro) {
    const o = t > T.popEnd ? easeInOut((t - T.popEnd) / 0.4) : 0;
    if (o < 1) {
      const slide = o * 620;
      ctx.fillStyle = "#0a0b10";
      ctx.fillRect(-slide - 300, -200, 840, 2320);
      ctx.fillRect(540 + slide, -200, 840, 2320);
      const p1 = 1 - clamp01((t - T.wRed) / 0.25);
      if (p1 > 0) {
        ctx.save();
        ctx.globalAlpha = p1;
        const s = easeOutBack(st.local / 0.3);
        bombIcon(ctx, 540, 720, 3.2 * s, t);
        ctx.translate(540, 1250);
        ctx.scale(s, s);
        ctx.rotate(-0.05 + Math.sin(t * 8) * 0.02);
        txt(ctx, "60 SECONDS", 0, 0, 150, "#ff3b3b", { stroke: "#0b0b14", sw: 24 });
        ctx.restore();
      }
      const sides: [number, string, string, number][] = [
        [T.wRed, "RED", "#c4161c", -1],
        [T.wBlue, "BLUE", "#1f5fd1", 1],
      ];
      for (const [at, label, col, dir] of sides) {
        const a = easeOutBack((t - at) / 0.28);
        if (a <= 0.001) continue;
        ctx.save();
        ctx.translate(dir * (slide + (1 - a) * 700), 0);
        ctx.fillStyle = col;
        ctx.beginPath();
        if (dir < 0) {
          ctx.moveTo(-300, -200);
          ctx.lineTo(600, -200);
          ctx.lineTo(480, 2120);
          ctx.lineTo(-300, 2120);
        } else {
          ctx.moveTo(600, -200);
          ctx.lineTo(1380, -200);
          ctx.lineTo(1380, 2120);
          ctx.lineTo(480, 2120);
        }
        ctx.closePath();
        ctx.fill();
        const cx = dir < 0 ? 262 : 818;
        // a fat wire with a pair of scissors hovering
        ctx.strokeStyle = dir < 0 ? "#ff6b6b" : "#6ea8ff";
        ctx.lineWidth = 46;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 180, 860);
        ctx.bezierCurveTo(cx - 60, 760, cx + 60, 960, cx + 180, 860);
        ctx.stroke();
        txt(ctx, "✂", cx, 720 + Math.sin(t * 6) * 14, 150, "#ffffff", { font: UI, stroke: "#0b0b14", sw: 10 });
        txt(ctx, label, cx, 1150, 170, "#ffffff", { stroke: "#0b0b14", sw: 26 });
        ctx.restore();
      }
      const v = easeOutBack((t - T.wBlue - 0.12) / 0.25) * (1 - o);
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
        txt(ctx, "OR", 0, 8, 120, "#0b0b14");
        ctx.restore();
      }
    }
    const fl = 0.85 * pulse(t, T.popEnd + 0.1, 7) + 0.5 * (pulse(t, T.wRed, 9) + pulse(t, T.wBlue, 9));
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, fl)})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }
  // Claude's manual
  if (st.scene === cla && t >= T.manual) {
    const s = easeOutBack((t - T.manual) / 0.3) * (1 - clamp01((t - cla.end + 0.1) / 0.25));
    if (s > 0.001) {
      ctx.save();
      ctx.translate(540, 600);
      ctx.rotate(-0.04);
      ctx.scale(s, s);
      ctx.fillStyle = "#fffaf0";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 6;
      ctx.fillRect(-220, -110, 440, 220);
      ctx.strokeRect(-220, -110, 440, 220);
      ctx.fillStyle = "#c4161c";
      ctx.fillRect(-220, -110, 440, 50);
      txt(ctx, "BOMB MANUAL", 0, -84, 36, "#ffffff", { stroke: "#0b0b14", sw: 8 });
      txt(ctx, "PAGE 1 OF 400", 0, -10, 44, "#1b2a6b");
      txt(ctx, "Step 1: stay calm", 0, 55, 36, "#1b2a6b", { font: UI, weight: "bold" });
      ctx.restore();
    }
  }
  // Grok's sticker
  if (st.scene === grok && t >= T.sticker) {
    const s = easeOutBack((t - T.sticker) / 0.3) * (1 - clamp01((t - grok.end + 0.1) / 0.25));
    if (s > 0.001) {
      ctx.save();
      ctx.translate(540, 600);
      ctx.rotate(0.06);
      ctx.scale(s, s);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#0b0b14";
      ctx.lineWidth = 6;
      rr(ctx, -230, -90, 460, 180, 26);
      ctx.fill();
      ctx.stroke();
      txt(ctx, "MADE BY", 0, -36, 52, "#0b0b14");
      if (t >= T.made) {
        const z = easeOutBack((t - T.made) / 0.25);
        ctx.save();
        ctx.scale(z, z);
        txt(ctx, "CHATGPT", 0, 36, 84, "#10a37f", { stroke: "#0b0b14", sw: 14 });
        ctx.restore();
      } else txt(ctx, "...", 0, 36, 70, "#0b0b14");
      ctx.restore();
    }
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  const out: SfxCue[] = [
    { at: 0.02, kind: "zap", gain: 0.5 },
    { at: 0.05, kind: "hiss", gain: 0.55 },
    { at: T.wRed, kind: "thud", gain: 0.75 },
    { at: T.wBlue, kind: "thud", gain: 0.75 },
    { at: T.popEnd, kind: "whoosh", gain: 0.8 },
    { at: T.both, kind: "zap", gain: 0.45 },
    { at: T.both + 0.1, kind: "zap", gain: 0.45 },
    { at: T.faster, kind: "chargeup", gain: 0.4 },
    { at: T.manual, kind: "pop", gain: 0.5 },
    { at: T.snip, kind: "zap", gain: 0.5 },
    { at: T.sticker, kind: "pop", gain: 0.5 },
    { at: T.made, kind: "ding", gain: 0.55 },
    { at: T.cheese + 0.1, kind: "shine", gain: 0.6 },
    { at: T.reveal, kind: "powerdown", gain: 0.9 },
    { at: T.reveal + 0.05, kind: "pop", gain: 0.7 },
    { at: T.reveal + 0.9, kind: "chargeup", gain: 0.5 },
  ];
  // the bomb's beep, speeding up
  let t = T.popEnd + 0.3;
  while (t < T.reveal - 0.1) {
    const q = tension(T, t);
    out.push({ at: t, kind: "beep", gain: 0.06 + 0.12 * q });
    t += 1 / lerp(1, 6, q);
  }
  return out;
}

export const bombStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    const q = tension(T, t);
    return (
      (t < T.reveal ? 1 + 4 * q * q : 0) +
      14 * pulse(t, 0, 5) +
      12 * (pulse(t, T.wRed, 8) + pulse(t, T.wBlue, 8)) +
      12 * pulse(t, T.both, 6) +
      10 * pulse(t, T.snip, 7) +
      8 * pulse(t, T.made, 8) +
      18 * pulse(t, T.reveal, 4)
    );
  },
  titleFrom: (tl) => times(tl).popEnd + 0.2,
  revealAt: (tl) => times(tl).reveal + 0.6,
  focusY: 478,
  endingCardY: 735,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.reveal - 1.6, T.reveal + 0.2]];
  },
};
