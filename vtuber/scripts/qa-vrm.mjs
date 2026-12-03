#!/usr/bin/env node
/**
 * Quality-check a .vrm before selling it. No dependencies: reads the GLB directly.
 *
 *   node scripts/qa-vrm.mjs Miyu.vrm [--author Zash] [--title Miyu] [--json out.json] [--md out.md]
 *
 * Checks the VRM version and licence metadata, expressions, look-at, spring
 * bones, humanoid bones, triangle / material / texture budgets. Exits 1 if any
 * check FAILS (warnings do not fail).
 */
import { readFileSync, writeFileSync, statSync } from 'node:fs';

const args = { _: [] };
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) args[a.slice(2)] = process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] == null ? true : process.argv[++i];
  else args._.push(a);
}
const file = args._[0];
if (!file) {
  console.error('Usage: node scripts/qa-vrm.mjs model.vrm [--author Zash] [--title Miyu] [--json out.json] [--md out.md]');
  process.exit(2);
}
const wantAuthor = typeof args.author === 'string' ? args.author : 'Zash';
const wantTitle = typeof args.title === 'string' ? args.title : 'Miyu';

// ---- GLB ----
const buf = readFileSync(file);
if (buf.readUInt32LE(0) !== 0x46546c67) {
  console.error('Not a GLB/VRM file');
  process.exit(2);
}
let off = 12;
let json = null;
let bin = null;
while (off < buf.length) {
  const len = buf.readUInt32LE(off);
  const type = buf.readUInt32LE(off + 4);
  const data = buf.subarray(off + 8, off + 8 + len);
  if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8'));
  else if (type === 0x004e4942) bin = data;
  off += 8 + len;
}
const ext = json.extensions ?? {};
const v1 = ext.VRMC_vrm;
const v0 = ext.VRM;

const results = [];
const add = (level, name, detail) => results.push({ level, name, detail });
const pass = (n, d = '') => add('PASS', n, d);
const warn = (n, d = '') => add('WARN', n, d);
const fail = (n, d = '') => add('FAIL', n, d);
const info = (n, d = '') => add('INFO', n, d);

if (!v1 && !v0) {
  fail('VRM extension', 'No VRM or VRMC_vrm extension: this is a plain glTF, not a VRM');
} else {
  pass('VRM version', v1 ? `VRM 1.0 (specVersion ${v1.specVersion})` : `VRM 0.x (exporter ${v0.exporterVersion ?? '?'})`);
}
info('Generator', json.asset?.generator ?? 'unknown');
info('File size', `${(statSync(file).size / 1048576).toFixed(1)} MB`);

// ---- metadata ----
const meta = v1?.meta ?? v0?.meta ?? {};
const title = v1 ? meta.name : meta.title;
const authors = v1 ? (meta.authors ?? []).join(', ') : meta.author;
const eq = (a, b) => String(a ?? '').trim().toLowerCase() === String(b).trim().toLowerCase();
(eq(title, wantTitle) ? pass : fail)('Title', `"${title ?? ''}" (want "${wantTitle}")`);
(eq(authors, wantAuthor) ? pass : fail)('Author', `"${authors ?? ''}" (want "${wantAuthor}")`);
if (v1) {
  const com = meta.commercialUsage;
  (com === 'corporation' || com === 'personalProfit' ? pass : fail)('Commercial use', `${com ?? 'unset'} (want personalProfit or corporation)`);
  (meta.allowRedistribution === true ? fail : pass)('Redistribution', `allowRedistribution=${meta.allowRedistribution ?? false} (want false)`);
  (meta.modification && meta.modification !== 'prohibited' ? warn : pass)('Modification', `${meta.modification ?? 'prohibited'} (want prohibited)`);
  (meta.avatarPermission === 'everyone' ? pass : warn)('Allowed users', `${meta.avatarPermission ?? 'unset'} (want everyone, so buyers can use her)`);
  (meta.allowExcessivelyViolentUsage ? fail : pass)('Violent use', `${!!meta.allowExcessivelyViolentUsage} (want false)`);
  (meta.allowExcessivelySexualUsage ? fail : pass)('Sexual use', `${!!meta.allowExcessivelySexualUsage} (want false)`);
  info('Licence URL', meta.licenseUrl ?? 'none');
} else if (v0) {
  (meta.commercialUssageName === 'Allow' ? pass : fail)('Commercial use', `${meta.commercialUssageName ?? 'unset'} (want Allow)`);
  const lic = meta.licenseName ?? 'unset';
  (lic === 'Redistribution_Prohibited' ? pass : lic === 'Other' ? warn : fail)('Redistribution', `licenseName=${lic} (want Redistribution_Prohibited)`);
  (meta.allowedUserName === 'Everyone' ? pass : warn)('Allowed users', `${meta.allowedUserName ?? 'unset'} (want Everyone, so buyers can use her)`);
  (meta.violentUssageName === 'Allow' ? fail : pass)('Violent use', `${meta.violentUssageName ?? 'unset'} (want Disallow)`);
  (meta.sexualUssageName === 'Allow' ? fail : pass)('Sexual use', `${meta.sexualUssageName ?? 'unset'} (want Disallow)`);
}
if (/avatarsample|vroid ?sample/i.test(`${title} ${authors} ${meta.reference ?? ''} ${meta.contactInformation ?? ''}`) || /pixiv/i.test(String(authors))) {
  fail('Originality', 'Metadata mentions a VRoid sample / pixiv: do not sell a sample avatar');
}

