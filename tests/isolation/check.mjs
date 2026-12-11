// Secret isolation check (node, not the Workers pool): Worker sources must not reference local
// credential files or the deploy tooling, and a dry-run bundle must not contain fake credentials
// injected through the Wrangler environment.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FAKE_TOKEN = 'FAKE-TOKEN-' + 'x9q7z1k3m5n8';
const FAKE_ACCOUNT = 'fakeacct' + '0123456789abcdef0123456789';
let failures = 0;
const bad = (m) => { failures++; console.error('FAIL: ' + m); };

function walk(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

for (const f of walk(join(root, 'src'))) {
  const c = readFileSync(f, 'utf8');
  if (/appsetting|tools\/deploy|CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID/i.test(c)) bad(`${f} references local credential material`);
}

const out = mkdtempSync(join(tmpdir(), 'fali-bundle-'));
const r = spawnSync(process.execPath, [join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js'), 'deploy', '--dry-run', '--outdir', out], {
  cwd: root, encoding: 'utf8', shell: false,
  env: { ...process.env, CLOUDFLARE_API_TOKEN: FAKE_TOKEN, CLOUDFLARE_ACCOUNT_ID: FAKE_ACCOUNT, WRANGLER_SEND_METRICS: 'false' },
});
if (r.status !== 0) bad('wrangler dry-run failed');
const logs = (r.stdout ?? '') + (r.stderr ?? '');
if (logs.includes(FAKE_TOKEN)) bad('token leaked in wrangler output');
for (const f of walk(out)) {
  const c = readFileSync(f, 'utf8');
  if (c.includes(FAKE_TOKEN) || c.includes(FAKE_ACCOUNT)) bad(`credential found in bundle file ${f}`);
}
rmSync(out, { recursive: true, force: true });

if (failures) process.exit(1);
console.log('isolation OK');
