import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-internal-article-links';
const SCRIPT = 'scripts/check-internal-links.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function lines(output) {
  return output.split('\n').filter((line) => line.trim() !== '');
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A file name counts as named only when it is not part of a longer name.
function names(line, file) {
  return new RegExp(`(^|[^A-Za-z0-9._-])${escapeRegExp(file)}(?![A-Za-z0-9_-])(?!\\.[A-Za-z0-9])`).test(line);
}

function need(world) {
  assert.ok(world.result, `${P}: nothing has been run yet`);
  return world.result;
}

Given('fail-fast-internal-article-links: a temporary content directory with empty notes and announcements folders', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffial-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
  mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
  this.contentDir = join(dir, 'content');
});

Given('fail-fast-internal-article-links: the temporary content file {string} holds:', function (file, text) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  const path = join(this.contentDir, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`);
});

When('fail-fast-internal-article-links: I run the internal link check on the temporary content directory', function () {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  const run = spawnSync(process.execPath, [SCRIPT, this.contentDir], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = {
    command: `node ${SCRIPT} ${this.contentDir}`,
    status: run.status,
    signal: run.signal,
    error: run.error ? String(run.error) : '',
    output: `${run.stdout || ''}${run.stderr || ''}`,
  };
});

When('fail-fast-internal-article-links: I read the build script of package.json', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json not found`);
  this.build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
});

Then('fail-fast-internal-article-links: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-internal-article-links: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-internal-article-links: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.output).length, count, `${P}: expected ${count} output line(s) from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-internal-article-links: the output has a line naming the file {string} and mentioning {string}', function (file, text) {
  const r = need(this);
  const hit = lines(r.output).some((line) => names(line, file) && line.includes(text));
  assert.ok(hit, `${P}: expected one output line of ${r.command} to name ${file} and mention ${text}. Output:\n${r.output}`);
});

Then('fail-fast-internal-article-links: the build script runs the internal link check after the image check and before astro build', function () {
  const build = this.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  const index = (pattern) => parts.findIndex((part) => pattern.test(part));
  const images = index(/^node\s+scripts\/check-images\.mjs(\s|$)/);
  const links = index(/^node\s+scripts\/check-internal-links\.mjs(\s|$)/);
  const astro = index(/^astro\s+build(\s|$)/);
  assert.ok(images >= 0, `${P}: build script has no node scripts/check-images.mjs step: ${build}`);
  assert.ok(links >= 0, `${P}: build script has no node scripts/check-internal-links.mjs step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.ok(links > images, `${P}: check-internal-links.mjs must run after check-images.mjs in the && chain: ${build}`);
  assert.ok(links < astro, `${P}: check-internal-links.mjs must run before astro build in the && chain: ${build}`);
});
