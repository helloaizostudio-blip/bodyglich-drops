import { loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import path from "node:path";
import type { Scene, Timeline } from "../types";
import { clamp01, drawText as txt, easeOutBack, pulse, roundRectPath as rr, type SfxCue, type StageState, type Story } from "./story";

/**
 * "AI JUDGES": a talent-show panel. The thing being judged (a text you sent) sits in a phone
 * bubble at the top from frame 0; five judge seats below each flip up a score card when that AI
 * says its number. A live average counts up. Ends with a twist reply bubble.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const NAMES: Record<string, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", grok: "Grok", meta: "Meta AI" };
const COLORS: Record<string, string> = { chatgpt: "#10a37f", claude: "#d97757", gemini: "#8b6cff", grok: "#e8e8e8", meta: "#1877f2" };

const avatars: Record<string, Image> = {};
for (const id of [...Object.keys(NAMES), "roommate"])
  loadImage(path.resolve(process.cwd(), "assets/avatars", `${id}.png`))
    .then((im) => (avatars[id] = im))
    .catch(() => undefined);

export interface JudgeCfg {
  title: string;
  /** what is being judged: a text bubble */
  sent: string;
  sentMeta: string;
  contact?: string;
  /** score per speaking position, and the word that reveals it */
  scores: { score: string; at: RegExp }[];
  twist: { name: string; text: string; at: RegExp };
  prompt: string;
}

const clean = (w: Scene["words"]) => w.filter((x) => !x.text.startsWith("[") && !/\]$/.test(x.text));

interface Reveal {
  who: string;
  score: string;
  at: number;
}
const memo = new WeakMap<Timeline, { reveals: Reveal[]; twistAt: number }>();
function plan(tl: Timeline, cfg: JudgeCfg) {
  const m = memo.get(tl);
  if (m) return m;
  const s = tl.scenes;
  const reveals: Reveal[] = [];
  cfg.scores.forEach((c, i) => {
    const sc = s[i + 1];
    if (!sc) return;
    const w = sc.words.find((x) => c.at.test(x.text));
    reveals.push({ who: sc.characterId!, score: c.score, at: w ? w.start : sc.voiceStart + (sc.voiceEnd - sc.voiceStart) * 0.4 });
  });
  const end = s[s.length - 1];
  const tw = end.words.find((x) => cfg.twist.at.test(x.text));
  const out = { reveals, twistAt: tw ? tw.start : end.end - 3 };
  memo.set(tl, out);
  return out;
}

