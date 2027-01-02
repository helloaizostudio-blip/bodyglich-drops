import { loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import path from "node:path";
import type { Scene, Timeline } from "../types";
import { clamp01, drawText as txt, easeOutBack, pulse, roundRectPath as rr, type SfxCue, type StageState, type Story } from "./story";

/**
 * "AI COURT": you are on trial. A case card with the charge is on screen from frame 0. Each AI is
 * a juror in the jury box; when it says its verdict a GUILTY / NOT GUILTY stamp slams onto its seat
 * and the tally updates. The last scene drops an "EXHIBIT A" evidence card as the twist.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const NAMES: Record<string, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", grok: "Grok", meta: "Meta AI" };
const COLORS: Record<string, string> = { chatgpt: "#10a37f", claude: "#d97757", gemini: "#8b6cff", grok: "#e8e8e8", meta: "#1877f2" };

const avatars: Record<string, Image> = {};
for (const id of Object.keys(NAMES))
  loadImage(path.resolve(process.cwd(), "assets/avatars", `${id}.png`))
    .then((im) => (avatars[id] = im))
    .catch(() => undefined);

export interface CourtCfg {
  caseNo: string;
  charge: string;
  /** per speaking position: guilty? and the word that reveals it */
  verdicts: { guilty: boolean; at: RegExp }[];
  exhibit: { text: string; at: RegExp };
  prompt: string;
}

const clean = (w: Scene["words"]) => w.filter((x) => !x.text.startsWith("[") && !/\]$/.test(x.text));

interface Reveal {
  who: string;
  guilty: boolean;
  at: number;
}
const memo = new WeakMap<Timeline, { reveals: Reveal[]; exhibitAt: number }>();
function plan(tl: Timeline, cfg: CourtCfg) {
  const m = memo.get(tl);
  if (m) return m;
  const s = tl.scenes;
  const reveals: Reveal[] = [];
  cfg.verdicts.forEach((c, i) => {
    const sc = s[i + 1];
    if (!sc) return;
    const w = sc.words.find((x) => c.at.test(x.text));
    reveals.push({ who: sc.characterId!, guilty: c.guilty, at: w ? w.start : sc.voiceStart + 0.3 });
  });
  const end = s[s.length - 1];
  const ew = end.words.find((x) => cfg.exhibit.at.test(x.text));
  const out = { reveals, exhibitAt: ew ? ew.start : end.end - 3 };
  memo.set(tl, out);
  return out;
}

