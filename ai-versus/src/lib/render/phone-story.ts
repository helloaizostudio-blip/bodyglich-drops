import type { SKRSContext2D } from "@napi-rs/canvas";
import { rng } from "../audio/synth";
import type { Scene, Timeline } from "../types";
import { clamp01, easeInOut, easeOut, easeOutBack, lerp, pulse, wordTime, type SfxCue, type StageState, type Story } from "./story";

/**
 * "Inside the phone at 1% battery".
 *
 * A giant battery drains for the whole video (the retention device), each AI's answer triggers a
 * word-synced gag in the world, the screen dies at 0% and a charger plugs in as the twist.
 */

type Ctx = SKRSContext2D;
const DISPLAY = "Lilita";
const UI = "Inter, 'DejaVu Sans', sans-serif";
const BAT = { x: 170, y: 436, w: 720, h: 178, r: 52 };

interface Times {
  s: Scene[];
  popEnd: number;
  bright: number;
  darker: number;
  lowPower: number;
  closeApps: number;
  tabsIn: number;
  tabsOut: number;
  nap: number;
  post: number;
  zero: number;
  reveal: number;
  plug: number;
  pct: [number, number][];
  dim: [number, number][];
}

const memo = new WeakMap<Timeline, Times>();
function times(tl: Timeline): Times {
  let T = memo.get(tl);
  if (T) return T;
  const s = tl.scenes;
  const [intro, gpt, cla, gem, grok, meta, end] = s;
  const pw = intro.words.find((w) => /percent/i.test(w.text));
  const popEnd = Math.min(intro.end - 1.5, (pw ? pw.end : intro.voiceStart + 1.6) + 0.2);
  const bright = wordTime(gpt, /maximum|max\b/i, 0.4);
  const darker = wordTime(gpt, /darker/i, 0.88);
  const lowPower = wordTime(cla, /mode/i, 0.12);
  const closeApps = wordTime(cla, /close/i, 0.3);
  const tabsIn = gem.start + 0.45;
  const tabsOut = wordTime(gem, /close/i, 0.78);
  const nap = wordTime(grok, /nap/i, 0.55);
  const post = wordTime(meta, /post/i, 0.4);
  const zero = end.voiceStart + 0.1;
  const reveal = wordTime(end, /charger/i, 0.4);
  const plug = reveal + 0.2;
  const pct: [number, number][] = [
    [0, 1],
    [intro.end, 0.9],
    [bright, 0.86],
    [bright + 0.5, 0.6],
    [gpt.end, 0.55],
    [cla.end, 0.5],
    [gem.end, 0.38],
    [grok.end, 0.22],
    [meta.end, 0.04],
    [zero, 0],
  ];
  const dim: [number, number][] = [
    [0, 0],
    [darker, 0],
    [darker + 0.35, 0.34],
    [lowPower, 0.34],
    [lowPower + 0.5, 0.22],
    [gem.end, 0.3],
    [nap, 0.3],
    [nap + 0.6, 0.44],
    [meta.end - 0.2, 0.56],
    [zero, 0.6],
    [zero + 0.25, 0.93],
    [plug, 0.93],
    [plug + 0.35, 0],
  ];
  T = { s, popEnd, bright, darker, lowPower, closeApps, tabsIn, tabsOut, nap, post, zero, reveal, plug, pct, dim };
  memo.set(tl, T);
  return T;
}