// ---- expressions ----
const WANT = ['neutral', 'happy', 'angry', 'sad', 'relaxed', 'surprised', 'blink', 'blinkLeft', 'blinkRight', 'aa', 'ih', 'ou', 'ee', 'oh'];
const V0_MAP = { neutral: 'neutral', joy: 'happy', angry: 'angry', sorrow: 'sad', fun: 'relaxed', blink: 'blink', blink_l: 'blinkLeft', blink_r: 'blinkRight', a: 'aa', i: 'ih', u: 'ou', e: 'ee', o: 'oh', lookup: 'lookUp', lookdown: 'lookDown', lookleft: 'lookLeft', lookright: 'lookRight' };
const found = new Map(); // name -> number of morph binds
if (v1) {
  const ex = v1.expressions ?? {};
  for (const [k, v] of Object.entries({ ...(ex.preset ?? {}), ...(ex.custom ?? {}) })) {
    found.set(k, (v.morphTargetBinds?.length ?? 0) + (v.materialColorBinds?.length ?? 0) + (v.textureTransformBinds?.length ?? 0));
  }
} else if (v0) {
  for (const g of v0.blendShapeMaster?.blendShapeGroups ?? []) {
    const preset = String(g.presetName ?? 'unknown').toLowerCase();
    const name = preset !== 'unknown' ? (V0_MAP[preset] ?? preset) : String(g.name ?? '').toLowerCase();
    found.set(name, (g.binds?.length ?? 0) + (g.materialValues?.length ?? 0));
  }
}
const missing = [];
const empty = [];
for (const w of WANT) {
  const key = [...found.keys()].find((k) => k.toLowerCase() === w.toLowerCase());
  if (key == null) missing.push(w);
  else if (found.get(key) === 0 && w !== 'neutral') empty.push(w);
}
if (missing.length) fail('Expressions', `missing: ${missing.join(', ')}`);
else if (empty.length) fail('Expressions', `present but do nothing (no morph binds): ${empty.join(', ')}`);
else pass('Expressions', `all ${WANT.length} present (${found.size} total: ${[...found.keys()].join(', ')})`);

// ---- look-at ----
const la = v1 ? v1.lookAt : v0?.firstPerson;
if (v1) (la?.type ? pass : fail)('Look-at', la?.type ? `type ${la.type}` : 'missing: eyes will not follow the camera');
else if (v0) (la?.lookAtTypeName ? pass : fail)('Look-at', la?.lookAtTypeName ? `type ${la.lookAtTypeName}` : 'missing');

