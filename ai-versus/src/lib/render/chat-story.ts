import { loadImage, type Image, type SKRSContext2D } from "@napi-rs/canvas";
import path from "node:path";
import type { Scene, Timeline } from "../types";
import { clamp01, drawText as txt, easeOutBack, pulse, roundRectPath as rr, type SfxCue, type StageState, type Story } from "./story";

/**
 * "AI GROUP CHAT": the whole video is a phone group chat. The viewer ("You") asks, each AI
 * texts its answer (typing dots, then the words appear in sync with the voice), the chat
 * scrolls, system messages happen ("Gemini removed ChatGPT"), reactions pop on bubbles,
 * and a twist character joins at the end. Covers the stage completely: a different look.
 */

type Ctx = SKRSContext2D;
const UI = "Inter, 'DejaVu Sans', sans-serif";
const ORDER = ["chatgpt", "claude", "gemini", "grok", "meta"] as const;
const NAMES: Record<string, string> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", grok: "Grok", meta: "Meta AI" };
const COLORS: Record<string, string> = { chatgpt: "#10a37f", claude: "#d97757", gemini: "#8b6cff", grok: "#e8e8e8", meta: "#1877f2" };

const avatars: Record<string, Image> = {};
const avatarDir = path.resolve(process.cwd(), "assets/avatars");
for (const id of [...ORDER, "mom", "roommate"]) {
  loadImage(path.join(avatarDir, `${id}.png`))
    .then((im) => (avatars[id] = im))
    .catch(() => undefined);
}

export interface ChatCfg {
  group: string;
  /** after which AI (index into ORDER) a system line appears, and its text */
  system: { after: number; text: string }[];
  /** reaction stickers: on AI message i, shown when AI message j starts */
  reactions: { on: number; when: number; label: string }[];
  twist: { name: string; text: string; color: string; avatar?: string };
  /** big bright cold-open card for the first ~2.5 s */
  hook?: { top: string; big: string };
  A: string;
  B: string;
}

interface Msg {
  who: string; // "you" | ai id | "system" | "twist"
  text: string;
  start: number; // when the bubble appears
  words?: { text: string; start: number }[];
}

function clean(words: Scene["words"]) {
  return words.filter((w) => !/^\[.*\]?$/.test(w.text) && !w.text.startsWith("[")).map((w) => ({ text: w.text.replace(/\]$/, ""), start: w.start }));
}

const memo = new WeakMap<Timeline, Msg[]>();
function messages(tl: Timeline, cfg: ChatCfg): Msg[] {
  const m = memo.get(tl);
  if (m) return m;
  const s = tl.scenes;
  const out: Msg[] = [];
  const intro = s[0];
  const iw = clean(intro.words);
  out.push({ who: "system", text: `You created "${cfg.group}"`, start: 0 });
  out.push({ who: "system", text: "You added ChatGPT, Claude, Gemini, Grok, Meta AI", start: 0.05 });
  out.push({ who: "you", text: iw.map((w) => w.text).join(" "), start: intro.voiceStart, words: iw });
  for (let i = 0; i < 5; i++) {
    const sc = s[i + 1];
    const w = clean(sc.words);
    out.push({ who: sc.characterId || ORDER[i], text: w.map((x) => x.text).join(" "), start: sc.voiceStart, words: w });
    for (const sys of cfg.system.filter((x) => x.after === i)) out.push({ who: "system", text: sys.text, start: sc.voiceEnd + 0.15 });
  }
  const end = s[s.length - 1];
  const ew = clean(end.words);
  out.push({ who: "you", text: ew.map((w) => w.text).join(" "), start: end.voiceStart, words: ew });
  const tw = end.end - 3.0;
  out.push({ who: "system", text: `${cfg.twist.name} joined the group`, start: tw });
  out.push({ who: "twist", text: cfg.twist.text, start: tw + 0.9 });
  memo.set(tl, out);
  return out;
}

function wrap(ctx: Ctx, text: string, maxW: number, font: string): string[] {
  ctx.font = font;
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const tryL = cur ? cur + " " + w : w;
    if (ctx.measureText(tryL).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = tryL;
  }
  if (cur) lines.push(cur);
  return lines;
}

const FONT = `bold 44px ${UI}`;
const LINE = 56;
const BW = 640;

function visibleText(m: Msg, t: number) {
  if (!m.words || !m.words.length) return m.text;
  return m.words
    .filter((w) => w.start <= t + 0.05)
    .map((w) => w.text)
    .join(" ");
}

function msgHeight(ctx: Ctx, m: Msg) {
  if (m.who === "system") return 70;
  const lines = wrap(ctx, m.text, BW - 60, FONT).length;
  return lines * LINE + 40 + (m.who === "you" ? 0 : 44) + 24;
}

