import { loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import path from "node:path";
import type { Scene, Timeline } from "../types";
import { clamp01, drawText as txt, easeOutBack, pulse, roundRectPath as rr, type SfxCue, type StageState, type Story } from "./story";

/**
 * "AI TIER LIST": full-screen tier board (S/A/B/C/F). One item slams into the board on frame 0
 * (the hook), then each AI places one item into a tier while its avatar and a word-synced caption
 * sit under the board. Ends with a twist item. A loud, colourful look unlike the stage or the chat.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const TIERS = [
  { k: "S", c: "#ff5c6c" },
  { k: "A", c: "#ff9f43" },
  { k: "B", c: "#ffd23d" },
  { k: "C", c: "#7ed957" },
  { k: "F", c: "#4ea8ff" },
];
const NAMES: Record<string, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", grok: "Grok", meta: "Meta AI" };
const COLORS: Record<string, string> = { chatgpt: "#10a37f", claude: "#d97757", gemini: "#8b6cff", grok: "#e8e8e8", meta: "#1877f2" };

const avatars: Record<string, Image> = {};
for (const id of Object.keys(NAMES))
  loadImage(path.resolve(process.cwd(), "assets/avatars", `${id}.png`))
    .then((im) => (avatars[id] = im))
    .catch(() => undefined);

export interface TierCfg {
  title: string;
  /** item slammed in on frame 0 */
  hook: { label: string; tier: number };
  /** one item per speaking position; `at` is a word regex where it lands */
  items: { label: string; tier: number; at: RegExp }[];
  /** final twist item, lands when the outro word matches */
  twist: { label: string; tier: number; at: RegExp };
  prompt: string;
  /** panel heading during the intro */
  intro?: string;
}

const clean = (w: Scene["words"]) => w.filter((x) => !x.text.startsWith("[") && !/\]$/.test(x.text));

function landTime(sc: Scene, re: RegExp, frac: number) {
  const w = sc.words.find((x) => re.test(x.text));
  return w ? w.start : sc.voiceStart + (sc.voiceEnd - sc.voiceStart) * frac;
}

interface Placed {
  label: string;
  tier: number;
  at: number;
  by?: string;
}
const memo = new WeakMap<Timeline, Placed[]>();
function placements(tl: Timeline, cfg: TierCfg): Placed[] {
  const m = memo.get(tl);
  if (m) return m;
  const s = tl.scenes;
  const out: Placed[] = [{ label: cfg.hook.label, tier: cfg.hook.tier, at: 0.15 }];
  cfg.items.forEach((it, i) => {
    const sc = s[i + 1];
    if (sc) out.push({ label: it.label, tier: it.tier, at: landTime(sc, it.at, 0.6), by: sc.characterId });
  });
  const end = s[s.length - 1];
  out.push({ label: cfg.twist.label, tier: cfg.twist.tier, at: landTime(end, cfg.twist.at, 0.7) });
  memo.set(tl, out);
  return out;
}

const BOARD = { x: 40, y: 230, w: 1000, rowH: 170, label: 150 };

function card(ctx: Ctx, label: string, x: number, y: number, w: number, h: number, by?: string) {
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = by ? COLORS[by] : "#0b0b14";
  ctx.stroke();
  ctx.font = `bold 34px ${UI}`;
  // wrap into max 3 lines
  const words = label.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    const t = cur ? cur + " " + wd : wd;
    if (ctx.measureText(t).width > w - 30 && cur) {
      lines.push(cur);
      cur = wd;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  const lh = 38;
  const top = y + h / 2 - ((lines.length - 1) * lh) / 2;
  lines.slice(0, 3).forEach((l, i) => txt(ctx, l, x + w / 2, top + i * lh, 32, "#0b0b14", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 }));
}

