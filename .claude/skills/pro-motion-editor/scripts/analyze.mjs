#!/usr/bin/env node
// Break a reference video down into things you can look at and measure.
//
//   node analyze.mjs <video> [out-dir]
//
// Writes: report.md (facts, cut list, shot lengths, palette, tempo, onsets),
//         shots.jpg (one still per shot, labelled), dense.jpg (4 stills per second),
//         cut-NN.jpg (every frame for 0.4s either side of the first 12 cuts).
// Then LOOK at the sheets with the Read tool. The numbers say when; only the images say what.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = process.env.FFMPEG || 'ffmpeg', FFPROBE = process.env.FFPROBE || 'ffprobe';
const video = path.resolve(process.argv[2] || '');
if (!fs.existsSync(video)) { console.error('usage: node analyze.mjs <video> [out-dir]'); process.exit(1); }
const out = path.resolve(process.argv[3] || video.replace(/\.[^.]+$/, '') + '-analysis');
fs.mkdirSync(out, { recursive: true });
const ff = (args, o = {}) => spawnSync(FFMPEG, ['-hide_banner', '-y', ...args], { encoding: 'utf8', maxBuffer: 1 << 28, ...o });

// --- container facts
const info = JSON.parse(spawnSync(FFPROBE, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', video], { encoding: 'utf8' }).stdout);
const v = info.streams.find(s => s.codec_type === 'video'), a = info.streams.find(s => s.codec_type === 'audio');
const dur = Number(info.format.duration);
const [fn, fd] = v.avg_frame_rate.split('/').map(Number), fps = fn / fd;

// --- cuts (scene score > 0.28) -> shots
const sc = ff(['-i', video, '-vf', "select='gt(scene,0.28)',showinfo", '-an', '-f', 'null', '-']);
let cuts = [...sc.stderr.matchAll(/pts_time:([\d.]+)/g)].map(m => Number(m[1]));
cuts = cuts.filter((t, i) => t > 0.15 && (i === 0 || t - cuts[i - 1] > 0.2));
const edges = [0, ...cuts, dur];
const shots = edges.slice(0, -1).map((s, i) => ({ n: i + 1, start: s, end: edges[i + 1], len: edges[i + 1] - s }));

// --- sheets
const tile = (times, file, cols) => {
  const dir = fs.mkdtempSync(path.join(out, '.t'));
  times.forEach((t, i) => ff(['-ss', String(t), '-i', video, '-frames:v', '1', '-vf', `scale=360:-2,drawtext=text='${t.toFixed(2)}s':x=6:y=6:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.7`, path.join(dir, String(i).padStart(4, '0') + '.png')]));
  ff(['-framerate', '1', '-i', path.join(dir, '%04d.png'), '-vf', `tile=${cols}x${Math.ceil(times.length / cols)}:padding=6:color=0x222222`, '-frames:v', '1', '-q:v', '3', path.join(out, file)]);
  fs.rmSync(dir, { recursive: true, force: true });
};
const portrait = v.height > v.width;
tile(shots.map(s => s.start + s.len / 2), 'shots.jpg', Math.min(shots.length, portrait ? 6 : 4));
const dense = []; for (let t = 0; t < dur; t += 0.25) dense.push(t);
tile(dense.slice(0, 160), 'dense.jpg', portrait ? 8 : 6);
cuts.slice(0, 12).forEach((c, i) => {
  const ts = []; for (let t = Math.max(0, c - 0.4); t <= Math.min(dur, c + 0.4); t += 1 / Math.min(fps, 30)) ts.push(t);
  tile(ts, `cut-${String(i + 1).padStart(2, '0')}.jpg`, portrait ? 9 : 6);
});

// --- palette: 8 dominant colours across the film
const pal = spawnSync(FFMPEG, ['-v', 'error', '-i', video, '-vf', 'fps=2,scale=160:-2,palettegen=max_colors=8:reserve_transparent=0:stats_mode=full', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 20 }).stdout;
const uniq = [...new Set([...Array(Math.floor(pal.length / 3))].map((_, i) => '#' + [...pal.subarray(i * 3, i * 3 + 3)].map(x => x.toString(16).padStart(2, '0')).join('')))].slice(0, 8);

// --- audio: loudness, onsets, tempo
let audio = 'no audio stream';
if (a) {
  const ln = ff(['-i', video, '-af', 'loudnorm=print_format=json', '-f', 'null', '-']).stderr;
  const lufs = (ln.match(/"input_i"\s*:\s*"([-\d.]+)"/) || [])[1];
  const sr = 11025, hop = 256;
  const pcm = spawnSync(FFMPEG, ['-v', 'error', '-i', video, '-ac', '1', '-ar', String(sr), '-f', 's16le', '-'], { maxBuffer: 1 << 30 }).stdout;
  const n = Math.floor(pcm.length / 2 / hop), env = new Float32Array(n);
  for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < hop; j++) { const s = pcm.readInt16LE((i * hop + j) * 2) / 32768; e += s * s; } env[i] = Math.sqrt(e / hop); }
  const flux = new Float32Array(n); for (let i = 1; i < n; i++) flux[i] = Math.max(0, env[i] - env[i - 1]);
  const mean = flux.reduce((x, y) => x + y, 0) / n;
  const onsets = []; for (let i = 2; i < n - 2; i++) if (flux[i] > mean * 4 && flux[i] >= flux[i - 1] && flux[i] > flux[i + 1] && (!onsets.length || (i * hop) / sr - onsets[onsets.length - 1] > 0.12)) onsets.push((i * hop) / sr);
  let best = 0, bpm = 0;
  for (let b = 70; b <= 180; b += 0.5) { const lag = Math.round((60 / b) * sr / hop); let s = 0; for (let i = lag; i < n; i++) s += flux[i] * flux[i - lag]; s /= n - lag; if (s > best) { best = s; bpm = b; } }
  const near = cuts.filter(c => onsets.some(o => Math.abs(o - c) < 0.08)).length;
  audio = `integrated loudness ${lufs} LUFS · tempo estimate ~${bpm} BPM (could be half or double) · ${onsets.length} onsets · ${near}/${cuts.length} cuts land within 80ms of an onset\n\nOnsets (s): ${onsets.map(o => o.toFixed(2)).join(', ')}`;
}

const lens = shots.map(s => s.len), avg = lens.reduce((x, y) => x + y, 0) / lens.length;
fs.writeFileSync(path.join(out, 'report.md'), `# Reference analysis: ${path.basename(video)}

**Frame:** ${v.width}x${v.height} (${portrait ? 'vertical' : v.width === v.height ? 'square' : 'landscape'}) · ${fps.toFixed(2)} fps · ${dur.toFixed(2)}s · ${v.codec_name}

**Pacing:** ${shots.length} shots by hard-cut detection · average ${avg.toFixed(2)}s · shortest ${Math.min(...lens).toFixed(2)}s · longest ${Math.max(...lens).toFixed(2)}s
(Seamless transforms and morphs do not register as cuts. Read dense.jpg to find those.)

| Shot | Start | End | Length |
|---|---|---|---|
${shots.map(s => `| ${s.n} | ${s.start.toFixed(2)} | ${s.end.toFixed(2)} | ${s.len.toFixed(2)} |`).join('\n')}

**Palette (dominant, most to least):** ${uniq.join(' ')}

**Audio:** ${audio}

**Sheets to read:** shots.jpg (one per shot) · dense.jpg (4 per second) · cut-NN.jpg (frame by frame around each cut)
`);
console.log(fs.readFileSync(path.join(out, 'report.md'), 'utf8'));
console.log('written to ' + out);
