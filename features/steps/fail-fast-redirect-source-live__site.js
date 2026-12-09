import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-redirect-source-live';
const SCRIPT = 'scripts/check-redirects.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function workDir(world) {
  if (!world.workDir) {
    world.workDir = mkdtempSync(join(tmpdir(), 'frsl-'));
    tempDirs.push(world.workDir);
    world.runs = 0;
  }
  return world.workDir;
}

function execute(world, args, label) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  world.result = {
    command: `node ${SCRIPT} ${label}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

Given('fail-fast-redirect-source-live: a temporary content directory with the file {string} whose front matter lines are {string}', function (file, lines) {
  const dir = join(workDir(this), 'content');
  mkdirSync(join(dir, 'notes'), { recursive: true });
  mkdirSync(join(dir, 'announcements'), { recursive: true });
  mkdirSync(dirname(join(dir, file)), { recursive: true });
  const body = lines.split('|').map((line) => line.trim()).filter(Boolean).join('\n');
  writeFileSync(join(dir, file), `---\n${body}\n---\n\nBody text.\n`);
  this.contentDir = dir;
});

When('fail-fast-redirect-source-live: I run the redirect check on the temporary content directory with the redirect {string} to {string}', function (from, to) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  this.runs += 1;
  const redirectsPath = join(workDir(this), `redirects-${this.runs}.json`);
  writeFileSync(redirectsPath, JSON.stringify({ [from]: to }, null, 2));
  execute(this, [redirectsPath, this.contentDir], `${redirectsPath} ${this.contentDir}`);
});

When('fail-fast-redirect-source-live: I run the redirect check in the repository root', function () {
  execute(this, [], '(no arguments)');
});

Then('fail-fast-redirect-source-live: the exit status is {int}', function (expected) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-redirect-source-live: the output is one line mentioning {string} and {string}', function (first, second) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  const lines = r.output.split('\n').filter((line) => line !== '');
  assert.equal(lines.length, 1, `${P}: expected exactly one problem line from ${r.command}. Output:\n${r.output}`);
  for (const text of [first, second]) {
    assert.ok(lines[0].includes(text), `${P}: expected the problem line to mention ${JSON.stringify(text)}. Output:\n${r.output}`);
  }
});

Then('fail-fast-redirect-source-live: the output is empty', function () {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-redirect-source-live: the build script runs the redirect check before astro build', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json not found`);
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  const redirects = parts.findIndex((part) => /^node\s+scripts\/check-redirects\.mjs(\s|$)/.test(part));
  const astro = parts.findIndex((part) => /^astro\s+build(\s|$)/.test(part));
  assert.ok(redirects >= 0, `${P}: build script has no check-redirects.mjs step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.ok(redirects < astro, `${P}: check-redirects.mjs must run before astro build: ${build}`);
});