function makeTop(cfg: TierCfg) {
  return function top(ctx: Ctx, st: StageState, k: number) {
    const t = st.t;
    const tl = st.tl;
    const places = placements(tl, cfg);
    ctx.save();
    ctx.scale(k, k);
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, "#1b1036");
    g.addColorStop(1, "#0d0a1f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    // title
    txt(ctx, cfg.title, 540, 120, 84, "#ffd23d", { stroke: "#0b0b14", sw: 16 });
    txt(ctx, "ranked by 5 AIs", 540, 190, 36, "#c9c2ff", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    // board rows
    TIERS.forEach((tr, i) => {
      const y = BOARD.y + 30 + i * BOARD.rowH;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(BOARD.x, y, BOARD.w, BOARD.rowH - 10);
      ctx.fillStyle = tr.c;
      rr(ctx, BOARD.x, y, BOARD.label, BOARD.rowH - 10, 14);
      ctx.fill();
      txt(ctx, tr.k, BOARD.x + BOARD.label / 2, y + (BOARD.rowH - 10) / 2 + 4, 96, "#0b0b14", { stroke: "rgba(0,0,0,0)", sw: 0 });
    });
    // placed cards, per tier left to right
    const perTier: Record<number, number> = {};
    for (const p of places) {
      if (t < p.at - 0.35) continue;
      const slot = perTier[p.tier] ?? 0;
      perTier[p.tier] = slot + 1;
      const cw = 270;
      const ch = BOARD.rowH - 34;
      const tx = BOARD.x + BOARD.label + 16 + slot * (cw + 12);
      const ty = BOARD.y + 30 + p.tier * BOARD.rowH + 12;
      // fly in from above, slam
      const u = clamp01((t - (p.at - 0.35)) / 0.35);
      const e = easeOutBack(u);
      const sx = 540 - cw / 2;
      const sy = -200;
      const x = sx + (tx - sx) * e;
      const y = sy + (ty - sy) * e;
      const rot = (1 - u) * 0.4;
      ctx.save();
      ctx.translate(x + cw / 2, y + ch / 2);
      ctx.rotate(rot);
      const sc = 1 + 0.25 * pulse(t, p.at, 8);
      ctx.scale(sc, sc);
      card(ctx, p.label, -cw / 2, -ch / 2, cw, ch, p.by);
      ctx.restore();
      // slam flash
      const f = 0.4 * pulse(t, p.at, 9);
      if (f > 0.02) {
        ctx.fillStyle = `rgba(255,255,255,${f})`;
        ctx.fillRect(BOARD.x, ty - 12, BOARD.w, BOARD.rowH - 10);
      }
    }
    // speaker panel under the board
    const sc = st.scene;
    const panelY = BOARD.y + 30 + 5 * BOARD.rowH + 20;
    rr(ctx, 40, panelY, 1000, 1880 - panelY - 120, 30);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fill();
    const who = sc.kind === "response" ? sc.characterId : undefined;
    if (who) {
      const im = avatars[who];
      ctx.save();
      ctx.beginPath();
      ctx.arc(150, panelY + 110, 80, 0, Math.PI * 2);
      ctx.fillStyle = "#2a2d3e";
      ctx.fill();
      ctx.clip();
      if (im) ctx.drawImage(im, 70, panelY + 30, 160, 160);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(150, panelY + 110, 80, 0, Math.PI * 2);
      ctx.lineWidth = 8;
      ctx.strokeStyle = COLORS[who];
      ctx.stroke();
      txt(ctx, NAMES[who], 260, panelY + 70, 52, COLORS[who], { align: "left", stroke: "#0b0b14", sw: 10 });
    } else {
      txt(ctx, sc.index === 0 ? cfg.intro ?? "RATE MY EXCUSE" : "FINAL RANKING", 540, panelY + 70, 52, "#ffd23d", { stroke: "#0b0b14", sw: 10 });
    }
    // word-synced caption: last ~9 spoken words
    const spoken = clean(sc.words).filter((w) => w.start <= t + 0.05);
    const cap = spoken.slice(-9).map((w) => w.text).join(" ");
    ctx.font = `bold 54px ${UI}`;
    const words = cap.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const wd of words) {
      const tt = cur ? cur + " " + wd : wd;
      if (ctx.measureText(tt).width > 900 && cur) {
        lines.push(cur);
        cur = wd;
      } else cur = tt;
    }
    if (cur) lines.push(cur);
    lines.slice(-2).forEach((l, i) => txt(ctx, l, 540, panelY + (who ? 260 : 170) + i * 66, 54, "#ffffff", { font: UI, weight: "bold", stroke: "#0b0b14", sw: 6 }));
    // bottom prompt
    rr(ctx, 120, 1790, 840, 90, 45);
    ctx.fillStyle = "#ffd23d";
    ctx.fill();
    ctx.font = "44px Lilita";
    const w = ctx.measureText(cfg.prompt).width;
    txt(ctx, cfg.prompt, 540, 1838, w > 780 ? (44 * 780) / w : 44, "#0b0b14", { stroke: "rgba(0,0,0,0)", sw: 0 });
    ctx.restore();
  };
}