function bubble(ctx: Ctx, text: string, _x: number, y: number, mine: boolean, scale: number) {
  let size = 72;
  ctx.font = `bold ${size}px ${UI}`;
  while (ctx.measureText(text).width > 700 && size > 40) {
    size -= 2;
    ctx.font = `bold ${size}px ${UI}`;
  }
  const w = ctx.measureText(text).width + 90;
  const cx = mine ? 950 - w / 2 : 130 + w / 2;
  ctx.save();
  ctx.translate(cx, y);
  ctx.scale(scale, scale);
  rr(ctx, -w / 2, -65, w, 130, 50);
  ctx.fillStyle = mine ? "#2f7cf6" : "#e9e9eb";
  ctx.fill();
  txt(ctx, text, 0, 4, size, mine ? "#ffffff" : "#111", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
  ctx.restore();
}

function makeTop(cfg: JudgeCfg) {
  return function top(ctx: Ctx, st: StageState, k: number) {
    const t = st.t;
    const { reveals, twistAt } = plan(st.tl, cfg);
    ctx.save();
    ctx.scale(k, k);
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, "#3b0d5c");
    g.addColorStop(1, "#120624");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    // spotlight rays
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = "#ffd23d";
    for (let i = 0; i < 7; i++) {
      const a = -0.9 + i * 0.3 + Math.sin(t * 0.6) * 0.05;
      ctx.beginPath();
      ctx.moveTo(540, -50);
      ctx.lineTo(540 + Math.sin(a) * 2400 - 80, 2000);
      ctx.lineTo(540 + Math.sin(a) * 2400 + 80, 2000);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    txt(ctx, cfg.title, 540, 110, 80, "#ffd23d", { stroke: "#0b0b14", sw: 16 });
    txt(ctx, "judged by 5 AIs", 540, 180, 36, "#e3c9ff", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });

    // phone card with the text
    rr(ctx, 90, 230, 900, 470, 44);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#0b0b14";
    ctx.stroke();
    txt(ctx, cfg.contact ?? "Crush 💗", 540, 290, 40, "#111", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    ctx.fillStyle = "#ddd";
    ctx.fillRect(110, 325, 860, 3);
    const pop = 1 + 0.25 * Math.max(0, 1 - t / 0.3);
    bubble(ctx, cfg.sent, 680, 430, true, pop);
    txt(ctx, cfg.sentMeta, 820, 520, 30, "#888", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    if (t >= twistAt) {
      const u = clamp01((t - twistAt) / 0.35);
      bubble(ctx, cfg.twist.text, 360, 620, false, easeOutBack(u));
    }

    // judges: 3 top, 2 bottom
    const seats = [
      [200, 790],
      [540, 790],
      [880, 790],
      [370, 1215],
      [710, 1215],
    ];
    const sc = st.scene;
    const speaking = sc.kind === "response" ? sc.characterId : undefined;
    const order = st.tl.scenes.filter((x) => x.kind === "response").map((x) => x.characterId!);
    order.forEach((id, i) => {
      const [x, y] = seats[i];
      const rv = reveals.find((r) => r.who === id);
      const on = speaking === id;
      const s = on ? 1.08 + 0.03 * Math.sin(t * 8) : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.arc(0, 0, 105, 0, Math.PI * 2);
      ctx.fillStyle = "#2a1640";
      ctx.fill();
      ctx.save();
      ctx.clip();
      const im = avatars[id];
      if (im) ctx.drawImage(im, -105, -105, 210, 210);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 105, 0, Math.PI * 2);
      ctx.lineWidth = on ? 14 : 8;
      ctx.strokeStyle = COLORS[id];
      ctx.stroke();
      txt(ctx, NAMES[id], 0, 140, 40, COLORS[id], { stroke: "#0b0b14", sw: 8 });
      // score card
      if (rv && t >= rv.at - 0.05) {
        const u = clamp01((t - rv.at + 0.05) / 0.3);
        const e = easeOutBack(u);
        ctx.save();
        ctx.translate(0, 220);
        ctx.scale(1, e);
        rr(ctx, -75, -48, 150, 96, 16);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = "#0b0b14";
        ctx.stroke();
        const n = parseFloat(rv.score);
        const col = n >= 8 ? "#1e9e55" : n >= 5 ? "#e08a00" : "#e0201b";
        txt(ctx, rv.score, 0, 4, 72, col, { stroke: "#0b0b14", sw: 4 });
        ctx.restore();
        const f = 0.5 * pulse(t, rv.at, 8);
        if (f > 0.02) {
          ctx.fillStyle = `rgba(255,255,255,${f})`;
          ctx.beginPath();
          ctx.arc(0, 220, 100, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // caption strip
    const spoken = clean(sc.words).filter((w) => w.start <= t + 0.05);
    const cap = spoken.slice(-8).map((w) => w.text).join(" ");
    rr(ctx, 40, 1560, 1000, 200, 30);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();
    // average
    const shown = reveals.filter((r) => t >= r.at);
    if (shown.length) {
      const avg = shown.reduce((a, r) => a + parseFloat(r.score), 0) / shown.length;
      txt(ctx, `AVG ${avg.toFixed(1)}`, 900, 1520, 44, "#ffd23d", { stroke: "#0b0b14", sw: 8 });
    }
    ctx.font = `bold 52px ${UI}`;
    const words = cap.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const wd of words) {
      const tt = cur ? cur + " " + wd : wd;
      if (ctx.measureText(tt).width > 920 && cur) {
        lines.push(cur);
        cur = wd;
      } else cur = tt;
    }
    if (cur) lines.push(cur);
    const ls = lines.slice(-2);
    ls.forEach((l, i) => txt(ctx, l, 540, 1660 - (ls.length - 1) * 32 + i * 64, 52, "#ffffff", { font: UI, weight: "bold", stroke: "#0b0b14", sw: 6 }));
    // prompt
    rr(ctx, 120, 1790, 840, 90, 45);
    ctx.fillStyle = "#ffd23d";
    ctx.fill();
    ctx.font = "44px Lilita";
    const pw = ctx.measureText(cfg.prompt).width;
    txt(ctx, cfg.prompt, 540, 1838, pw > 780 ? (44 * 780) / pw : 44, "#0b0b14", { stroke: "rgba(0,0,0,0)", sw: 0 });
    ctx.restore();
  };
}

export function makeJudgeStory(cfg: JudgeCfg): Story {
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
    cues: (tl): SfxCue[] => {
      const p = plan(tl, cfg);
      return [...p.reveals.map((r) => ({ at: Math.max(0.02, r.at), kind: "thud" as const, gain: 0.6 })), { at: p.twistAt, kind: "ding" as const, gain: 0.6 }];
    },
    musicGaps: () => [],
  };
}

export const heyJudgeStory = makeJudgeStory({
  title: "RATE MY TEXT",
  sent: "hey",
  sentMeta: "Seen 3 hours ago",
  scores: [
    { score: "2", at: /^two$/i },
    { score: "10", at: /^ten!?$/i },
    { score: "6", at: /^six\.?$/i },
    { score: "0", at: /^zero\.?$/i },
    { score: "11", at: /^eleven!?$/i },
  ],
  twist: { name: "Crush", text: "hey", at: /^replied\.?$/i },
  prompt: "COMMENT YOUR SCORE (0-10)",
});

export const socksJudgeStory = makeJudgeStory({
  title: "RATE MY GIFT",
  contact: "Little Sibling",
  sent: "happy bday! got u socks",
  sentMeta: "Delivered",
  scores: [
    { score: "3", at: /^three[,.!]?$/i },
    { score: "9", at: /^nine[,.!]?$/i },
    { score: "7", at: /^seven[,.!]?$/i },
    { score: "1", at: /^one[,.!]?$/i },
    { score: "10", at: /^ten[,.!]?$/i },
  ],
  twist: { name: "Sibling", text: "lol got u socks too", at: /^socks/i },
  prompt: "RATE IT 0-10 IN THE COMMENTS",
});

export const momJudgeStory = makeJudgeStory({
  title: "RATE MY TEXT",
  contact: "Mom",
  sent: "mom can u send $20",
  sentMeta: "Read 9:41 PM",
  scores: [
    { score: "2", at: /^two[,.!]?$/i },
    { score: "9", at: /^nine[,.!]?$/i },
    { score: "5", at: /^five[,.!]?$/i },
    { score: "0", at: /^zero[,.!]?$/i },
    { score: "10", at: /^ten[,.!]?$/i },
  ],
  twist: { name: "Mom", text: "call me.", at: /^call$/i },
  prompt: "RATE IT 0-10 IN THE COMMENTS",
});
