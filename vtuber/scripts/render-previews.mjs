#!/usr/bin/env node
/**
 * Product shots of a VRM: still screenshots plus a turnaround sheet for QA.
 *
 *   npm run dev            # in another terminal
 *   node scripts/render-previews.mjs --model /models/Miyu.vrm --out release/screenshots
 *
 * The model must be reachable by the dev server (put it in public/models/).
 * Shows the model exactly as exported: no recolouring, accessories or effects.
 * Options: --url http://localhost:5173  --bgcolor '#f3edf7'  --width 1200  --height 1600
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) args[a.slice(2)] = process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] == null ? true : process.argv[++i];
}
const model = String(args.model ?? '/models/Miyu.vrm');
const out = resolve(String(args.out ?? 'release/screenshots'));
const url = String(args.url ?? 'http://localhost:5173');
const width = Number(args.width ?? 1200);
const height = Number(args.height ?? 1600);
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');

const SHOTS = [
  { name: '01-front-bust', camera: 'bust', expression: 'neutral', rot: 0 },
  { name: '02-smile', camera: 'bust', expression: 'happy', rot: 0 },
  { name: '03-surprised', camera: 'bust', expression: 'surprised', rot: 0 },
  { name: '04-side-angle', camera: 'upper', expression: 'happy', rot: 38 },
  { name: '05-full-body', camera: 'full', expression: 'happy', rot: 0 },
  // QA only (not for the listing)
  { name: 'qa-full-side', camera: 'full', expression: 'neutral', rot: 90 },
  { name: 'qa-full-back', camera: 'full', expression: 'neutral', rot: 180 },
  { name: 'qa-face-angry', camera: 'face', expression: 'angry', rot: 0 },
  { name: 'qa-face-sad', camera: 'face', expression: 'sad', rot: 0 },
  { name: 'qa-face-blink', camera: 'face', expression: 'neutral', rot: 0, raw: { blink: 1 } },
  { name: 'qa-face-aa', camera: 'face', expression: 'neutral', rot: 0, raw: { aa: 1 } },
  { name: 'qa-face-oh', camera: 'face', expression: 'neutral', rot: 0, raw: { oh: 1 } },
];

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const scale = width / 600;
  const page = await (await browser.newContext({ viewport: { width: 600, height: Math.round(height / scale) }, deviceScaleFactor: scale })).newPage();
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.addInitScript(
    (s) => localStorage.setItem('vtuber-studio.settings.v2', JSON.stringify(s)),
    {
      cameraPreset: 'bust', quality: 'high', maxFps: 0, glow: false, sparkles: false, showLive: false, showStats: false,
      showMicStatus: false, streamTitle: '', expression: 'neutral', idleFidgets: false, autoBlink: false,
      background: 'solid', bgColor: typeof args.bgcolor === 'string' ? args.bgcolor : '#f3edf7', look: {},
    },
  );
  await page.goto(`${url}/?mode=stream&model=${encodeURIComponent(model)}`);
  await page.waitForFunction(() => window.__aiko?.avatar?.kind === 'vrm', null, { timeout: 180000 });
  await page.evaluate(() => {
    const e = window.__aiko;
    e.manual = true;
    for (let i = 0; i < 90; i++) e.step(1 / 30);
  });
  for (const s of SHOTS) {
    await page.evaluate((s) => {
      const e = window.__aiko;
      window.__settings?.set?.({ cameraPreset: s.camera, expression: s.expression, modelRotation: s.rot });
      for (let i = 0; i < 45; i++) e.step(1 / 30);
      if (s.raw) {
        const em = e.avatar.vrm?.expressionManager;
        for (const [k, v] of Object.entries(s.raw)) em?.setValue(k, v);
        em?.update();
        e.avatar.vrm?.scene.updateMatrixWorld(true);
        window.__aiko.snapshot();
      }
    }, s);
    await page.screenshot({ path: join(out, `${s.name}.png`), timeout: 120000, animations: 'disabled' });
    console.log('saved', s.name);
  }
} finally {
  await browser.close();
}