export function makeTierStory(cfg: TierCfg): Story {
  const noop = () => undefined;
  return {
    fullscreen: true,
    back: noop,
    front: noop,
    top: makeTop(cfg),
    shake: () => 0,
    titleFrom: () => 9999,
    revealAt: (tl) => tl.scenes[tl.scenes.length - 1].end - 2,
    focusY: 478,
    endingCardY: 735,
    cues: (tl): SfxCue[] => placements(tl, cfg).map((p) => ({ at: Math.max(0.02, p.at), kind: "thud" as const, gain: 0.6 })),
    musicGaps: () => [],
  };
}

export const excuseTierStory = makeTierStory({
  title: "LATE EXCUSES",
  hook: { label: "\"I'm outside\" (still in bed)", tier: 4 },
  items: [
    { label: "\"Traffic\" (lives 2 min away)", tier: 4, at: /^F[.,!]?$/ },
    { label: "\"My alarm didn't ring\"", tier: 0, at: /^S[.,!]?$/ },
    { label: "\"I helped a stranger\"", tier: 1, at: /^A[.,!]?$/ },
    { label: "\"5 more minutes\"", tier: 3, at: /^C[.,!]?$/ },
    { label: "\"I missed you too much\"", tier: 0, at: /^S[.,!]?$/ },
  ],
  twist: { label: "The truth: you overslept", tier: 2, at: /truth|overslept/i },
  prompt: "COMMENT YOUR BEST EXCUSE",
});

export const wakeTierStory = makeTierStory({
  title: "WAKE-UP HACKS",
  intro: "HOW DO YOU WAKE UP?",
  hook: { label: "Snooze button x9", tier: 4 },
  items: [
    { label: "10 alarms, 1 min apart", tier: 4, at: /^F[.,!?]?$/ },
    { label: "Phone across the room", tier: 3, at: /^C[.,!?]?$/ },
    { label: "Sleep before midnight", tier: 1, at: /^A[.,!?]?$/ },
    { label: "Mom yelling your name", tier: 0, at: /^S[.,!?]?$/ },
    { label: "Meta AI calling every 5 min", tier: 0, at: /^S[.,!?]?$/ },
  ],
  twist: { label: "You, watching this at 2 AM", tier: 4, at: /^2$|truth/i },
  prompt: "COMMENT YOUR WAKE-UP TRICK",
});

export const moneyTierStory = makeTierStory({
  title: "SAVING MONEY",
  intro: "HOW DO YOU SAVE?",
  hook: { label: "Coffee shop every day", tier: 4 },
  items: [
    { label: "Cancel apps you forgot about", tier: 1, at: /^A[.,!?]?$/ },
    { label: "Buying stuff \"on sale\"", tier: 4, at: /^F[.,!?]?$/ },
    { label: "A budget you actually follow", tier: 0, at: /^S[.,!?]?$/ },
    { label: "Never going out", tier: 2, at: /^B[.,!?]?$/ },
    { label: "Give Meta AI your money", tier: 0, at: /^S[.,!?]?$/ },
  ],
  twist: { label: "You, ordering takeout tonight", tier: 4, at: /^takeout/i },
  prompt: "COMMENT YOUR BEST MONEY TIP",
});
