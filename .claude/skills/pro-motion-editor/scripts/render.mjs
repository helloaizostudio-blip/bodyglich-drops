#!/usr/bin/env node
// Frame-accurate renderer: drives a page that exposes window.FILM + window.seek(t),
// screenshots every frame and pipes it to ffmpeg.
//
//   node render.mjs <project-dir>                 full render -> <project>/out/film.mp4
//   node render.mjs <project-dir> --contact       one still per shot -> out/contact.jpg
//   node render.mjs <project-dir> --at 1.7,4.2    stills at those times -> out/stills.jpg
//   node render.mjs <project-dir> --strip 2.0,2.6 every frame in the window -> out/strip.jpg
//   options: --from s --to s --fps n --scale 0.5 --cols n --out path --crf n --quiet
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
for (const p of ['playwright', '/opt/node-tools/node_modules/playwright']) {
  try { ({ chromium } = require(p)); break; } catch {}
}
if (!chromium) { console.error('playwright not found: npm i -D playwright && npx playwright install chromium'); process.exit(1); }

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const project = path.resolve(argv.find(a => !a.startsWith('--') && fs.existsSync(a) && fs.statSync(a).isDirectory()) || '.');
const flag = name => argv.includes('--' + name);
const opt = (name, d) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : d; };
if (!fs.existsSync(path.join(project, 'index.html'))) { console.error(`no index.html in ${project}`); process.exit(1); }
const outDir = path.join(project, 'out');
fs.mkdirSync(outDir, { recursive: true });

// Static server: /lib/* comes from the skill, everything else from the project.
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.json': 'application/json', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const root = p.startsWith('/lib/') ? here : project;
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const scale = Number(opt('scale', 1));
const browser = await chromium.launch({ args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'] });
const fail = async msg => { console.error('\nFAILED: ' + msg); await browser.close(); server.close(); process.exit(1); };

// Read the film size first, then open the real page at that size.
const probe = await browser.newPage();
await probe.goto(url);
await probe.waitForFunction('window.FILM && window.seek', null, { timeout: 15000 }).catch(() => fail('page never defined window.FILM and window.seek'));
const FILM = await probe.evaluate('window.FILM');
await probe.close();

const ctx = await browser.newContext({ viewport: { width: FILM.width, height: FILM.height }, deviceScaleFactor: scale });
const page = await ctx.newPage();
let now = 0;
page.on('pageerror', e => fail(`page error at t=${now.toFixed(3)}s: ${e.message}`));
// Enforce the contract: no randomness, no CSS-driven time.
await page.addInitScript(() => { Math.random = () => { throw new Error('Math.random is banned: use rng(seed) from /lib/motion.js'); }; });
await page.goto(url);
await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}' });
await page.waitForFunction('window.FILM && window.seek');
await page.evaluate('document.fonts.ready');
const seek = async t => { now = t; await page.evaluate(x => window.seek(x), t); };
const W = Math.round(FILM.width * scale), H = Math.round(FILM.height * scale);

// ---------- stills: contact sheet, chosen times, or a transition strip ----------
const fps = Number(opt('fps', FILM.fps || 30));
let times = null, sheet = null;
if (flag('contact')) { times = FILM.shots.map(s => s.still); sheet = 'contact.jpg'; }
else if (flag('at')) { times = opt('at').split(',').map(Number); sheet = 'stills.jpg'; }
else if (flag('strip')) {
  const [a, b] = opt('strip').split(',').map(Number);
  times = []; for (let f = Math.round(a * fps); f <= Math.round(b * fps); f++) times.push(f / fps);
  sheet = 'strip.jpg';
}
if (times) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stills-'));
  await page.evaluate(() => {
    const d = document.createElement('div'); d.id = '__t';
    d.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#000;color:#fff;font:600 3vw/1 monospace;padding:.5vw 1vw';
    document.documentElement.appendChild(d);
  });
  for (let i = 0; i < times.length; i++) {
    await seek(times[i]);
    await page.evaluate(([i, t]) => { document.getElementById('__t').textContent = `${i + 1} · ${t.toFixed(2)}s`; }, [i, times[i]]);
    await page.screenshot({ path: path.join(tmp, String(i).padStart(4, '0') + '.png') });
  }
  const cols = Number(opt('cols', Math.min(times.length, FILM.height > FILM.width ? 6 : 4)));
  const rows = Math.ceil(times.length / cols);
  const tileW = Math.min(W, Math.floor(2400 / cols));
  const out = path.resolve(opt('out', path.join(outDir, sheet)));
  const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(tmp, '%04d.png'),
    '-vf', `scale=${tileW}:-2,tile=${cols}x${rows}:padding=8:color=0x222222`, '-frames:v', '1', '-q:v', '3', out], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  await browser.close(); server.close();
  if (r.status !== 0) process.exit(1);
  console.log(`${sheet}: ${times.length} frames -> ${out}`);
  process.exit(0);
}

// ---------- full render ----------
const from = Number(opt('from', 0)), to = Number(opt('to', FILM.duration));
const first = Math.round(from * fps), last = Math.round(to * fps);
const silent = path.join(outDir, '.silent.mp4');
const out = path.resolve(opt('out', path.join(outDir, 'film.mp4')));
const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
  '-vf', `scale=${W - (W % 2)}:${H - (H % 2)}:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', opt('crf', '16'), '-pix_fmt', 'yuv420p',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
  '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const started = Date.now();
for (let f = first; f < last; f++) {
  await seek(f / fps);
  const buf = await page.screenshot({ type: 'jpeg', quality: 100 });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (!flag('quiet') && (f - first) % fps === 0) process.stdout.write(`\r${(f / fps).toFixed(1)}s / ${to}s`);
}
ff.stdin.end();
const code = await new Promise(r => ff.on('close', r));
await browser.close(); server.close();
if (code !== 0) { console.error('ffmpeg encode failed'); process.exit(1); }

// ---------- audio: sounds/audio.(wav|mp3|m4a), two-pass loudnorm to -14 LUFS ----------
const audio = ['wav', 'mp3', 'm4a'].map(e => path.join(project, 'sounds', 'audio.' + e)).find(fs.existsSync);
if (audio && from === 0) {
  const target = 'I=-14:TP=-1:LRA=11';
  const m = spawnSync(FFMPEG, ['-hide_banner', '-i', audio, '-af', `loudnorm=${target}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const j = JSON.parse(m.stderr.slice(m.stderr.lastIndexOf('{')));
  const af = `loudnorm=${target}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
  const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', silent, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    '-af', af, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(1);
  fs.rmSync(silent);
  console.log(`\naudio: ${path.basename(audio)} (measured ${j.input_i} LUFS -> -14)`);
} else {
  fs.renameSync(silent, out);
  console.log('\naudio: none (no sounds/audio.wav|mp3|m4a) - video is silent');
}
const secs = ((Date.now() - started) / 1000).toFixed(1);
console.log(`${out}\n${W}x${H} @ ${fps}fps, ${(to - from).toFixed(2)}s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, rendered in ${secs}s`);
