import { GESTURE_NAMES } from './gestures';

/**
 * Turn a plain-language description into a performance script.
 *
 *   "wave and say hi everyone, then turn chibi, look happy and blow a kiss"
 *   → "[wave] hi everyone [chibi] [happy] [kiss]"
 *
 * It is a keyword matcher, not an AI: it recognises the gestures,
 * expressions, camera framings and forms the avatar actually has, and treats
 * anything after "say" (or in quotes) as words to speak. Text that already
 * contains [tags] is passed through untouched.
 */
const PHRASES: [RegExp, string][] = [
  [/\b(blow(s|ing)?( a)? kiss|flying kiss|kiss(es)?|mwah)\b/, 'kiss'],
  [/\b(wav(e|es|ing)|say(s)? (hi|hello|bye)|greet(s|ing)?)\b/, 'wave'],
  [/\b(peace( sign)?|v sign|victory)\b/, 'peace'],
  [/\b(thumbs? ?up|approve(s)?)\b/, 'thumbsUp'],
  [/\b(point(s|ing)?)\b/, 'point'],
  [/\b(think(s|ing)?|wonder(s|ing)?|ponder(s)?|hmm+)\b/, 'think'],
  [/\b(giggl(e|es|ing)|chuckl(e|es|ing))\b/, 'giggle'],
  [/\b(shy|blush(es|ing)?|embarrassed|bashful)\b/, 'shy'],
  [/\b(cheer(s|ing)?|celebrat(e|es|ing)|yay|hooray|hands up)\b/, 'cheer'],
  [/\b(clap(s|ping)?|applau(d|ds|se))\b/, 'clap'],
  [/\b(shrug(s|ging)?|i don'?t know|no idea)\b/, 'shrug'],
  [/\b(hands on (her )?hips|sassy|pose(s)?)\b/, 'hips'],
  [/\b(danc(e|es|ing)|groov(e|es|ing))\b/, 'dance'],
  [/\b(nod(s|ding)?|agree(s)?|say(s)? yes)\b/, 'nod'],
  [/\b(shak(e|es|ing) (her )?head|disagree(s)?|say(s)? no)\b/, 'no'],
  [/\b(bow(s|ing)?)\b/, 'bow'],
  [/\b(tilt(s|ing)?( her)? head|head tilt|cute)\b/, 'tilt'],
  // expressions
  [/\b(laugh(s|ing)?|lol)\b/, 'laughing'],
  [/\b(happy|smil(e|es|ing)|glad|joy(ful)?)\b/, 'happy'],
  [/\b(excited|thrilled|hyped?)\b/, 'excited'],
  [/\b(surprised?|shock(ed)?|gasp(s)?|wow)\b/, 'surprised'],
  [/\b(confused|puzzled)\b/, 'confused'],
  [/\b(sad|cry(ing)?|upset|pout(s|ing)?)\b/, 'sad'],
  [/\b(angry|mad|annoyed|furious)\b/, 'angry'],
  [/\b(neutral|calm|relax(ed)?|normal face)\b/, 'neutral'],
  // forms
  [/\b(chibi|tiny|small|shrink(s)?|mini)\b/, 'chibi'],
  [/\b(tall|normal size|grow(s)?( back)?|back to normal|big again)\b/, 'tall'],
  [/\b(transform(s|ing)?)\b/, 'transform'],
  // camera
  [/\b(close ?up|zoom in|face shot)\b/, 'face'],
  [/\b(full body|zoom out|whole body)\b/, 'full'],
  [/\b(upper body|waist up)\b/, 'upper'],
  [/\b(bust shot|shoulders up)\b/, 'bust'],
  [/\b(pause|wait|hold)\b/, 'pause 0.6'],
];

const GESTURES = new Set<string>(GESTURE_NAMES);

export function describeToScript(input: string): string {
  const text = input.trim();
  if (!text || /\[[^\]]+\]/.test(text)) return text; // already a script
  // Split into steps on "then", "and", commas and sentence ends, keeping quoted speech whole.
  const steps = text
    .replace(/(?:\bsay(?:s|ing)?\s*)?["“”]([^"“”]+)["“”]/gi, (_m, q: string) => ` say ${q.replace(/,/g, '\u0001').replace(/\band\b/gi, '\u0002').replace(/\bthen\b/gi, '\u0003')} `)
    .split(/\s*(?:,|;|\.(?=\s|$)|\bthen\b|\band then\b|\band\b|\bafter that\b)\s*/i)
    .map((s) => s.replace(/\u0001/g, ',').replace(/\u0002/g, 'and').replace(/\u0003/g, 'then').trim())
    .filter(Boolean);

  const out: string[] = [];
  for (const step of steps) {
    const lower = step.toLowerCase();
    const say = /\b(?:say(?:s|ing)?|tell(?:s)? (?:them|us|everyone|chat)|speak(?:s)?)\b[:\s]*(.*)$/i.exec(step);
    const scan = say ? lower.slice(0, say.index) : lower;
    const tags: string[] = [];
    let gestureUsed = false;
    for (const [re, tag] of PHRASES) {
      if (!re.test(scan)) continue;
      // one gesture per step keeps the timing readable
      if (GESTURES.has(tag)) {
        if (gestureUsed) continue;
        gestureUsed = true;
      }
      tags.push(`[${tag}]`);
    }
    const words = say?.[1]?.trim();
    if (tags.length) out.push(tags.join(' '));
    if (words) out.push(words.replace(/[.!?]*$/, (m) => m || '.'));
    else if (!tags.length && !say) out.push(step.replace(/[.!?]*$/, (m) => m || '.')); // nothing recognised: treat as speech
  }
  return out.join(' ');
}
