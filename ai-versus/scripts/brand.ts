/**
 * Channel branding (profile picture + banner) drawn from the character library.
 *   npx tsx scripts/brand.ts "Botmoral" "5 AIs. 1 impossible choice."
 */
import fs from "node:fs";
import path from "node:path";
import { createCanvas, GlobalFonts, loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import { getCharacters } from "../src/lib/pipeline/library";
import { ASSETS_DIR, APP_ROOT, getStore } from "../src/lib/store";
import { CHARACTER_ORDER, type CharacterId, type Expression } from "../src/lib/types";

GlobalFonts.registerFromPath(path.join(ASSETS_DIR, "fonts", "LilitaOne-Regular.ttf"), "Lilita");
const NAME = process.argv[2] ?? "Botmoral";
const TAG = process.argv[3] ?? "5 AIs. 1 impossible choice.";
const OUT = path.join(APP_ROOT, "brand");

type Sprite = { img: Image; ax: number; ay: number; body: number };

async function sprites(expr: Partial<Record<CharacterId, Expression>>) {
  const chars = await getCharacters();
  const out = {} as Record<CharacterId, Sprite>;
  for (const id of CHARACTER_ORDER) {
    const c = chars[id];
    const ref = c.sprites[expr[id] ?? "happy"] ?? c.sprites.neutral!;
    out[id] = { img: await loadImage(await getStore().localPath(ref.key)), ax: c.anchor!.x, ay: c.anchor!.y, body: c.anchor!.bodyHeight };
  }
  return out;
}

function drawChar(ctx: SKRSContext2D, s: Sprite, x: number, feetY: number, h: number, rot = 0) {
  const k = h / s.body;
  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(rot);
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = h * 0.05;
  ctx.shadowOffsetY = h * 0.02;
  ctx.drawImage(s.img, -s.ax * k, -s.ay * k, s.img.width * k, s.img.height * k);
  ctx.restore();
}

function text(ctx: SKRSContext2D, s: string, x: number, y: number, size: number, fill: string | CanvasGradient, stroke: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.font = `${size}px Lilita`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = size * 0.12;
  ctx.shadowOffsetY = size * 0.06;
  ctx.strokeStyle = "#0b0b18";
  ctx.lineWidth = stroke;
  ctx.strokeText(s, 0, 0);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = fill;
  ctx.fillText(s, 0, 0);
  ctx.restore();
}

/** red-vs-blue split background with light rays and sparkles */
function splitBackdrop(ctx: SKRSContext2D, W: number, H: number, cx: number, cy: number, tilt: number) {
  const g1 = ctx.createLinearGradient(0, 0, W, H);
  g1.addColorStop(0, "#ff3d5a");
  g1.addColorStop(1, "#8a0f2c");
  const g2 = ctx.createLinearGradient(W, 0, 0, H);
  g2.addColorStop(0, "#3d7bff");
  g2.addColorStop(1, "#1a1f8f");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx + tilt, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  ctx.lineTo(cx - tilt, H);
  ctx.closePath();
  ctx.fillStyle = g2;
  ctx.fill();
  ctx.restore();
  // rays
  ctx.save();
  ctx.translate(cx, cy);
  const R = Math.hypot(W, H);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R, a, a + Math.PI / 30);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.min(W, H) * 0.55);
  glow.addColorStop(0, "rgba(255,240,180,0.55)");
  glow.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-W, -H, W * 2, H * 2);
  ctx.restore();
  // divider bolt
  ctx.save();
  ctx.strokeStyle = "#ffe14d";
  ctx.lineWidth = Math.max(6, W * 0.006);
  ctx.shadowColor = "#ffe14d";
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.moveTo(cx + tilt, 0);
  ctx.lineTo(cx - tilt, H);
  ctx.stroke();
  ctx.restore();
}

function sparkles(ctx: SKRSContext2D, W: number, H: number, n: number, seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const x = r() * W,
      y = r() * H,
      sz = (4 + r() * 14) * (W / 1600);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(0, -sz * 2);
    ctx.quadraticCurveTo(0, 0, sz * 2, 0);
    ctx.quadraticCurveTo(0, 0, 0, sz * 2);
    ctx.quadraticCurveTo(0, 0, -sz * 2, 0);
    ctx.quadraticCurveTo(0, 0, 0, -sz * 2);
    ctx.fill();
    ctx.restore();
  }
}

