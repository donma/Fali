// Local-only deployment helper. Never imported by the Worker.
// Usage: node tools/deploy/deploy.mjs <check|secret NAME|deploy> [--authorize] [--create-db] [--dry-run]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const settingPath = join(root, 'appsetting.json');
const wranglerConfig = join(root, 'wrangler.jsonc');
const DB_NAME = 'fali-db';
const WORKER = 'falidb';

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (f) => args.includes(f);

const mask = (s) => (s && s.length > 4 ? '****' + s.slice(-4) : '****');
const fail = (m) => {
  console.error('[deploy] ' + m);
  process.exit(1);
};
const info = (m) => console.log('[deploy] ' + m);

function loadSettings() {
  if (!existsSync(settingPath)) fail(`Missing ${settingPath}. Copy appsetting.example.json to appsetting.json and fill Cloudflare.AccountId and Cloudflare.ApiToken.`);
  let j;
  try {
    j = JSON.parse(readFileSync(settingPath, 'utf8'));
  } catch {
    fail(`${settingPath} is not valid JSON.`);
  }
  const missing = [];
  const accountId = j?.Cloudflare?.AccountId;
  const apiToken = j?.Cloudflare?.ApiToken;
  if (typeof accountId !== 'string' || !accountId.trim()) missing.push('Cloudflare.AccountId');
  if (typeof apiToken !== 'string' || !apiToken.trim()) missing.push('Cloudflare.ApiToken');
  if (missing.length) fail(`${settingPath} is missing or has empty: ${missing.join(', ')}`);
  return { accountId: accountId.trim(), apiToken: apiToken.trim() };
}

function run(file, fileArgs, { env = {}, capture = false, stdin = 'inherit' } = {}) {
  const r = spawnSync(file, fileArgs, {
    cwd: root,
    shell: false,
    encoding: 'utf8',
    stdio: [stdin, capture ? 'pipe' : 'inherit', capture ? 'pipe' : 'inherit'],
    env: { ...process.env, ...env },
  });
  return r;
}

const nodeBin = (rel) => [process.execPath, join(root, 'node_modules', ...rel)];
function npmScript(rel, rest, env) {
  const [exe, script] = nodeBin(rel);
  return run(exe, [script, ...rest], { env });
}

function checkGit() {
  const ignored = run('git', ['check-ignore', '-q', 'appsetting.json'], { capture: true });
  if (ignored.status !== 0) fail('appsetting.json is not git-ignored. Fix .gitignore first.');
  const tracked = run('git', ['ls-files', '--', 'appsetting.json'], { capture: true });
  if (tracked.stdout.trim()) fail('appsetting.json is tracked by Git. Untrack it and rotate the Cloudflare token before continuing.');
  info('Git exclusion verified.');
}

async function cf(path, token) {
  const res = await fetch('https://api.cloudflare.com/client/v4' + path, { headers: { Authorization: `Bearer ${token}` } });
  let body = null;
  try {
    body = await res.json();
  } catch {}
  if (!res.ok || !body?.success) fail(`Cloudflare API ${path.replace(/\/accounts\/[^/]+/, '/accounts/****')} failed (HTTP ${res.status}). Check AccountId and token permissions.`);
  return body.result;
}

async function preflight(settings) {
  const acct = await cf(`/accounts/${settings.accountId}`, settings.apiToken);
  info(`Account verified: ${acct?.name ?? '(name hidden)'} (${mask(settings.accountId)})`);
  const dbs = await cf(`/accounts/${settings.accountId}/d1/database?name=${DB_NAME}`, settings.apiToken);
  return dbs.find((d) => d.name === DB_NAME) ?? null;
}

function bundleIsolation(settings) {
  const out = join(root, '.wrangler', 'dryrun');
  const env = wranglerEnv(settings);
  const r = npmScript(['wrangler', 'bin', 'wrangler.js'], ['deploy', '--dry-run', '--outdir', out], env);
  if (r.status !== 0) fail('wrangler dry-run failed.');
  const files = run(process.execPath, ['-e', `
    const fs=require('fs'),p=require('path');
    const t=[${JSON.stringify(settings.apiToken)}, ${JSON.stringify(settings.accountId)}];
    let bad=0;
    (function w(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const q=p.join(d,f.name);
      if(f.isDirectory())w(q);else{const c=fs.readFileSync(q,'utf8');if(t.some(x=>c.includes(x)))bad++;}}})(${JSON.stringify(out)});
    process.exit(bad?3:0);`], { capture: true });
  if (files.status !== 0) fail('Credential found in dry-run bundle output. Aborting.');
  info('Bundle isolation verified (no credentials in dry-run output).');
}

