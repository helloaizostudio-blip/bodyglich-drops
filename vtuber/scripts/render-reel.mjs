#!/usr/bin/env node
/**
 * Render a vertical reel from a written script, frame by frame.
 *
 *   npm run dev            # in another terminal
 *   node scripts/render-reel.mjs \
 *     --script "[wave] Hi everyone! [happy] Thank you for watching! [kiss] Mwah!" \
 *     --audio voice.mp3 --out reel.mp4
 *
 * The avatar performs the script (see src/animation/Performer.ts for the
 * [tag] syntax) while her mouth follows the loudness of the audio file. Frames
 * are stepped with a fixed clock, so the result is smooth and in sync even on
 * a slow machine. Needs `playwright` (with Chromium) and `ffmpeg` installed;
 * neither is a dependency of the app itself.
 *
 * Options: --framing face|bust|upper|full (bust)  --fps 30  --width 1080
 *          --height 1920  --lead 0.4  --tail 0.9  --title "text"
 *          --url http://localhost:5173  --model /models/aiko.vrm
 *          --no-glow  --no-sparkles  --background gradient|room|solid|green
 *          --bgcolor '#f4eef6' (with --background solid)
 *          --seconds 10 (exact length)  --look '{"hoodie":true}' (appearance overrides)
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (!a.startsWith('--')) continue;
  const key = a.slice(2);
  const next = process.argv[i + 1];
  if (next == null || next.startsWith('--')) args[key] = true;
  else args[key] = process.argv[++i];
}
const script = args.script;
if (!script || typeof script !== 'string') {
  console.error('Usage: node scripts/render-reel.mjs --script "[wave] Hi!" [--audio voice.mp3] [--out reel.mp4]');
  process.exit(1);
}
const fps = Number(args.fps ?? 30);
const width = Number(args.width ?? 1080);
const height = Number(args.height ?? 1920);
const lead = Number(args.lead ?? 0.4);
const tail = Number(args.tail ?? 0.9);
const out = resolve(String(args.out ?? 'reel.mp4'));
const url = String(args.url ?? 'http://localhost:5173');
const audio = typeof args.audio === 'string' ? resolve(args.audio) : null;
if (audio && !existsSync(audio)) {
  console.error(`Audio file not found: ${audio}`);
  process.exit(1);
}

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('This script needs Playwright: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

/** Loudness per video frame (0..1) plus where the speech starts and ends, in seconds. */
function analyse(file) {
  const rate = 16000;
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(rate), '-f', 's16le', '-'], { maxBuffer: 1 << 30 });
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  const hop = Math.round(rate / fps);
  const levels = [];
  for (let i = 0; i < samples.length; i += hop) {
    let sum = 0;
    const end = Math.min(samples.length, i + hop);
    for (let j = i; j < end; j++) sum += samples[j] * samples[j];
    levels.push(Math.sqrt(sum / Math.max(1, end - i)) / 32768);
  }
  const peak = Math.max(1e-6, ...levels);
  const norm = levels.map((v) => Math.min(1, (v / peak) * 1.15));
  const first = norm.findIndex((v) => v > 0.08);
  let last = norm.length - 1;
  while (last > 0 && norm[last] <= 0.08) last--;
  return { levels: norm, seconds: samples.length / rate, start: Math.max(0, first) / fps, end: (last + 1) / fps };
}

const track = audio ? analyse(audio) : null;
const frameDir = mkdtempSync(join(tmpdir(), 'reel-'));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const scale = width / 540;
  const page = await (await browser.newContext({ viewport: { width: 540, height: Math.round(height / scale) }, deviceScaleFactor: scale })).newPage();
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.addInitScript(
    (s) => localStorage.setItem('vtuber-studio.settings.v2', JSON.stringify(s)),
    {
      cameraPreset: String(args.framing ?? 'bust'),
      quality: 'high',
      maxFps: 0,
      glow: !args['no-glow'],
      glowStrength: 0.35,
      sparkles: !args['no-sparkles'],
      showLive: false,
      showStats: false,
      showMicStatus: false,
      streamTitle: typeof args.title === 'string' ? args.title : '',
      expression: 'neutral',
      idleFidgets: false,
      ...(typeof args.background === 'string' ? { background: args.background } : {}),
      ...(typeof args.bgcolor === 'string' ? { bgColor: args.bgcolor } : {}),
      ...(typeof args.look === 'string' ? { look: JSON.parse(args.look) } : {}),
    },
  );
  const model = typeof args.model === 'string' ? `&model=${encodeURIComponent(args.model)}` : '';
  await page.goto(`${url}/?mode=stream${model}`);
  await page.waitForFunction(() => window.__aiko?.avatar?.kind === 'vrm', null, { timeout: 180000 });

  const info = await page.evaluate(
    ({ script, track, lead, fps }) => {
      const e = window.__aiko;
      e.manual = true;
      for (let i = 0; i < 90; i++) e.step(1 / 30); // let hair and clothes settle
      if (track) {
        const pad = new Array(Math.round(lead * fps)).fill(0);
        e.setMouthTrack(pad.concat(track.levels), fps);
        return e.perform(script, { speechStart: lead + track.start, speechSeconds: track.end - track.start, speak: false });
      }
      return e.perform(script, { speechStart: lead, speak: false });
    },
    { script, track, lead, fps },
  );
  if (info.unknown.length) console.warn('Unknown tags ignored:', info.unknown.join(', '));
  const seconds = args.seconds ? Number(args.seconds) : Math.max(info.duration, track ? lead + track.seconds : 0) + tail;
  const total = Math.round(seconds * fps);
  console.log(`Rendering ${total} frames (${seconds.toFixed(1)} s)…`);
  for (let f = 0; f < total; f++) {
    await page.evaluate((dt) => window.__aiko.step(dt), 1 / fps);
    await page.screenshot({ path: join(frameDir, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
    if (f % 30 === 29) process.stdout.write(`\r  ${f + 1}/${total}`);
  }
  process.stdout.write('\n');
  const ff = ['-y', '-v', 'error', '-framerate', String(fps), '-i', join(frameDir, 'f%05d.jpg')];
  if (audio) ff.push('-itsoffset', String(lead), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '160k');
  ff.push('-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', seconds.toFixed(3), out);
  execFileSync('ffmpeg', ff, { stdio: 'inherit' });
  console.log(`Saved ${out}`);
} finally {
  await browser.close();
  rmSync(frameDir, { recursive: true, force: true });
}