async function profile() {
  const S = 800;
  const c = createCanvas(S, S);
  const ctx = c.getContext("2d");
  splitBackdrop(ctx, S, S, S / 2, S * 0.42, 60);
  sparkles(ctx, S, S, 22, 7);
  const sp = await sprites({ chatgpt: "happy", claude: "happy", gemini: "neutral", grok: "happy", meta: "happy" });
  // back row, then front trio (faces are what reads at 48 px)
  const H = 610;
  drawChar(ctx, sp.chatgpt, 135, 905, H * 0.92, -0.08);
  drawChar(ctx, sp.meta, 665, 905, H * 0.92, 0.08);
  drawChar(ctx, sp.claude, 268, 960, H, -0.04);
  drawChar(ctx, sp.grok, 532, 960, H, 0.04);
  drawChar(ctx, sp.gemini, 400, 1010, H * 1.05, 0);
  // name plate
  const g = ctx.createLinearGradient(0, 120, 0, 220);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#ffe14d");
  text(ctx, NAME.toUpperCase(), S / 2, 168, 104, g, 20, -0.05);
  fs.writeFileSync(path.join(OUT, "pfp.png"), c.toBuffer("image/png"));
  // circle-crop preview (how YouTube shows it)
  const p = createCanvas(S, S);
  const pc = p.getContext("2d");
  pc.fillStyle = "#0f0f0f";
  pc.fillRect(0, 0, S, S);
  pc.beginPath();
  pc.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
  pc.clip();
  pc.drawImage(c, 0, 0);
  fs.writeFileSync(path.join(OUT, "pfp-circle-preview.png"), p.toBuffer("image/png"));
}

async function banner() {
  const W = 2560,
    H = 1440;
  // YouTube's "safe on all devices" area: 1546 x 423, centred
  const SX = (W - 1546) / 2,
    SY = (H - 423) / 2;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  splitBackdrop(ctx, W, H, W / 2, H / 2, 160);
  sparkles(ctx, W, H, 80, 21);
  const sp = await sprites({ chatgpt: "confused", claude: "happy", gemini: "neutral", grok: "happy", meta: "sad" });
  // cast: three on the left, two on the right; the middle 760 px stays clear for the title
  const H1 = 330;
  const feet = SY + 423 + 14;
  drawChar(ctx, sp.chatgpt, SX + 90, feet, H1 * 0.95, -0.07);
  drawChar(ctx, sp.claude, SX + 225, feet, H1, -0.03);
  drawChar(ctx, sp.gemini, SX + 360, feet + 6, H1 * 1.02, 0.02);
  drawChar(ctx, sp.grok, SX + 1546 - 270, feet, H1, 0.03);
  drawChar(ctx, sp.meta, SX + 1546 - 105, feet, H1 * 0.95, 0.07);
  const g = ctx.createLinearGradient(0, SY + 60, 0, SY + 220);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#ffe14d");
  text(ctx, NAME.toUpperCase(), W / 2 + 10, SY + 140, 160, g, 30, -0.03);
  text(ctx, TAG.toUpperCase().replace(/\bAIS\b/g, "AIs"), W / 2 + 10, SY + 270, 52, "#ffffff", 14);
  // "NEW EVERY DAY" pill
  ctx.save();
  ctx.translate(W / 2 + 10, SY + 360);
  ctx.beginPath();
  ctx.roundRect(-250, -32, 500, 64, 32);
  ctx.fillStyle = "#ffe14d";
  ctx.fill();
  ctx.strokeStyle = "#0b0b18";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.font = "38px Lilita";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#0b0b18";
  ctx.fillText("WHO WOULD YOU SAVE?", 0, 3);
  ctx.restore();
  fs.writeFileSync(path.join(OUT, "banner.png"), c.toBuffer("image/png"));
  // preview with the safe area outlined
  ctx.setLineDash([24, 18]);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 6;
  ctx.strokeRect(SX, SY, 1546, 423);
  fs.writeFileSync(path.join(OUT, "banner-safe-area-preview.png"), c.toBuffer("image/png"));
}

fs.mkdirSync(OUT, { recursive: true });
await profile();
await banner();
console.log(`wrote ${OUT}/pfp.png and ${OUT}/banner.png`);