function key(frames: [number, number][], t: number): number {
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

const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const RED = [255, 64, 64];
const YELLOW = [255, 204, 0];
const GREEN = [52, 227, 107];

function stateColor(T: Times, t: number) {
  return t >= T.plug ? GREEN : t >= T.lowPower ? YELLOW : RED;
}

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function txt(
  ctx: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  o: { font?: string; stroke?: string; sw?: number; align?: CanvasTextAlign; weight?: string } = {},
) {
  ctx.font = `${o.weight ? `${o.weight} ` : ""}${size}px ${o.font ?? DISPLAY}`;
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

// ---------------------------------------------------------------------------------------------
// static world geometry

interface Path {
  pts: [number, number][];
  len: number;
  phase: number;
  speed: number;
}
const wallPaths: Path[] = (() => {
  const r = rng(4107);
  const out: Path[] = [];
  for (let i = 0; i < 16; i++) {
    let x = 40 + r() * 1000;
    let y = 250 + r() * 820;
    const pts: [number, number][] = [[x, y]];
    let len = 0;
    for (let j = 0; j < 5; j++) {
      const d = 70 + r() * 190;
      if (j % 2 === 0) x = Math.max(20, Math.min(1060, x + (r() < 0.5 ? -d : d)));
      else y = Math.max(240, Math.min(1120, y + (r() < 0.5 ? -d : d)));
      const p = pts[pts.length - 1];
      len += Math.abs(x - p[0]) + Math.abs(y - p[1]);
      pts.push([x, y]);
    }
    out.push({ pts, len, phase: r(), speed: 0.12 + r() * 0.2 });
  }
  return out;
})();

function pointOn(p: Path, u: number): [number, number] {
  let d = u * p.len;
  for (let i = 1; i < p.pts.length; i++) {
    const a = p.pts[i - 1],
      b = p.pts[i];
    const seg = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    if (d <= seg || i === p.pts.length - 1) {
      const f = seg ? Math.min(1, d / seg) : 0;
      return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
    }
    d -= seg;
  }
  return p.pts[0];
}

const TILE_COLORS = ["#ff5d73", "#ffa63d", "#35c8ff", "#8f6bff", "#3ddc97", "#ff7bd5", "#4f8cff", "#ffd23d", "#2fd6c4", "#b0b7ff"];
// a dock of app icons between the captions and the cast
const tiles = Array.from({ length: 10 }, (_, i) => ({ x: 75 + i * 103.3, y: 905, c: TILE_COLORS[i] }));
const TILE_SCALE = 0.72;

function glyph(ctx: Ctx, i: number, s: number) {
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = s * 0.12;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  switch (i % 5) {
    case 0: // chat bubble
      ctx.roundRect(-s * 0.42, -s * 0.34, s * 0.84, s * 0.58, s * 0.16);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, s * 0.2);
      ctx.lineTo(-s * 0.3, s * 0.44);
      ctx.lineTo(0, s * 0.2);
      ctx.fill();
      break;
    case 1: // play
      ctx.moveTo(-s * 0.26, -s * 0.36);
      ctx.lineTo(s * 0.4, 0);
      ctx.lineTo(-s * 0.26, s * 0.36);
      ctx.closePath();
      ctx.fill();
      break;
    case 2: // camera ring
      ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 3: // bars
      for (let b = 0; b < 3; b++) ctx.rect(-s * 0.36 + b * s * 0.28, s * 0.36 - (b + 1) * s * 0.22, s * 0.18, (b + 1) * s * 0.22);
      ctx.fill();
      break;
    default: // heart
      heart(ctx, 0, -s * 0.02, s * 0.42);
      ctx.fill();
  }
}

function heart(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.8);
  ctx.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s * 1.0, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.0, x + s * 1.3, y - s * 0.1, x, y + s * 0.8);
  ctx.closePath();
}

function bolt(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x + s * 0.15, y - s);
  ctx.lineTo(x - s * 0.55, y + s * 0.12);
  ctx.lineTo(x - s * 0.05, y + s * 0.12);
  ctx.lineTo(x - s * 0.2, y + s);
  ctx.lineTo(x + s * 0.55, y - s * 0.18);
  ctx.lineTo(x + s * 0.05, y - s * 0.18);
  ctx.closePath();
}

// ---------------------------------------------------------------------------------------------
// battery

function pctLabel(T: Times, t: number): string {
  if (t >= T.plug) return `${Math.min(9, Math.floor((t - T.plug) * 2.4) + 1)}%`;
  const p = key(T.pct, t);
  if (p >= 0.95) return "1%";
  if (p <= 0.004) return "0%";
  return `${p.toFixed(1)}%`;
}

