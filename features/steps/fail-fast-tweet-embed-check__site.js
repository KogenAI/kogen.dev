import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-tweet-embed-check';
const SCRIPT = 'scripts/check-tweets.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function result(command, run) {
  return {
    command,
    status: run.status,
    signal: run.signal,
    error: run.error ? String(run.error) : '',
    output: `${run.stdout || ''}${run.stderr || ''}`,
  };
}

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

function write(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`);
}

Given('fail-fast-tweet-embed-check: a temporary content directory with empty notes and announcements folders', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffte-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
  mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
  this.contentDir = join(dir, 'content');
});

Given('fail-fast-tweet-embed-check: the temporary content file {string} holds:', function (file, text) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  write(join(this.contentDir, file), text);
});

When('fail-fast-tweet-embed-check: I run the tweet check on the temporary content directory', function () {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  const run = spawnSync(process.execPath, [SCRIPT, this.contentDir], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = result(`node ${SCRIPT} ${this.contentDir}`, run);
});

When('fail-fast-tweet-embed-check: I run the tweet check with no arguments', function () {
  const run = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = result(`node ${SCRIPT}`, run);
});

// A copy of the project without dependencies or build output. A stub `astro` that leaves a marker file
// stands in for the real Astro build, so a build that gets that far is observable without running Astro.
Given('fail-fast-tweet-embed-check: a temporary copy of the project whose content file {string} holds:', function (file, text) {
  const root = process.cwd();
  const dir = mkdtempSync(join(tmpdir(), 'ffte-project-'));
  tempDirs.push(dir);
  cpSync(root, dir, {
    recursive: true,
    filter: (path) => !/(^|\/)(node_modules|\.git|dist|\.astro|\.kogen)(\/|$)/.test(path.slice(root.length)),
  });
  const astro = join(dir, 'node_modules', '.bin', 'astro');
  mkdirSync(dirname(astro), { recursive: true });
  writeFileSync(astro, '#!/bin/sh\necho started > astro-build-started\nmkdir -p dist\n');
  chmodSync(astro, 0o755);
  write(join(dir, file), text);
  this.projectDir = dir;
});

When('fail-fast-tweet-embed-check: I run the build script of the temporary project copy', function () {
  assert.ok(this.projectDir, `${P}: a temporary project copy must be created first`);
  const run = spawnSync('npm', ['run', 'build'], { encoding: 'utf8', timeout: 90000, cwd: this.projectDir });
  this.result = result(`npm run build (in ${this.projectDir})`, run);
});

Then('fail-fast-tweet-embed-check: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-tweet-embed-check: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-tweet-embed-check: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  const problems = lines(r.output).filter((line) => line.includes('.mdx'));
  assert.equal(problems.length, count, `${P}: expected ${count} problem line(s) naming an .mdx file from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-tweet-embed-check: the output has a line naming the file {string} and mentioning {string}', function (file, text) {
  const r = need(this);
  const hit = lines(r.output).some((line) => names(line, file) && line.toLowerCase().includes(text.toLowerCase()));
  assert.ok(hit, `${P}: expected one output line of ${r.command} to name ${file} and mention ${JSON.stringify(text)}. Output:\n${r.output}`);
});

Then('fail-fast-tweet-embed-check: the output has no line naming the file {string}', function (file) {
  const r = need(this);
  assert.ok(!lines(r.output).some((line) => names(line, file)), `${P}: expected no output line of ${r.command} to name ${file}. Output:\n${r.output}`);
});

Then('fail-fast-tweet-embed-check: the Astro build did not start and no dist output exists', function () {
  assert.ok(this.projectDir, `${P}: a temporary project copy must be created first`);
  const started = existsSync(join(this.projectDir, 'astro-build-started'));
  const dist = existsSync(join(this.projectDir, 'dist'));
  assert.ok(!started, `${P}: the Astro build started although the tweet check failed. Output:\n${need(this).output}`);
  assert.ok(!dist, `${P}: dist output exists although the tweet check failed. Output:\n${need(this).output}`);
});

Then('fail-fast-tweet-embed-check: the build script runs the tweet check after the image check and before astro build', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json not found`);
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  const index = (pattern) => parts.findIndex((part) => pattern.test(part));
  const images = index(/^node\s+scripts\/check-images\.mjs(\s|$)/);
  const tweets = index(/^node\s+scripts\/check-tweets\.mjs(\s|$)/);
  const astro = index(/^astro\s+build(\s|$)/);
  assert.ok(images >= 0, `${P}: build script has no node scripts/check-images.mjs step: ${build}`);
  assert.ok(tweets >= 0, `${P}: build script has no node scripts/check-tweets.mjs step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.equal(tweets, images + 1, `${P}: check-tweets.mjs must run right after check-images.mjs in the && chain: ${build}`);
  assert.ok(tweets < astro, `${P}: check-tweets.mjs must run before astro build in the && chain: ${build}`);
});
