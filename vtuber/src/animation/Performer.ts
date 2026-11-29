import { EXPRESSION_NAMES, type ExpressionName } from '../expressions/presets';
import { GESTURE_NAMES, type GestureName } from './gestures';

/**
 * Turns a written script into a performance.
 *
 *   [wave] Hi everyone! [happy] Thank you for watching, I love you all! [kiss] Mwah!
 *
 * Text is what she says; `[tags]` are stage directions that fire when the
 * speech reaches that point. Tags can be a gesture (wave, kiss, peace…), an
 * expression (happy, sad, surprised…), a camera framing (face, bust, upper,
 * full), a body form (chibi, tall, transform) or `[pause 0.6]`. Add `@seconds` to pin
 * a tag to an exact time: `[kiss@3.2]`.
 */
export type Cue =
  | { kind: 'gesture'; name: GestureName; at: number; time?: number }
  | { kind: 'expression'; name: ExpressionName; at: number; time?: number }
  | { kind: 'pause'; seconds: number; at: number; time?: number }
  | { kind: 'camera'; preset: 'face' | 'bust' | 'upper' | 'full'; at: number; time?: number }
  /** switch body form: chibi, tall, or toggle */
  | { kind: 'form'; form: 'chibi' | 'tall' | 'toggle'; at: number; time?: number };

export interface ParsedScript {
  /** the spoken words, with the tags removed */
  text: string;
  cues: Cue[];
  /** tags that were not recognised */
  unknown: string[];
}

const ALIASES: Record<string, GestureName> = {
  flyingkiss: 'kiss',
  blowkiss: 'kiss',
  blowakiss: 'kiss',
  mwah: 'kiss',
  hi: 'wave',
  hello: 'wave',
  bye: 'wave',
  victory: 'peace',
  thumbs: 'thumbsUp',
  like: 'thumbsUp',
  thinking: 'think',
  hmm: 'think',
  laugh: 'giggle',
  blush: 'shy',
  yay: 'cheer',
  applause: 'clap',
  idk: 'shrug',
  sassy: 'hips',
  handsonhips: 'hips',
  yes: 'nod',
  shakehead: 'no',
  headtilt: 'tilt',
  you: 'point',
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9.@]/g, '');

export function parseScript(src: string): ParsedScript {
  const cues: Cue[] = [];
  const unknown: string[] = [];
  let text = '';
  const re = /\[([^\]]*)\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const gestureByKey = new Map(GESTURE_NAMES.map((g) => [g.toLowerCase(), g] as const));
  while ((m = re.exec(src))) {
    text += src.slice(last, m.index);
    last = m.index + m[0].length;
    const raw = m[1].trim();
    const [head, timeStr] = raw.split('@');
    const time = timeStr != null && isFinite(parseFloat(timeStr)) ? parseFloat(timeStr) : undefined;
    const at = text.replace(/\s+/g, ' ').trimStart().length;
    const pause = /^(pause|wait)\s*([\d.]+)?/i.exec(head.trim());
    if (pause) {
      cues.push({ kind: 'pause', seconds: parseFloat(pause[2] ?? '0.5') || 0.5, at, time });
      continue;
    }
    const key = norm(head);
    const gesture = gestureByKey.get(key) ?? ALIASES[key];
    if (gesture) cues.push({ kind: 'gesture', name: gesture, at, time });
    else if ((EXPRESSION_NAMES as readonly string[]).includes(key)) cues.push({ kind: 'expression', name: key as ExpressionName, at, time });
    else if (key === 'face' || key === 'bust' || key === 'upper' || key === 'full') cues.push({ kind: 'camera', preset: key, at, time });
    else if (key === 'chibi' || key === 'tall') cues.push({ kind: 'form', form: key, at, time });
    else if (key === 'transform') cues.push({ kind: 'form', form: 'toggle', at, time });
    else unknown.push(raw);
  }
  text += src.slice(last);
  return { text: text.replace(/\s+/g, ' ').trim(), cues, unknown };
}

export interface TimedCue {
  time: number;
  cue: Cue;
}

/** Rough speaking time for a line, used when no audio length is known. */
export function estimateSpeechSeconds(text: string, rate = 1): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  const pauses = (text.match(/[.!?,;:…]/g) ?? []).length;
  return Math.max(0.8, (words * 0.34 + pauses * 0.22) / rate);
}

/**
 * Place the cues on a timeline: each fires when the speech (which starts at
 * `speechStart` and lasts `speechSeconds`) reaches its position in the text.
 * Gestures start a little early so the hand arrives on the word.
 */
export function scheduleCues(script: ParsedScript, speechStart: number, speechSeconds: number): { cues: TimedCue[]; duration: number } {
  const len = Math.max(1, script.text.length);
  let shift = 0;
  const cues: TimedCue[] = [];
  for (const cue of script.cues) {
    let time = cue.time ?? speechStart + (cue.at / len) * speechSeconds + shift;
    if (cue.kind === 'pause') {
      shift += cue.seconds;
      continue;
    }
    if (cue.kind === 'gesture' && cue.time == null) time = Math.max(0, time - 0.4);
    cues.push({ time, cue });
  }
  cues.sort((a, b) => a.time - b.time);
  // Keep gestures from piling up: each needs room to play.
  let lastGesture = -10;
  for (const c of cues) {
    if (c.cue.kind !== 'gesture') continue;
    if (c.time < lastGesture + 1.2) c.time = lastGesture + 1.2;
    lastGesture = c.time;
  }
  const end = Math.max(speechStart + speechSeconds + shift, ...cues.map((c) => c.time + (c.cue.kind === 'gesture' ? 3 : 0.5)));
  return { cues, duration: end };
}