function avatar(ctx: Ctx, id: string, x: number, y: number, r: number, ring: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#2a2d3e";
  ctx.fill();
  ctx.clip();
  const im = avatars[id];
  if (im) ctx.drawImage(im, x - r, y - r, r * 2, r * 2);
  else txt(ctx, (NAMES[id] || id)[0], x, y + 4, r, "#fff");
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = ring;
  ctx.stroke();
}

function makeTop(cfg: ChatCfg) {
  return function top(ctx: Ctx, st: StageState, k: number) {
    const t = st.t;
    const msgs = messages(st.tl, cfg);
    ctx.save();
    ctx.scale(k, k);
    // background: dark chat wallpaper with faint doodles
    const g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, "#0e1621");
    g.addColorStop(1, "#17212b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 40; i++) {
      const x = (i * 263) % 1080;
      const y = (i * 457) % 1920;
      ctx.beginPath();
      ctx.arc(x, y, 18 + (i % 3) * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // messages, laid out bottom-up so the newest sits above the input bar
    const shown = msgs.filter((m) => t >= m.start - (m.who === "system" || m.who === "you" ? 0 : 0.7));
    const bottom = 1640;
    let y = bottom;
    const placed: { m: Msg; y: number; h: number }[] = [];
    for (let i = shown.length - 1; i >= 0; i--) {
      const h = msgHeight(ctx, shown[i]);
      y -= h;
      placed.unshift({ m: shown[i], y, h });
      if (y < 200) break;
    }
    const aiIndex = (who: string) => ORDER.indexOf(who as (typeof ORDER)[number]);
    for (const { m, y: my } of placed) {
      const age = t - m.start;
      const pop = easeOutBack(clamp01((age + 0.7) / 0.25));
      if (m.who === "system") {
        const a = easeOutBack(clamp01(age / 0.3));
        ctx.save();
        ctx.translate(540, my + 35);
        ctx.scale(a, a);
        ctx.font = `bold 34px ${UI}`;
        const w = ctx.measureText(m.text).width + 50;
        rr(ctx, -w / 2, -26, w, 52, 26);
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.fill();
        txt(ctx, m.text, 0, 2, 34, "#ffffff", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
        ctx.restore();
        continue;
      }
      const mine = m.who === "you";
      const typing = !mine && age < 0;
      const text = typing ? "" : visibleText(m, t);
      const lines = typing ? [] : wrap(ctx, text || " ", BW - 60, FONT);
      const fullLines = wrap(ctx, m.text, BW - 60, FONT);
      const bh = (typing ? 1 : Math.max(1, lines.length)) * LINE + 40 + (mine ? 0 : 44);
      const bw = typing
        ? 170
        : Math.min(BW, Math.max(...fullLines.map((l) => (ctx.font = FONT, ctx.measureText(l).width))) + 60, BW);
      const bx = mine ? 1040 - bw : 150;
      ctx.save();
      const ox = mine ? bx + bw : bx;
      ctx.translate(ox, my);
      ctx.scale(pop, pop);
      ctx.translate(-ox, -my);
      if (!mine) {
        const id = m.who === "twist" ? cfg.twist.avatar ?? "mom" : m.who;
        avatar(ctx, id, 85, my + bh - 40, 48, m.who === "twist" ? cfg.twist.color : COLORS[m.who] || "#fff");
      }
      rr(ctx, bx, my, bw, bh, 34);
      ctx.fillStyle = mine ? "#2b5278" : m.who === "twist" ? "#4a2a2a" : "#182533";
      ctx.fill();
      let ty = my + 20;
      if (!mine) {
        const name = m.who === "twist" ? cfg.twist.name : NAMES[m.who];
        txt(ctx, name, bx + 30, ty + 18, 34, m.who === "twist" ? cfg.twist.color : COLORS[m.who], { align: "left", font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
        ty += 44;
      }
      if (typing) {
        for (let d = 0; d < 3; d++) {
          ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * pulse(t, m.start - 0.7 + d * 0.15, 3)})`;
          ctx.beginPath();
          ctx.arc(bx + 50 + d * 36, ty + 26 + Math.sin(t * 10 + d) * 5, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.font = FONT;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        lines.forEach((l, i) => ctx.fillText(l, bx + 30, ty + 26 + i * LINE));
        // read ticks on my messages
        if (mine && age > 0.5) txt(ctx, "✓✓", bx + bw - 50, my + bh - 22, 26, "#7ec8ff", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
      }
      ctx.restore();
      // reactions stuck on this bubble
      const ai = aiIndex(m.who);
      for (const r of cfg.reactions.filter((x) => x.on === ai)) {
        const when = msgs.find((x) => x.who === ORDER[r.when]);
        if (!when || t < when.start) continue;
        const a = easeOutBack(clamp01((t - when.start) / 0.3));
        ctx.save();
        ctx.translate(bx + bw - 30, my + bh - 6);
        ctx.scale(a, a);
        ctx.font = `bold 30px ${UI}`;
        const w = ctx.measureText(r.label).width + 30;
        rr(ctx, -w / 2, -24, w, 48, 24);
        ctx.fillStyle = "#ffd23d";
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#0e1621";
        ctx.stroke();
        txt(ctx, r.label, 0, 2, 30, "#0e1621", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
        ctx.restore();
      }
    }

    // header bar
    ctx.fillStyle = "#17212b";
    ctx.fillRect(0, 0, 1080, 190);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, 188, 1080, 3);
    txt(ctx, "<", 50, 110, 60, "#7ec8ff", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    ORDER.forEach((id, i) => avatar(ctx, id, 140 + i * 46, 110, 34, COLORS[id]));
    txt(ctx, cfg.group, 400, 88, 46, "#ffffff", { align: "left", font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    const typer = msgs.find((m) => m.who !== "you" && m.who !== "system" && t >= m.start - 0.7 && t < m.start);
    const sub = typer ? `${typer.who === "twist" ? cfg.twist.name : NAMES[typer.who]} is typing...` : "5 members, 1 online";
    txt(ctx, sub, 400, 140, 32, typer ? "#7ec8ff" : "#8a99a8", { align: "left", font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });

    // input bar with the comment prompt
    ctx.fillStyle = "#17212b";
    ctx.fillRect(0, 1680, 1080, 240);
    rr(ctx, 40, 1720, 860, 96, 48);
    ctx.fillStyle = "#242f3d";
    ctx.fill();
    const blink = Math.sin(t * 6) > 0 ? "|" : "";
    txt(ctx, `comment: ${cfg.A} or ${cfg.B}?${blink}`, 80, 1770, 38, "#c9d4df", { align: "left", font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    ctx.beginPath();
    ctx.arc(980, 1768, 48, 0, Math.PI * 2);
    ctx.fillStyle = "#2b8cd6";
    ctx.fill();
    txt(ctx, ">", 984, 1772, 50, "#ffffff", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
    if (cfg.hook && t < 2.6) {
      const a = t < 2.1 ? 1 : 1 - (t - 2.1) / 0.5;
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(10,10,20,0.55)";
      ctx.fillRect(0, 0, 1080, 1920);
      const pop = 1 + 0.12 * Math.max(0, 1 - t / 0.25);
      ctx.save();
      ctx.translate(540, 820);
      ctx.rotate(-0.04);
      ctx.scale(pop, pop);
      rr(ctx, -460, -230, 920, 460, 40);
      ctx.fillStyle = "#ffd23d";
      ctx.fill();
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#0b0b14";
      ctx.stroke();
      txt(ctx, cfg.hook.top, 0, -130, 56, "#0b0b14", { font: UI, weight: "bold", stroke: "rgba(0,0,0,0)", sw: 0 });
      const lines = wrap(ctx, cfg.hook.big, 820, "112px Lilita");
      lines.slice(0, 2).forEach((l, i) => txt(ctx, l, 0, (lines.length > 1 ? -10 : 40) + i * 120, 112, "#ff3b3b", { stroke: "#0b0b14", sw: 14 }));
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };
}

export function makeChatStory(cfg: ChatCfg): Story {
  const noop = () => undefined;
  return {
    fullscreen: true,
    back: noop,
    front: noop,
    top: makeTop(cfg),
    shake: () => 0,
    titleFrom: () => 9999,
    revealAt: (tl) => tl.scenes[tl.scenes.length - 1].end - 2.4,
    focusY: 478,
    endingCardY: 735,
    cues: (tl): SfxCue[] =>
      messages(tl, cfg).map((m) => ({ at: Math.max(0.02, m.start), kind: m.who === "system" || m.who === "twist" ? ("ding" as const) : ("pop" as const), gain: 0.45 })),
    musicGaps: () => [],
  };
}

export const chargerChatStory = makeChatStory({
  group: "AI GROUP CHAT",
  system: [
    { after: 0, text: "Gemini changed the Wi-Fi password" },
    { after: 3, text: "Grok removed ChatGPT from the group" },
  ],
  reactions: [
    { on: 0, when: 1, label: "LOL" },
    { on: 2, when: 3, label: "SAVAGE" },
  ],
  twist: { name: "Mom", text: "whoever took my charger has 5 minutes.", color: "#ff7a7a" },
  A: "steal it back",
  B: "buy new",
});

export const fridgeChatStory = makeChatStory({
  group: "FRIDGE CRIMES",
  hook: { top: "my name was ON the box", big: "WHO ATE MY LEFTOVERS?" },
  system: [
    { after: 0, text: "Gemini renamed the group \"FRIDGE WAR\"" },
    { after: 3, text: "Grok removed ChatGPT from the group" },
  ],
  reactions: [
    { on: 0, when: 1, label: "SUS" },
    { on: 2, when: 0, label: "SAVAGE" },
  ],
  twist: { name: "Roommate", text: "the pasta was mid tbh", color: "#7ab8ff", avatar: "roommate" },
  A: "confront them",
  B: "eat theirs",
});
