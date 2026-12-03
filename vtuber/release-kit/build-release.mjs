#!/usr/bin/env node
/**
 * Build the release folder for a finished model.
 *
 *   node release-kit/build-release.mjs path/to/Miyu.vrm [--out release] [--force]
 *
 * Runs the QA check (refuses to package a failing model unless --force),
 * copies LICENSE/README/listing, and zips Miyu.vrm + LICENSE.txt + README.txt
 * into Miyu-VRM-v1.zip. Needs the `zip` command (on Windows: use
 * `tar -a -c -f Miyu-VRM-v1.zip Miyu.vrm LICENSE.txt README.txt` instead).
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const force = argv.includes('--force');
const outIdx = argv.indexOf('--out');
const out = resolve(outIdx >= 0 ? argv[outIdx + 1] : 'release');
const vrm = argv.find((a, i) => !a.startsWith('--') && i !== outIdx + 1);
if (!vrm || !existsSync(vrm)) {
  console.error('Usage: node release-kit/build-release.mjs path/to/Miyu.vrm [--out release] [--force]');
  process.exit(2);
}
mkdirSync(out, { recursive: true });
const qa = spawnSync(process.execPath, [join(here, '..', 'scripts', 'qa-vrm.mjs'), vrm, '--json', join(out, 'qa-report.json'), '--md', join(out, 'QA-REPORT.md')], { stdio: 'inherit' });
if (qa.status !== 0 && !force) {
  console.error('\nQA failed: not packaging. Fix the model, or pass --force to package anyway.');
  process.exit(1);
}
copyFileSync(vrm, join(out, 'Miyu.vrm'));
for (const f of ['LICENSE.txt', 'README.txt']) copyFileSync(join(here, f), join(out, f));
// Fill the specs into the listing from the QA report.
const r = JSON.parse(readFileSync(join(out, 'qa-report.json'), 'utf8'));
const maxTex = Math.max(0, ...r.textures.map((t) => Math.max(t.w, t.h)));
writeFileSync(
  join(out, 'listing.txt'),
  readFileSync(join(here, 'listing.txt'), 'utf8')
    .replace('[0.x / 1.0]', r.version ?? '?')
    .replace('Triangles: [from QA report]', `Triangles: ${r.triangles.toLocaleString('en-US')}`)
    .replace('Materials: [from QA report]', `Materials: ${r.materials}`)
    .replace('[2048]', String(maxTex)),
);
const zip = join(out, 'Miyu-VRM-v1.zip');
rmSync(zip, { force: true });
const z = spawnSync('zip', ['-j', '-9', zip, join(out, 'Miyu.vrm'), join(out, 'LICENSE.txt'), join(out, 'README.txt')], { stdio: 'inherit' });
if (z.status !== 0) {
  console.error('zip failed (is `zip` installed?)');
  process.exit(1);
}
console.log(`\nRelease ready in ${out}`);