function drawBattery(ctx: Ctx, T: Times, t: number) {
  const p = key(T.pct, t);
  const charging = t >= T.plug;
  const col = stateColor(T, t);
  const blink = charging ? 1 : 0.55 + 0.45 * Math.sin(t * (6 + (1 - p) * 10));
  const jit = !charging && p < 0.25 ? (0.25 - p) * 14 : 0;
  const jx = Math.sin(t * 61) * jit,
    jy = Math.cos(t * 53) * jit * 0.6;
  const pop = 1 + 0.08 * pulse(t, T.bright, 7) + 0.1 * pulse(t, T.plug, 6) + 0.05 * pulse(t, T.lowPower, 7);

  ctx.save();
  ctx.translate(BAT.x + BAT.w / 2 + jx, BAT.y + BAT.h / 2 + jy);
  ctx.scale(pop, pop);
  ctx.translate(-(BAT.x + BAT.w / 2), -(BAT.y + BAT.h / 2));

  // body + glow
  ctx.save();
  ctx.shadowColor = rgba(col, 0.85 * blink);
  ctx.shadowBlur = 60;
  rr(ctx, BAT.x, BAT.y, BAT.w, BAT.h, BAT.r);
  ctx.fillStyle = "rgba(6,10,26,0.9)";
  ctx.fill();
  ctx.restore();

  // liquid
  const frac = charging ? lerp(0.04, 0.6, easeOut((t - T.plug) / 1.8)) : 0.035 + p * 0.16;
  ctx.save();
  rr(ctx, BAT.x + 14, BAT.y + 14, BAT.w - 28, BAT.h - 28, BAT.r - 12);
  ctx.clip();
  const lx = BAT.x + 14 + frac * (BAT.w - 28);
  const g = ctx.createLinearGradient(0, BAT.y, 0, BAT.y + BAT.h);
  g.addColorStop(0, rgba(col.map((c) => Math.min(255, c + 60)), 0.95));
  g.addColorStop(1, rgba(col, 0.95));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(BAT.x, BAT.y);
  for (let y = BAT.y; y <= BAT.y + BAT.h; y += 10) ctx.lineTo(lx + Math.sin(y / 22 + t * 5) * 7 + Math.sin(y / 9 - t * 8) * 3, y);
  ctx.lineTo(BAT.x, BAT.y + BAT.h);
  ctx.closePath();
  ctx.fill();
  if (charging) {
    // energy streaks rushing in
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let i = 0; i < 6; i++) {
      const u = (t * 1.8 + i / 6) % 1;
      ctx.fillRect(BAT.x + BAT.w - u * BAT.w, BAT.y + 30 + i * 26, 70, 6);
    }
  }
  ctx.restore();

  // outline + terminal
  rr(ctx, BAT.x, BAT.y, BAT.w, BAT.h, BAT.r);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 12;
  ctx.stroke();
  rr(ctx, BAT.x + BAT.w + 2, BAT.y + 60, 34, BAT.h - 120, 12);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // percentage
  const label = pctLabel(T, t);
  const dead = !charging && p <= 0.004;
  txt(ctx, label, BAT.x + BAT.w / 2 + (charging ? 50 : 40), BAT.y + BAT.h / 2 + 8, 150, dead ? rgba(RED, 0.6 + 0.4 * Math.sin(t * 14)) : "#ffffff", {
    stroke: "#0b0b14",
    sw: 20,
  });
  if (charging) {
    ctx.save();
    ctx.shadowColor = "rgba(255,255,255,0.9)";
    ctx.shadowBlur = 30;
    bolt(ctx, BAT.x + 110, BAT.y + BAT.h / 2, 62);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // charger plug sliding in from the right
  if (t >= T.reveal) {
    const pp = easeOutBack((t - T.reveal) / 0.24);
    const px = BAT.x + BAT.w + 36 + (1 - pp) * 700;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#dfe6f5";
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(px + 120, BAT.y + BAT.h / 2);
    ctx.bezierCurveTo(px + 260, BAT.y + BAT.h / 2, px + 240, BAT.y + 330 + Math.sin(t * 3) * 14, px + 520, BAT.y + 360);
    ctx.stroke();
    rr(ctx, px, BAT.y + 46, 130, BAT.h - 92, 22);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#0b0b14";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = rgba(GREEN, t >= T.plug ? 1 : 0.2);
    ctx.beginPath();
    ctx.arc(px + 90, BAT.y + BAT.h / 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // shock ring
    const rt = t - T.plug;
    if (rt >= 0 && rt < 0.9) {
      ctx.strokeStyle = rgba(GREEN, 0.9 * (1 - rt / 0.9));
      ctx.lineWidth = 18 * (1 - rt / 0.9) + 2;
      ctx.beginPath();
      ctx.arc(BAT.x + BAT.w / 2, BAT.y + BAT.h / 2, 120 + rt * 1500, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------------------------------------
// layers

function back(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const p = key(T.pct, t);
  const charging = t >= T.plug;
  const col = stateColor(T, t);
  const energy = charging ? 2.6 : clamp01(p * 1.05 + 0.12);
  const [, gpt, cla, gem] = T.s;

  ctx.save();
  ctx.scale(k, k);

  // deep "inside the screen" backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 1920);
  bg.addColorStop(0, "#0c1440");
  bg.addColorStop(0.55, "#0a1030");
  bg.addColorStop(1, "#060b1a");
  ctx.fillStyle = bg;
  ctx.fillRect(-60, -60, 1200, 2040);
  const halo = ctx.createRadialGradient(540, 510, 60, 540, 510, 900);
  halo.addColorStop(0, rgba(col, 0.2 + 0.1 * Math.sin(t * 5)));
  halo.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(-60, -60, 1200, 1300);

  // circuit traces with travelling data pulses
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  for (const pth of wallPaths) {
    ctx.strokeStyle = `rgba(110,170,255,${0.1 + 0.07 * energy})`;
    ctx.beginPath();
    pth.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    const end = pth.pts[pth.pts.length - 1];
    ctx.fillStyle = "rgba(140,190,255,0.35)";
    ctx.fillRect(end[0] - 7, end[1] - 7, 14, 14);
    const u = (t * pth.speed * (0.4 + energy) + pth.phase) % 1;
    const [px, py] = pointOn(pth, u);
    ctx.save();
    ctx.shadowColor = rgba(col, 1);
    ctx.shadowBlur = 18;
    ctx.fillStyle = rgba(col.map((c) => Math.min(255, c + 80)), 0.4 + 0.5 * Math.min(1, energy));
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // floating app tiles (Claude closes them one by one)
  tiles.forEach((tile, i) => {
    const ct = T.closeApps + i * 0.14;
    const closing = t >= ct ? (t - ct) / 0.2 : 0;
    const bob = Math.sin(t * 1.4 + i * 1.7) * 9;
    ctx.save();
    ctx.translate(tile.x, tile.y + bob * 0.6);
    ctx.scale(TILE_SCALE, TILE_SCALE);
    if (closing >= 1) {
      ctx.setLineDash([12, 12]);
      ctx.strokeStyle = "rgba(160,180,255,0.22)";
      ctx.lineWidth = 4;
      rr(ctx, -60, -60, 120, 120, 30);
      ctx.stroke();
      ctx.setLineDash([]);
      // little puff
      const puff = (t - ct - 0.2) / 0.35;
      if (puff < 1) {
        ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - puff)})`;
        ctx.lineWidth = 6;
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (50 + puff * 40), Math.sin(ang) * (50 + puff * 40));
          ctx.lineTo(Math.cos(ang) * (70 + puff * 70), Math.sin(ang) * (70 + puff * 70));
          ctx.stroke();
        }
      }
    } else {
      const sc = closing > 0 ? 1 - easeInOut(closing) : 1;
      ctx.scale(sc, sc);
      ctx.rotate(closing * 1.2 + Math.sin(t + i) * 0.03);
      ctx.save();
      ctx.shadowColor = tile.c;
      ctx.shadowBlur = 26 * Math.min(1, energy + 0.2);
      rr(ctx, -60, -60, 120, 120, 30);
      ctx.fillStyle = tile.c;
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      rr(ctx, -60, -60, 120, 56, 30);
      ctx.fill();
      glyph(ctx, i, 74);
    }
    ctx.restore();
  });

  // circuit floor in perspective
  const floor = ctx.createLinearGradient(0, 1150, 0, 1920);
  floor.addColorStop(0, "#101a44");
  floor.addColorStop(1, "#070b1c");
  ctx.fillStyle = floor;
  ctx.fillRect(-60, 1150, 1200, 830);
  ctx.strokeStyle = rgba(col, 0.9);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-60, 1150);
  ctx.lineTo(1140, 1150);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = -9; i <= 9; i++) {
    ctx.strokeStyle = "rgba(120,160,255,0.2)";
    ctx.beginPath();
    ctx.moveTo(540 + i * 62, 1150);
    ctx.lineTo(540 + i * 270, 1930);
    ctx.stroke();
    const u = (t * (0.25 + 0.5 * energy) * (0.6 + ((i * 37) % 10) / 14) + Math.abs(i) * 0.137) % 1;
    const v = Math.pow(u, 1.8);
    const x = lerp(540 + i * 62, 540 + i * 270, v);
    const y = lerp(1150, 1930, v);
    ctx.save();
    ctx.shadowColor = rgba(col, 1);
    ctx.shadowBlur = 20;
    ctx.fillStyle = rgba(col.map((c) => Math.min(255, c + 70)), Math.min(1, 0.25 + energy * 0.7));
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + v * 16, 3 + v * 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let j = 0; j < 8; j++) {
    const y = 1150 + Math.pow(j / 7, 1.7) * 780;
    ctx.strokeStyle = "rgba(120,160,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(-60, y);
    ctx.lineTo(1140, y);
    ctx.stroke();
  }

  // rising charge motes
  const r = rng(91);
  for (let i = 0; i < 34; i++) {
    const x0 = r() * 1080,
      sp = 0.05 + r() * 0.1,
      ph = r(),
      sz = 4 + r() * 7;
    const u = (t * sp * (0.5 + energy * 1.4) + ph) % 1;
    const y = 1140 - u * 900;
    ctx.strokeStyle = rgba(col, (0.25 + 0.5 * Math.min(1, energy)) * Math.sin(u * Math.PI));
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 - sz, y);
    ctx.lineTo(x0 + sz, y);
    ctx.moveTo(x0, y - sz);
    ctx.lineTo(x0, y + sz);
    ctx.stroke();
  }

  drawBattery(ctx, T, t);

  // --- ChatGPT: brightness slider slammed to max ---
  if (st.scene === gpt && st.local > 0.35) {
    const a = easeOutBack((st.local - 0.35) / 0.3);
    const v = t < T.bright ? 0.35 : lerp(0.35, 1, easeOutBack((t - T.bright) / 0.22));
    const dead = t >= T.darker;
    ctx.save();
    ctx.translate(540, 668);
    ctx.scale(a, a);
    rr(ctx, -300, -24, 600, 48, 24);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fill();
    rr(ctx, -300, -24, 600 * Math.min(1, v), 48, 24);
    ctx.fillStyle = dead ? rgba(RED, 0.5 + 0.5 * Math.sin(t * 30)) : "#fff3b0";
    ctx.fill();
    ctx.save();
    ctx.shadowColor = "#fff3b0";
    ctx.shadowBlur = dead ? 0 : 40 * v;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-300 + 600 * Math.min(1, v), 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // sun icon
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + t;
      ctx.beginPath();
      ctx.moveTo(350 + Math.cos(ang) * 22, Math.sin(ang) * 22);
      ctx.lineTo(350 + Math.cos(ang) * 34, Math.sin(ang) * 34);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(350, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.restore();
    // "-0.3%" damage number
    const d = t - T.bright;
    if (d > 0.1 && d < 1.5) {
      ctx.save();
      ctx.globalAlpha = 1 - clamp01((d - 0.9) / 0.6);
      ctx.translate(820, 380 - d * 70);
      ctx.rotate(0.12);
      const s = easeOutBack((d - 0.1) / 0.2);
      ctx.scale(s, s);
      txt(ctx, "-0.3%", 0, 0, 92, "#ff5252", { stroke: "#0b0b14", sw: 16 });
      ctx.restore();
    }
  }

  // --- Claude: low power mode badge ---
  if (st.scene === cla && t >= T.lowPower) {
    const a = easeOutBack((t - T.lowPower) / 0.3);
    ctx.save();
    ctx.translate(540, 668);
    ctx.scale(a, a);
    ctx.shadowColor = rgba(YELLOW, 0.8);
    ctx.shadowBlur = 30;
    rr(ctx, -250, -32, 500, 64, 32);
    ctx.fillStyle = "#ffcc00";
    ctx.fill();
    ctx.shadowBlur = 0;
    txt(ctx, "LOW POWER MODE: ON", 0, 3, 40, "#1a1400");
    ctx.restore();
    const rt = t - T.lowPower;
    if (rt < 0.9) {
      ctx.strokeStyle = rgba(YELLOW, 0.8 * (1 - rt / 0.9));
      ctx.lineWidth = 14 * (1 - rt / 0.9) + 2;
      ctx.beginPath();
      ctx.arc(BAT.x + BAT.w / 2, BAT.y + BAT.h / 2, 120 + rt * 1300, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // --- Gemini: 47 open tabs, swiped away ---
  if (st.scene === gem && t >= T.tabsIn) {
    for (let i = 0; i < 13; i++) {
      const ap = easeOutBack((t - (T.tabsIn + i * 0.06)) / 0.22);
      if (ap <= 0) continue;
      const ot = t - (T.tabsOut + (12 - i) * 0.035);
      let x = 90 + i * 74,
        y = 1090 - i * 30,
        rot = -0.22 + i * 0.036,
        alpha = 1;
      if (ot > 0) {
        x += ot * 500 + ot * ot * 2800;
        y -= ot * 620;
        rot += ot * 5;
        alpha = 1 - clamp01(ot / 0.55);
      }
      if (alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y + Math.sin(t * 2 + i) * 5);
      ctx.rotate(rot);
      ctx.scale(ap, ap);
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      rr(ctx, -130, -85, 260, 170, 18);
      ctx.fillStyle = "#f4f6fb";
      ctx.fill();
      ctx.shadowColor = "transparent";
      rr(ctx, -130, -85, 260, 44, 18);
      ctx.fillStyle = TILE_COLORS[i % 10];
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (let d = 0; d < 3; d++) {
        ctx.beginPath();
        ctx.arc(-106 + d * 24, -63, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#c9d0e2";
      ctx.fillRect(-104, -22, 208, 14);
      ctx.fillRect(-104, 8, 150, 14);
      ctx.fillRect(-104, 38, 180, 14);
      ctx.restore();
    }
    const gone = t >= T.tabsOut + 0.3;
    const n = gone ? 0 : Math.min(47, Math.floor(1 + ((t - T.tabsIn) / 0.9) * 46));
    const a = easeOutBack((t - T.tabsIn) / 0.3) * (1 + 0.15 * pulse(t, T.tabsOut + 0.3, 8));
    ctx.save();
    ctx.translate(800, 668);
    ctx.scale(a, a);
    ctx.rotate(gone ? 0 : Math.sin(t * 16) * 0.04);
    rr(ctx, -150, -34, 300, 68, 34);
    ctx.fillStyle = gone ? "#34e36b" : "#ff3b3b";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.stroke();
    txt(ctx, `${n} TABS`, 0, 3, 46, "#ffffff", { stroke: "rgba(0,0,0,0.35)", sw: 8 });
    ctx.restore();
  }

  ctx.restore();
}

function front(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  const p = key(T.pct, t);
  const [, gpt, , , grok, meta] = T.s;
  ctx.save();
  ctx.scale(k, k);

  // --- ChatGPT: blinding brightness ---
  if (st.scene === gpt && t >= T.bright) {
    const hold = t < T.darker ? 0.2 : 0.2 * (1 - clamp01((t - T.darker) / 0.25));
    const a = 0.85 * pulse(t, T.bright, 5) + hold;
    if (a > 0.01) {
      const g = ctx.createRadialGradient(540, 560, 80, 540, 560, 1500);
      g.addColorStop(0, `rgba(255,255,240,${Math.min(1, a * 1.3)})`);
      g.addColorStop(1, `rgba(255,250,220,${a * 0.7})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1080, 1920);
    }
  }

  // --- Grok: nap time ---
  if (st.scene === grok && t >= T.nap) {
    const a = clamp01((t - T.nap) / 0.5);
    ctx.fillStyle = `rgba(30,40,140,${0.22 * a})`;
    ctx.fillRect(0, 0, 1080, 1920);
    // crescent moon
    ctx.save();
    ctx.translate(190, 760);
    ctx.scale(easeOutBack(a), easeOutBack(a));
    ctx.rotate(-0.3 + Math.sin(t) * 0.05);
    ctx.shadowColor = "rgba(255,240,170,0.9)";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "#ffe98a";
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0.6, Math.PI * 2 - 0.6);
    ctx.bezierCurveTo(10, -40, 10, 40, Math.cos(0.6) * 70, Math.sin(0.6) * 70);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const u = ((t - T.nap) * 0.55 + i / 3) % 1;
      const s = 60 + u * 80;
      ctx.save();
      ctx.globalAlpha = Math.sin(u * Math.PI);
      ctx.translate(760 + u * 170 + Math.sin(u * 9) * 18, 1010 - u * 330);
      ctx.rotate(-0.2 + u * 0.4);
      txt(ctx, "Z", 0, 0, s, "#ffffff", { stroke: "#27308c", sw: 14 });
      ctx.restore();
    }
  }

  // --- Meta: SOS notifications + hearts ---
  if (st.scene === meta && t >= T.post) {
    const labels = ["LOW BATTERY!", "PLUG US IN", "SOS!!", "HELP!!", "1% LEFT"];
    for (let i = 0; i < 12; i++) {
      const born = T.post + i * 0.24;
      const age = (t - born) / 2.3;
      if (age < 0 || age > 1) continue;
      const left = i % 2 === 0;
      const x = left ? 165 : 915;
      const y = 1320 - age * 700;
      const s = easeOutBack(age / 0.1) * (1 - clamp01((age - 0.85) / 0.15));
      ctx.save();
      ctx.translate(x + Math.sin(age * 9 + i) * 10, y);
      ctx.rotate((left ? -1 : 1) * 0.06);
      ctx.scale(s, s);
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      rr(ctx, -140, -40, 280, 80, 40);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#ff3b5c";
      ctx.beginPath();
      ctx.arc(-98, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      txt(ctx, "!", -98, 3, 38, "#ffffff");
      txt(ctx, labels[i % labels.length], 32, 3, 30, "#1b1b2a");
      ctx.restore();
    }
    for (let i = 0; i < 10; i++) {
      const u = ((t - T.post) * 0.5 + i * 0.1) % 1;
      const x = (i % 2 ? 300 : 780) + Math.sin(u * 7 + i) * 60;
      ctx.save();
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9;
      heart(ctx, x, 1250 - u * 600, 20 + (i % 3) * 8);
      ctx.fillStyle = i % 2 ? "#ff6fa5" : "#ff4d7a";
      ctx.fill();
      ctx.restore();
    }
  }

  // --- the dying screen: vignette darkness that grows with every scene ---
  const d = key(T.dim, t);
  if (d > 0.01) {
    const inner = d > 0.6 ? lerp(d * 0.28, d * 0.95, clamp01((d - 0.6) / 0.3)) : d * 0.28;
    const g = ctx.createRadialGradient(540, 1320, 240, 540, 1320, 1280);
    g.addColorStop(0, `rgba(2,3,10,${inner})`);
    g.addColorStop(1, `rgba(2,3,10,${Math.min(0.97, d * 1.4)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // red alarm pulse at the edges when nearly dead
  if (t < T.plug && p < 0.3 && t > T.s[0].end) {
    const a = (0.3 - p) * 1.1 * (0.5 + 0.5 * Math.sin(t * (6 + (0.3 - p) * 30)));
    const g = ctx.createRadialGradient(540, 960, 520, 540, 960, 1150);
    g.addColorStop(0, "rgba(255,30,30,0)");
    g.addColorStop(1, `rgba(255,30,30,${Math.min(0.55, a)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  // in the blackout only the battery survives
  if (d > 0.72) {
    ctx.save();
    ctx.globalAlpha = clamp01((d - 0.72) / 0.15);
    drawBattery(ctx, T, t);
    ctx.restore();
  }

  // --- charger: flash, green surge, sparks ---
  if (t >= T.plug) {
    const dt = t - T.plug;
    const fl = 0.75 * Math.exp(-dt * 6);
    if (fl > 0.01) {
      ctx.fillStyle = `rgba(210,255,225,${fl})`;
      ctx.fillRect(0, 0, 1080, 1920);
    }
    const wash = 0.22 * Math.exp(-dt * 1.2);
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, `rgba(60,255,140,${wash})`);
    g.addColorStop(1, "rgba(60,255,140,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    const r = rng(505);
    for (let i = 0; i < 54; i++) {
      const ang = Math.PI * (0.55 + r() * 0.95);
      const sp = 350 + r() * 1100;
      const life = 0.9 + r() * 0.8;
      const sz = 8 + r() * 12;
      const c = [GREEN, [255, 240, 120], [255, 255, 255]][i % 3];
      if (dt > life) continue;
      const x = BAT.x + BAT.w + 20 + Math.cos(ang) * sp * dt;
      const y = BAT.y + BAT.h / 2 + Math.sin(ang) * sp * dt * -1 + 900 * dt * dt;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(dt * (6 + i));
      ctx.globalAlpha = 1 - dt / life;
      bolt(ctx, 0, 0, sz);
      ctx.fillStyle = rgba(c, 1);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function top(ctx: Ctx, st: StageState, k: number) {
  const T = times(st.tl);
  const t = st.t;
  if (st.scene !== T.s[0]) return;
  const out = t > T.popEnd ? (t - T.popEnd) / 0.32 : 0;
  ctx.save();
  ctx.scale(k, k);
  if (out < 1) {
    const a = 1 - out;
    // blurred lock-screen feel
    ctx.fillStyle = `rgba(5,7,16,${0.9 * a})`;
    ctx.fillRect(0, 0, 1080, 1920);
    const inn = easeOutBack(st.local / 0.24);
    const s = (0.55 + 0.45 * inn) * (1 + out * out * 7);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(540, 900);
    ctx.scale(s, s);
    // red low-battery glyph
    const blink = 0.6 + 0.4 * Math.sin(t * 9);
    ctx.save();
    ctx.translate(0, -330);
    ctx.shadowColor = `rgba(255,50,50,${blink})`;
    ctx.shadowBlur = 50;
    rr(ctx, -110, -52, 220, 104, 26);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 12;
    ctx.stroke();
    rr(ctx, 116, -22, 20, 44, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    rr(ctx, -92, -34, 30, 68, 10);
    ctx.fillStyle = `rgba(255,59,59,${blink})`;
    ctx.fill();
    ctx.restore();
    // dialog
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 60;
    rr(ctx, -400, -215, 800, 430, 46);
    ctx.fillStyle = "#f4f4f7";
    ctx.fill();
    ctx.shadowColor = "transparent";
    txt(ctx, "Low Battery", 0, -112, 68, "#111118", { font: UI, weight: "700" });
    txt(ctx, "1% battery remaining", 0, -22, 46, "#5b5b66", { font: UI });
    ctx.fillStyle = "#d4d4dc";
    ctx.fillRect(-400, 62, 800, 3);
    txt(ctx, "Close", 0, 140, 56, "#0a7aff", { font: UI, weight: "600" });
    // a tap ring on "Close" right before the dive
    const tap = (t - (T.popEnd - 0.28)) / 0.28;
    if (tap > 0 && tap < 1) {
      ctx.strokeStyle = `rgba(10,122,255,${1 - tap})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 140, 30 + tap * 90, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const fl = 0.95 * pulse(t, T.popEnd + 0.12, 7);
  if (fl > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${fl})`;
    ctx.fillRect(0, 0, 1080, 1920);
  }
  ctx.restore();
}

function cues(tl: Timeline): SfxCue[] {
  const T = times(tl);
  const out: SfxCue[] = [
    { at: 0.02, kind: "beep", gain: 0.7 },
    { at: T.popEnd, kind: "zap", gain: 0.6 },
    { at: T.bright, kind: "shine", gain: 0.6 },
    { at: T.darker, kind: "powerdown", gain: 0.35 },
    { at: T.lowPower, kind: "ding", gain: 0.55 },
    { at: T.tabsOut, kind: "whoosh", gain: 0.7 },
    { at: T.tabsOut + 0.35, kind: "ding", gain: 0.4 },
    { at: T.nap, kind: "powerdown", gain: 0.25 },
    { at: T.zero + 0.05, kind: "powerdown", gain: 0.8 },
    { at: T.plug, kind: "thud", gain: 0.9 },
    { at: T.plug + 0.05, kind: "chargeup", gain: 0.75 },
  ];
  for (let i = 0; i < 10; i++) out.push({ at: T.closeApps + i * 0.14 + 0.18, kind: "pop", gain: 0.3 });
  for (let i = 0; i < 13; i++) out.push({ at: T.tabsIn + i * 0.06, kind: "pop", gain: 0.16 });
  for (let i = 0; i < 6; i++) out.push({ at: T.post + i * 0.24, kind: "ding", gain: 0.3 });
  // heartbeat tick that speeds up as the battery dies
  let t = T.popEnd + 0.8;
  while (t < T.zero) {
    const prog = (t - T.popEnd) / (T.zero - T.popEnd);
    out.push({ at: t, kind: "tick", gain: 0.1 + 0.22 * prog });
    t += lerp(1.0, 0.34, prog * prog);
  }
  return out;
}

export const phoneStory: Story = {
  back,
  front,
  top,
  shake(st) {
    const T = times(st.tl);
    const t = st.t;
    const p = key(T.pct, t);
    return (
      12 * pulse(t, T.popEnd + 0.1, 6) +
      10 * pulse(t, T.bright, 6) +
      7 * pulse(t, T.darker, 8) +
      6 * pulse(t, T.tabsOut, 8) +
      9 * pulse(t, T.zero, 5) +
      28 * pulse(t, T.plug, 5) +
      (t < T.zero && p < 0.2 ? (0.2 - p) * 14 : 0)
    );
  },
  titleFrom: (tl) => times(tl).popEnd + 0.15,
  revealAt: (tl) => times(tl).plug,
  focusY: 525,
  endingCardY: 785,
  cues,
  musicGaps: (tl) => {
    const T = times(tl);
    return [[T.zero, T.plug]];
  },
};

