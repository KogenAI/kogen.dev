import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-social-title-check';
const SCRIPT = 'scripts/check-social-titles.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function workspace(world) {
  if (!world.workDir) {
    const dir = mkdtempSync(join(tmpdir(), 'ffst-'));
    tempDirs.push(dir);
    mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
    mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
    world.workDir = dir;
  }
  return world.workDir;
}

Given('fail-fast-social-title-check: a content file {string} containing:', function (file, text) {
  const target = join(workspace(this), 'content', file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
});

When('fail-fast-social-title-check: I run the title check on the temporary content directory', function () {
  const args = [join(workspace(this), 'content')];
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = {
    command: `node ${SCRIPT} ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
});

Then('fail-fast-social-title-check: the exit status is {int}', function (expected) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-social-title-check: the output mentions {string}', function (text) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.ok(r.output.includes(text), `${P}: expected the output of ${r.command} to mention ${JSON.stringify(text)}. Output:\n${r.output}`);
});

Then('fail-fast-social-title-check: the output is empty', function () {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-social-title-check: the build script runs the title check after the image check and before astro build', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json not found`);
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  const images = parts.findIndex((part) => /^node\s+scripts\/check-images\.mjs(\s|$)/.test(part));
  const titles = parts.findIndex((part) => /^node\s+scripts\/check-social-titles\.mjs(\s|$)/.test(part));
  const astro = parts.findIndex((part) => /^astro\s+build(\s|$)/.test(part));
  assert.ok(images >= 0, `${P}: build script has no check-images.mjs step: ${build}`);
  assert.ok(titles >= 0, `${P}: build script has no check-social-titles.mjs step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.ok(images < titles, `${P}: check-social-titles.mjs must run after check-images.mjs: ${build}`);
  assert.ok(titles < astro, `${P}: check-social-titles.mjs must run before astro build: ${build}`);
});