const wranglerEnv = (s) => ({ CLOUDFLARE_ACCOUNT_ID: s.accountId, CLOUDFLARE_API_TOKEN: s.apiToken });

function localChecks() {
  for (const [name, rel, rest] of [
    ['typecheck', ['typescript', 'bin', 'tsc'], ['--noEmit']],
    ['tests', ['vitest', 'vitest.mjs'], ['run']],
  ]) {
    info(`Running ${name}...`);
    const r = npmScript(rel, rest, {});
    if (r.status !== 0) fail(`${name} failed.`);
  }
}

function currentDbId() {
  const m = /"database_id"\s*:\s*"([^"]*)"/.exec(readFileSync(wranglerConfig, 'utf8'));
  return m?.[1] ?? '';
}

function writeDbId(id) {
  const text = readFileSync(wranglerConfig, 'utf8').replace(/("database_id"\s*:\s*")[^"]*(")/, `$1${id}$2`);
  writeFileSync(wranglerConfig, text);
}

async function main() {
  if (!['check', 'deploy', 'secret'].includes(cmd)) fail('Usage: deploy.mjs <check|secret NAME|deploy> [--authorize] [--create-db] [--dry-run]');
  const settings = loadSettings();
  checkGit();
  const wr = ['wrangler', 'bin', 'wrangler.js'];

  if (cmd === 'secret') {
    const name = args[1];
    if (!['HASH_TOKEN', 'CLEAR_TOKEN', 'TURNSTILE_SECRET'].includes(name)) fail('Secret name must be HASH_TOKEN, CLEAR_TOKEN or TURNSTILE_SECRET.');
    if (!flag('--authorize')) fail('Setting a remote secret requires --authorize.');
    const r = npmScript(wr, ['secret', 'put', name, '--name', WORKER], wranglerEnv(settings));
    process.exit(r.status ?? 1);
  }

  const existing = await preflight(settings);
  info(existing ? `D1 ${DB_NAME} found (${mask(existing.uuid)}).` : `D1 ${DB_NAME} not found.`);
  localChecks();
  if (existing && currentDbId() && currentDbId() !== existing.uuid && currentDbId() !== 'REPLACE_WITH_D1_ID') fail('wrangler.jsonc database_id does not match the account D1. Aborting.');

  const dbId = existing?.uuid;
  if (dbId && currentDbId() !== dbId) {
    if (flag('--authorize')) writeDbId(dbId);
  }
  if (cmd === 'check' || flag('--dry-run')) {
    if (dbId || currentDbId() !== 'REPLACE_WITH_D1_ID') bundleIsolation(settings);
    else info('Skipping dry-run bundle check: D1 ID not set yet.');
    info('Check complete. No remote changes were made.');
    return;
  }

  if (!flag('--authorize')) fail('Remote deploy requires explicit --authorize.');
  const env = wranglerEnv(settings);
  if (!existing) {
    if (!flag('--create-db')) fail(`D1 ${DB_NAME} does not exist. Re-run with --create-db to create it.`);
    const r = npmScript(wr, ['d1', 'create', DB_NAME], env);
    if (r.status !== 0) fail('D1 create failed.');
    const created = (await cf(`/accounts/${settings.accountId}/d1/database?name=${DB_NAME}`, settings.apiToken)).find((d) => d.name === DB_NAME);
    if (!created) fail('Could not read created D1 ID.');
    writeDbId(created.uuid);
  }
  bundleIsolation(settings);
  info('Applying remote migrations...');
  if (npmScript(wr, ['d1', 'migrations', 'apply', DB_NAME, '--remote'], env).status !== 0) fail('Remote migration failed.');
  info('Deploying Worker...');
  const d = spawnSync(process.execPath, [join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js'), 'deploy'], {
    cwd: root, shell: false, encoding: 'utf8', env: { ...process.env, ...env },
  });
  if (d.status !== 0) fail('wrangler deploy failed.');
  const url = /https:\/\/[^\s]+\.workers\.dev/.exec(d.stdout + d.stderr)?.[0];
  if (!url) return info('Deployed. Could not detect URL for smoke test.');
  const smoke = await fetch(url + '/api/Op');
  const text = await smoke.text();
  info(`Smoke GET /api/Op -> HTTP ${smoke.status}: ${text.slice(0, 60)}`);
  if (smoke.status !== 200 || !text.startsWith('HELLO')) fail('Smoke test failed (are HASH_TOKEN / CLEAR_TOKEN set?).');
  info('Deployment OK.');
}

main().catch((e) => fail('Unexpected error: ' + (e?.message ?? 'unknown').replace(/Bearer\s+\S+/g, 'Bearer ********')));