// ---- humanoid ----
const REQUIRED = ['hips', 'spine', 'head', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot'];
const NICE = ['chest', 'neck', 'leftEye', 'rightEye', 'leftShoulder', 'rightShoulder', 'leftToes', 'rightToes', 'leftIndexProximal', 'rightIndexProximal', 'leftThumbProximal', 'rightThumbProximal'];
const bones = new Set(v1 ? Object.keys(v1.humanoid?.humanBones ?? {}) : (v0?.humanoid?.humanBones ?? []).map((b) => b.bone));
const hasBone = (b) => bones.has(b) || bones.has(b.replace('ThumbProximal', 'ThumbMetacarpal'));
const missReq = REQUIRED.filter((b) => !hasBone(b));
const missNice = NICE.filter((b) => !hasBone(b));
if (missReq.length) fail('Humanoid bones', `missing required: ${missReq.join(', ')}`);
else if (missNice.length) warn('Humanoid bones', `${bones.size} mapped; missing optional: ${missNice.join(', ')}`);
else pass('Humanoid bones', `${bones.size} mapped, incl. eyes and fingers`);

// ---- spring bones ----
let springs = 0;
let joints = 0;
let colliders = 0;
if (v1) {
  const sb = ext.VRMC_springBone;
  springs = sb?.springs?.length ?? 0;
  joints = (sb?.springs ?? []).reduce((n, s) => n + (s.joints?.length ?? 0), 0);
  colliders = sb?.colliders?.length ?? 0;
} else if (v0) {
  const sa = v0.secondaryAnimation;
  springs = sa?.boneGroups?.length ?? 0;
  joints = (sa?.boneGroups ?? []).reduce((n, s) => n + (s.bones?.length ?? 0), 0);
  colliders = (sa?.colliderGroups ?? []).reduce((n, c) => n + (c.colliders?.length ?? 0), 0);
}
if (!springs) fail('Spring bones', 'none: hair and skirt will be rigid');
else (colliders ? pass : warn)('Spring bones', `${springs} groups, ${joints} ${v1 ? 'joints' : 'root bones'}, ${colliders} colliders${colliders ? '' : ' (hair may clip through the body)'}`);

// ---- geometry ----
let tris = 0;
let prims = 0;
let morphs = 0;
for (const m of json.meshes ?? []) {
  for (const p of m.primitives ?? []) {
    prims++;
    const acc = json.accessors[p.indices ?? p.attributes.POSITION];
    tris += Math.floor(acc.count / 3);
    morphs = Math.max(morphs, p.targets?.length ?? 0);
  }
}
const triMsg = `${tris.toLocaleString('en-US')} triangles, ${prims} draw calls, ${json.meshes?.length ?? 0} meshes, ${morphs} blend shapes`;
if (tris > 120000) fail('Polycount', `${triMsg} (over 120k: too heavy, raise VRoid's polygon reduction on export)`);
else if (tris > 70000) warn('Polycount', `${triMsg} (over 70k: fine on PC, heavy for phones / VRChat)`);
else pass('Polycount', triMsg);

const mats = json.materials?.length ?? 0;
if (mats > 30) fail('Materials', `${mats} (over 30: turn on material merge / texture atlas in VRoid export)`);
else if (mats > 16) warn('Materials', `${mats} (over 16: consider material reduction in VRoid export)`);
else pass('Materials', `${mats}`);
info('Bones', `${json.nodes?.length ?? 0} nodes, ${json.skins?.length ?? 0} skins`);

// ---- textures ----
function imageSize(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20), 'png'];
  if (b[0] === 0xff && b[1] === 0xd8) {
    let p = 2;
    while (p < b.length - 9) {
      if (b[p] !== 0xff) { p++; continue; }
      const mk = b[p + 1];
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5), 'jpeg'];
      p += 2 + b.readUInt16BE(p + 2);
    }
  }
  return [0, 0, '?'];
}
const sizes = [];
let texBytes = 0;
for (const img of json.images ?? []) {
  if (img.bufferView == null || !bin) continue;
  const bv = json.bufferViews[img.bufferView];
  const data = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
  texBytes += bv.byteLength;
  const [w, h, kind] = imageSize(data);
  sizes.push({ name: img.name ?? '', w, h, kind });
}
const big = sizes.filter((s) => Math.max(s.w, s.h) > 2048);
const hist = {};
for (const s of sizes) hist[`${s.w}x${s.h}`] = (hist[`${s.w}x${s.h}`] ?? 0) + 1;
const texMsg = `${sizes.length} textures, ${(texBytes / 1048576).toFixed(1)} MB: ${Object.entries(hist).map(([k, v]) => `${v}×${k}`).join(', ')}`;
if (big.length) warn('Textures', `${texMsg}. Over 2048px: ${big.map((s) => s.name || '?').join(', ')}`);
else if (!sizes.length) fail('Textures', 'none embedded');
else pass('Textures', texMsg);

// ---- report ----
const counts = { PASS: 0, WARN: 0, FAIL: 0, INFO: 0 };
for (const r of results) counts[r.level]++;
const verdict = counts.FAIL ? 'NOT READY' : counts.WARN ? 'READY (with warnings)' : 'READY';
const lines = results.map((r) => `${r.level.padEnd(4)}  ${r.name.padEnd(16)} ${r.detail}`);
console.log(`QA: ${file}\n${lines.join('\n')}\n\nVerdict: ${verdict} (${counts.PASS} pass, ${counts.WARN} warn, ${counts.FAIL} fail)`);
const summary = { file, verdict, counts, version: v1 ? '1.0' : v0 ? '0.x' : null, triangles: tris, materials: mats, textures: sizes, expressions: [...found.keys()], results };
if (typeof args.json === 'string') writeFileSync(args.json, JSON.stringify(summary, null, 2));
if (typeof args.md === 'string') {
  const icon = { PASS: '✅', WARN: '⚠️', FAIL: '❌', INFO: 'ℹ️' };
  writeFileSync(
    args.md,
    `# VRM QA: ${file.split(/[\\/]/).pop()}\n\n**Verdict: ${verdict}** (${counts.PASS} pass, ${counts.WARN} warn, ${counts.FAIL} fail)\n\n| | Check | Detail |\n|---|---|---|\n${results.map((r) => `| ${icon[r.level]} | ${r.name} | ${r.detail.replace(/\|/g, '\\|')} |`).join('\n')}\n`,
  );
}
process.exit(counts.FAIL ? 1 : 0);
