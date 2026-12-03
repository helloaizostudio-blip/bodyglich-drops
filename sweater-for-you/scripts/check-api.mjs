// Quick sanity check of your server-side AI configuration: `npm run check:api`
// Reads .env, reports which provider will be used, and verifies the key with a cheap API call.
import { readFileSync, existsSync } from 'node:fs';
import { readConfig } from '../server/knit.js';

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const cfg = readConfig();
if (!cfg.provider) {
  console.log('✗ No AI key found. Add REPLICATE_API_TOKEN or OPENAI_API_KEY to .env');
  process.exit(1);
}
const [url, key] =
  cfg.provider === 'replicate'
    ? ['https://api.replicate.com/v1/account', cfg.replicateKey]
    : ['https://api.openai.com/v1/models', cfg.openaiKey];
const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } }).catch((e) => ({ ok: false, status: e.message }));
console.log(res.ok ? `✓ ${cfg.provider} key works. Ready to knit 🧶` : `✗ ${cfg.provider} key check failed (${res.status})`);
process.exit(res.ok ? 0 : 1);
