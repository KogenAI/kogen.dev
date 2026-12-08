import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-redirect-check';
const SCRIPT = 'scripts/check-redirects.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function run(args) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  return {
    command: `node ${SCRIPT} ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

Given('fail-fast-redirect-check: a temporary content directory containing {string}', function (list) {
  const dir = mkdtempSync(join(tmpdir(), 'frc-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
  mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
  for (const file of list.split(',').map((item) => item.trim()).filter(Boolean)) {
    mkdirSync(dirname(join(dir, 'content', file)), { recursive: true });
    writeFileSync(join(dir, 'content', file), '---\ntitle: x\n---\n');
  }
  this.workDir = dir;
  this.contentDir = join(dir, 'content');
  this.runs = 0;
});

When('fail-fast-redirect-check: I run the redirect check on a temporary redirects file with these entries:', function (table) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  const entries = {};
  for (const [key, value] of table.raw()) entries[key.trim()] = value.trim();
  this.runs += 1;
  const redirectsPath = join(this.workDir, `redirects-${this.runs}.json`);
  writeFileSync(redirectsPath, JSON.stringify(entries, null, 2));
  this.result = run([redirectsPath, this.contentDir]);
});

When('fail-fast-redirect-check: I run the redirect check with no arguments', function () {
  this.result = run([]);
});

Then('fail-fast-redirect-check: the exit status is {int}', function (expected) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-redirect-check: the output mentions {string}', function (text) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.ok(
    r.output.toLowerCase().includes(text.toLowerCase()),
    `${P}: expected the output of ${r.command} to mention ${JSON.stringify(text)}. Output:\n${r.output}`,
  );
});

Then('fail-fast-redirect-check: the output is empty', function () {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-redirect-check: the build script runs the redirect check before astro build', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json not found`);
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  const redirects = parts.findIndex((part) => /^node\s+scripts\/check-redirects\.mjs(\s|$)/.test(part));
  const providers = parts.findIndex((part) => /^node\s+scripts\/check-providers\.mjs(\s|$)/.test(part));
  const astro = parts.findIndex((part) => /^astro\s+build(\s|$)/.test(part));
  assert.ok(redirects >= 0, `${P}: build script has no check-redirects.mjs step: ${build}`);
  assert.ok(providers >= 0, `${P}: build script lost the check-providers.mjs step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.ok(redirects < astro, `${P}: check-redirects.mjs must run before astro build in the && chain: ${build}`);
});