function wrapLines(ctx: Ctx, text: string, maxW: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    const t = cur ? cur + " " + wd : wd;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = wd;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function makeTop(cfg: CourtCfg) {
  return function top(ctx: Ctx, st: StageState, k: number) {
    const t = st.t;
    const { reveals, exhibitAt } = plan(st.tl, cfg);
    ctx.save();
    ctx.scale(k, k);
    // wood-panel courtroom
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, "#5a3418");
    g.addColorStop(1, "#2b170a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = "#000";
    for (let x = 0; x < 1080; x += 135) ctx.fillRect(x, 0, 6, 1920);
    ctx.globalAlpha = 1;
    txt(ctx, "AI COURT", 540, 105, 88, "#ffd23d", { stroke: "#0b0b14", sw: 16 });
    txt(ctx, "the jury: 5 AIs", 540, 170, 34, "#f3dcc0", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });

    // case card
    const pop = 1 + 0.2 * Math.max(0, 1 - t / 0.3);
    ctx.save();
    ctx.translate(540, 390);
    ctx.scale(pop, pop);
    ctx.rotate(-0.02);
    rr(ctx, -460, -170, 920, 340, 26);
    ctx.fillStyle = "#fff8e6";
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#0b0b14";
    ctx.stroke();
    txt(ctx, cfg.caseNo, 0, -115, 36, "#8a5a2b", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    txt(ctx, "THE DEFENDANT (YOU) IS CHARGED WITH:", 0, -65, 30, "#333", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    ctx.font = "62px Lilita";
    const lines = wrapLines(ctx, cfg.charge, 820).slice(0, 3);
    lines.forEach((l, i) => txt(ctx, l, 0, 10 + i * 66 - ((lines.length - 1) * 66) / 2 + 20, 62, "#c0201b", { stroke: "#0b0b14", sw: 6 }));
    ctx.restore();

    // tally
    const shown = reveals.filter((r) => t >= r.at);
    const gC = shown.filter((r) => r.guilty).length;
    const nC = shown.length - gC;
    rr(ctx, 90, 600, 900, 90, 45);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();
    txt(ctx, `GUILTY ${gC}`, 300, 648, 52, "#ff5c5c", { stroke: "#0b0b14", sw: 8 });
    txt(ctx, `NOT GUILTY ${nC}`, 740, 648, 52, "#5cff9d", { stroke: "#0b0b14", sw: 8 });

    // jury box
    rr(ctx, 40, 730, 1000, 780, 30);
    ctx.fillStyle = "#3a200d";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#1a0d04";
    ctx.stroke();
    const seats = [
      [210, 900],
      [540, 900],
      [870, 900],
      [375, 1270],
      [705, 1270],
    ];
    const sc = st.scene;
    const speaking = sc.kind === "response" ? sc.characterId : undefined;
    const order = st.tl.scenes.filter((x) => x.kind === "response").map((x) => x.characterId!);
    order.forEach((id, i) => {
      const [x, y] = seats[i];
      const on = speaking === id;
      const s = on ? 1.08 + 0.03 * Math.sin(t * 8) : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.arc(0, 0, 100, 0, Math.PI * 2);
      ctx.fillStyle = "#24140a";
      ctx.fill();
      ctx.save();
      ctx.clip();
      const im = avatars[id];
      if (im) ctx.drawImage(im, -100, -100, 200, 200);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, 0, 100, 0, Math.PI * 2);
      ctx.lineWidth = on ? 14 : 8;
      ctx.strokeStyle = COLORS[id];
      ctx.stroke();
      txt(ctx, NAMES[id], 0, 132, 38, COLORS[id], { stroke: "#0b0b14", sw: 8 });
      const rv = reveals.find((r) => r.who === id);
      if (rv && t >= rv.at - 0.05) {
        const u = clamp01((t - rv.at + 0.05) / 0.25);
        const e = 2.2 - 1.2 * easeOutBack(u);
        ctx.save();
        ctx.translate(0, 205);
        ctx.rotate(rv.guilty ? -0.12 : 0.1);
        ctx.scale(e, e);
        ctx.globalAlpha = Math.min(1, u * 2);
        const label = rv.guilty ? "GUILTY" : "NOT GUILTY";
        const col = rv.guilty ? "#ff3b3b" : "#2ee07a";
        ctx.font = "50px Lilita";
        const w = ctx.measureText(label).width + 40;
        rr(ctx, -w / 2, -38, w, 76, 12);
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = col;
        ctx.stroke();
        txt(ctx, label, 0, 4, 50, col, { stroke: "#0b0b14", sw: 4 });
        ctx.restore();
      }
      ctx.restore();
    });
    // gavel flash on each verdict
    for (const r of reveals) {
      const f = 0.35 * pulse(t, r.at, 9);
      if (f > 0.02) {
        ctx.fillStyle = `rgba(255,240,200,${f})`;
        ctx.fillRect(0, 0, 1080, 1920);
      }
    }

    // exhibit A (twist)
    if (t >= exhibitAt) {
      const u = clamp01((t - exhibitAt) / 0.4);
      const e = easeOutBack(u);
      ctx.save();
      ctx.translate(540, 1110);
      ctx.rotate(0.05);
      ctx.scale(e, e);
      rr(ctx, -430, -150, 860, 300, 20);
      ctx.fillStyle = "#fffde0";
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = "#c0201b";
      ctx.stroke();
      txt(ctx, "EXHIBIT A", 0, -90, 56, "#c0201b", { stroke: "#0b0b14", sw: 6 });
      ctx.font = `bold 50px ${UI}`;
      const el = wrapLines(ctx, cfg.exhibit.text, 780).slice(0, 2);
      el.forEach((l, i) => txt(ctx, l, 0, 0 + i * 60, 50, "#111", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 }));
      ctx.restore();
    }

    // caption
    const spoken = clean(sc.words).filter((w) => w.start <= t + 0.05);
    const cap = spoken.slice(-8).map((w) => w.text).join(" ");
    rr(ctx, 40, 1560, 1000, 190, 30);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();
    ctx.font = `bold 52px ${UI}`;
    const cl = wrapLines(ctx, cap, 920).slice(-2);
    cl.forEach((l, i) => txt(ctx, l, 540, 1655 - (cl.length - 1) * 32 + i * 64, 52, "#ffffff", { font: UI, weight: "bold", stroke: "#0b0b14", sw: 6 }));
    rr(ctx, 120, 1790, 840, 90, 45);
    ctx.fillStyle = "#ffd23d";
    ctx.fill();
    ctx.font = "44px Lilita";
    const pw = ctx.measureText(cfg.prompt).width;
    txt(ctx, cfg.prompt, 540, 1838, pw > 780 ? (44 * 780) / pw : 44, "#0b0b14", { stroke: "rgba(0,0,0,0)", sw: 0 });
    ctx.restore();
  };
}

export function makeCourtStory(cfg: CourtCfg): Story {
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
      return [...p.reveals.map((r) => ({ at: Math.max(0.02, r.at), kind: "thud" as const, gain: 0.7 })), { at: p.exhibitAt, kind: "ding" as const, gain: 0.6 }];
    },
    musicGaps: () => [],
  };
}

export const resolutionCourtStory = makeCourtStory({
  caseNo: "CASE #2027",
  charge: "Saying \"new year, new me\" for the 5th year in a row",
  verdicts: [
    { guilty: true, at: /^guilty/i },
    { guilty: false, at: /^not$/i },
    { guilty: true, at: /^guilty/i },
    { guilty: true, at: /^guilty/i },
    { guilty: false, at: /^not$/i },
  ],
  exhibit: { text: "It's January 1st and you're still in bed", at: /^bed[.,!]?$/i },
  prompt: "GUILTY OR NOT GUILTY? COMMENT",
});

export const readCourtStory = makeCourtStory({
  caseNo: "CASE #404",
  charge: "Leaving a friend on read for 3 days",
  verdicts: [
    { guilty: true, at: /^guilty/i },
    { guilty: false, at: /^not$/i },
    { guilty: true, at: /^guilty/i },
    { guilty: true, at: /^guilty/i },
    { guilty: false, at: /^not$/i },
  ],
  exhibit: { text: "You're about to scroll away without commenting", at: /^scroll/i },
  prompt: "GUILTY OR NOT GUILTY? COMMENT",
});
