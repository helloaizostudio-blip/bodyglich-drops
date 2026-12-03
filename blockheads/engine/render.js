#!/usr/bin/env node
// Blockheads renderer: headless Chromium (three.js) -> JPEG frames -> ffmpeg H.264.
// Usage: node render.js <timeline.json> [--out out/x.mp4] [--res full|half|WxH] [--workers N]
//        [--from sec] [--to sec] [--stills t1,t2,...] [--sheet] [--crf 18] [--q 0.92] [--msaa 4] [--shadow 2048]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = __dirname;
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : d; };
const tlPath = args.find((a) => a.endsWith('.json'));
if (!tlPath) { console.error('usage: node render.js <timeline.json> [--out f.mp4] [--res full|half] [--workers N] [--stills t,t] [--sheet]'); process.exit(1); }
const TL = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
const name = path.basename(tlPath, '.json');
const res = String(opt('res', TL.render?.res || 'full'));
let [W, H] = res === 'full' ? [1080, 1920] : res === 'half' ? [540, 960] : res.split('x').map(Number);
const OUT_W = +opt('outw', 1080), OUT_H = +opt('outh', 1920);
const fps = TL.fps || 30, duration = TL.duration || 8;
const out = path.resolve(opt('out', path.join(ROOT, 'out', name + '.mp4')));
const workers = +opt('workers', 3);
const crf = +opt('crf', 18), q = +opt('q', 0.92);
const extra = (opt('msaa') ? `&msaa=${opt('msaa')}` : '') + (opt('shadow') ? `&shadow=${opt('shadow')}` : '');

const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
function serve() {
  return new Promise((ok) => {
    const srv = http.createServer((req, rs) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      let f = u === '/__timeline.json' ? path.resolve(tlPath) : path.join(ROOT, u);
      if (!f.startsWith(ROOT) && u !== '/__timeline.json') { rs.writeHead(403); return rs.end(); }
      fs.readFile(f, (e, d) => { if (e) { rs.writeHead(404); return rs.end(); } rs.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); rs.end(d); });
    });
    srv.listen(0, '127.0.0.1', () => ok(srv));
  });
}

async function openPage(browser, port) {
  const page = await browser.newPage({ viewport: { width: Math.min(W, 1200), height: Math.min(H, 1200) } });
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall')) console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/web/index.html?tl=/__timeline.json&w=${W}&h=${H}${extra}`);
  await page.waitForFunction(() => window.ENGINE && (window.ENGINE.ready || window.ENGINE.error), null, { timeout: 120000 });
  const err = await page.evaluate(() => window.ENGINE.error);
  if (err) throw new Error(err);
  return page;
}
const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

function ffmpegSeg(file) {
  const vf = W === OUT_W && H === OUT_H ? 'format=yuv420p' : `scale=${OUT_W}:${OUT_H}:flags=lanczos,format=yuv420p`;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-',
    '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(fps), '-threads', '2', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  return ff;
}

async function renderRange(port, f0, f1, segFile, wi, stats) {
  const browser = await launch();
  const page = await openPage(browser, port);
  const ff = ffmpegSeg(segFile);
  const done = new Promise((ok, no) => ff.on('close', (c) => (c === 0 ? ok() : no(new Error('ffmpeg exit ' + c)))));
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    const url = await page.evaluate(([t, q]) => window.renderAndGrab(t, q), [f / fps, q]);
    const buf = Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    stats.done++;
    if (stats.done % 15 === 0 || f === f1 - 1) {
      const el = (Date.now() - stats.start) / 1000;
      process.stdout.write(`\r  frames ${stats.done}/${stats.total}  wall ${(el / stats.done).toFixed(3)} s/frame  (worker${wi} ${((Date.now() - t0) / 1000 / (f - f0 + 1)).toFixed(3)} s/frame each)   `);
    }
  }
  ff.stdin.end();
  await done;
  await browser.close();
}

async function stills(port, times) {
  const browser = await launch();
  const page = await openPage(browser, port);
  fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
  for (const t of times) {
    const t0 = Date.now();
    const url = await page.evaluate((t) => { window.renderFrame(t); return window.grabPNG(); }, t);
    const f = path.join(ROOT, 'out', `${name}_t${t.toFixed(2)}.png`);
    fs.writeFileSync(f, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
    console.log(f, ((Date.now() - t0) / 1000).toFixed(2) + 's');
  }
  await browser.close();
}

function sheet(video, png) {
  const n = 9, step = duration / n;
  const sel = Array.from({ length: n }, (_, i) => `between(t\\,${(step * (i + 0.5) - 0.5 / fps).toFixed(3)}\\,${(step * (i + 0.5) + 0.5 / fps).toFixed(3)})`).join('+');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', video, '-vf', `select='${sel}',scale=360:640,tile=3x3:padding=6:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', png]);
  console.log('sheet ->', png);
}

(async () => {
  const srv = await serve();
  const port = srv.address().port;
  try {
    if (opt('stills')) { await stills(port, String(opt('stills')).split(',').map(Number)); return; }
    const F0 = Math.round(+opt('from', 0) * fps), F1 = Math.round(+opt('to', duration) * fps);
    const total = F1 - F0;
    const nW = Math.max(1, Math.min(workers, Math.ceil(total / 10)));
    const tmp = fs.mkdtempSync(path.join(ROOT, 'out', '.seg-'));
    console.log(`render ${name}: ${total} frames @ ${W}x${H} -> ${OUT_W}x${OUT_H}, ${nW} worker(s)`);
    const stats = { done: 0, total, start: Date.now() };
    const segs = [];
    const jobs = [];
    for (let i = 0; i < nW; i++) {
      const a = F0 + Math.floor((total * i) / nW), b = F0 + Math.floor((total * (i + 1)) / nW);
      const seg = path.join(tmp, `seg${i}.mp4`); segs.push(seg);
      jobs.push(renderRange(port, a, b, seg, i, stats));
    }
    await Promise.all(jobs);
    const el = (Date.now() - stats.start) / 1000;
    console.log(`\n  done in ${el.toFixed(1)} s  => ${(el / total).toFixed(3)} s/frame wall-clock`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const list = path.join(tmp, 'list.txt');
    fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join('\n'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log('video ->', out);
    if (opt('sheet')) sheet(out, out.replace(/\.mp4$/, '_sheet.png'));
  } finally { srv.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
