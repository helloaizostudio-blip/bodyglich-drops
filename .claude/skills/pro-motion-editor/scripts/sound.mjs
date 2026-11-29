#!/usr/bin/env node
// Sound design from a cue sheet. Builds <project>/sounds/audio.wav, which render.mjs muxes in.
//
//   node sound.mjs <project-dir>
//
// <project>/sounds/cues.json:
//   { "duration": 12,
//     "music": { "file": "track.mp3", "gain": -8, "start": 0, "fadeOut": 0.8 },   // optional, the user's file
//     "cues": [ { "t": 0.20, "sfx": "whoosh" }, { "t": 0.52, "sfx": "hit", "gain": -3 },
//               { "t": 3.10, "file": "my-click.wav", "gain": -6 } ] }
//
// Built-in synthesized sfx (no downloads, no licences): whoosh, whooshUp, hit, sub, pop, tick, click, riser, shimmer.
// "t" is where the sound's PEAK lands, not where it starts, so a whoosh at t=1.0 crests on the cut at 1.0.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const project = path.resolve(process.argv[2] || '.');
const dir = path.join(project, 'sounds');
const sheet = JSON.parse(fs.readFileSync(path.join(dir, 'cues.json'), 'utf8'));
const cache = path.join(dir, '.sfx');
fs.mkdirSync(cache, { recursive: true });

// name -> { peak: seconds from start to the loud moment, src: lavfi source, af: filter chain }
const SFX = {
  whoosh:   { peak: 0.22, src: 'anoisesrc=d=0.45:c=pink:a=0.9:seed=3', af: "bandpass=f=1400:w=1200,volume='pow(sin(PI*t/0.45),2.2)':eval=frame,highpass=f=180" },
  whooshUp: { peak: 0.30, src: 'anoisesrc=d=0.40:c=white:a=0.7:seed=5', af: "highpass=f=900,lowpass=f=7000,volume='pow(t/0.40,2.5)*(1-pow(t/0.40,12))':eval=frame" },
  hit:      { peak: 0.00, src: "aevalsrc='0.95*sin(2*PI*(52+90*exp(-t*28))*t)*exp(-t*9)+0.25*(random(0)*2-1)*exp(-t*60)':d=0.5", af: 'lowpass=f=5000' },
  sub:      { peak: 0.00, src: "aevalsrc='0.95*sin(2*PI*(38+50*exp(-t*14))*t)*exp(-t*4.5)':d=0.9", af: 'lowpass=f=220' },
  pop:      { peak: 0.00, src: "aevalsrc='0.8*sin(2*PI*(420+900*exp(-t*55))*t)*exp(-t*38)':d=0.14", af: 'highpass=f=200' },
  tick:     { peak: 0.00, src: "aevalsrc='0.6*sin(2*PI*2600*t)*exp(-t*160)':d=0.05", af: 'highpass=f=1200' },
  click:    { peak: 0.00, src: "aevalsrc='0.7*(random(0)*2-1)*exp(-t*420)+0.4*sin(2*PI*1900*t)*exp(-t*220)':d=0.04", af: 'highpass=f=700' },
  riser:    { peak: 1.20, src: 'anoisesrc=d=1.2:c=white:a=0.6:seed=9', af: "highpass=f=500,volume='pow(t/1.2,3)':eval=frame,aphaser=in_gain=0.6:speed=0.4" },
  shimmer:  { peak: 0.02, src: "aevalsrc='(0.3*sin(2*PI*2093*t)+0.25*sin(2*PI*3136*t)+0.2*sin(2*PI*4186*t))*exp(-t*5)':d=0.9", af: 'highpass=f=1500,aecho=0.8:0.5:60:0.3' },
};

const run = args => {
  const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('ffmpeg failed'); process.exit(1); }
};
const synth = name => {
  const s = SFX[name];
  if (!s) { console.error(`unknown sfx "${name}". have: ${Object.keys(SFX).join(', ')}`); process.exit(1); }
  const f = path.join(cache, name + '.wav');
  if (!fs.existsSync(f)) run(['-f', 'lavfi', '-i', s.src, '-af', `${s.af},aresample=48000`, '-ac', '2', f]);
  return f;
};

const inputs = [], filters = [], labels = [];
const add = (file, startSec, gainDb, extra = '') => {
  const i = inputs.length / 2;
  inputs.push('-i', file);
  const ms = Math.max(0, Math.round(startSec * 1000));
  filters.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${gainDb}dB${extra},adelay=${ms}:all=1[a${i}]`);
  labels.push(`[a${i}]`);
};
if (sheet.music) {
  const m = sheet.music, fo = m.fadeOut ?? 0.8;
  add(path.join(dir, m.file), m.start ?? 0, m.gain ?? -8, `,afade=t=out:st=${Math.max(0, sheet.duration - (m.start ?? 0) - fo)}:d=${fo}`);
}
for (const c of sheet.cues || []) {
  if (c.file) add(path.join(dir, c.file), c.t - (c.peak ?? 0), c.gain ?? 0);
  else add(synth(c.sfx), c.t - SFX[c.sfx].peak, c.gain ?? 0);
}
if (!labels.length) { console.error('cues.json has no music and no cues'); process.exit(1); }
const out = path.join(dir, 'audio.wav');
run([...inputs, '-filter_complex',
  `${filters.join(';')};${labels.join('')}amix=inputs=${labels.length}:normalize=0:dropout_transition=0,alimiter=limit=0.89,apad[m]`,
  '-map', '[m]', '-t', String(sheet.duration), '-ar', '48000', '-ac', '2', out]);
console.log(`${out}: ${labels.length} layers, ${sheet.duration}s. render.mjs will normalise it to -14 LUFS and mux it.`);
