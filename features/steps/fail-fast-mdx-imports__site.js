import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-mdx-imports';
const SCRIPT = 'scripts/check-mdx-imports.mjs';
const TEST_FILE = 'scripts/check-mdx-imports.test.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function run(args) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  return {
    command: `node ${SCRIPT} ${args.join(' ')}`.trim(),
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    stdout: result.stdout || '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

function lines(output) {
  return output.split('\n').filter((line) => line.trim() !== '');
}

function need(world) {
  assert.ok(world.result, `${P}: the check has not been run`);
  return world.result;
}

Given('fail-fast-mdx-imports: a temporary content directory with empty notes and announcements folders', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffmi-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
  mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
  this.contentDir = join(dir, 'content');
});

Given('fail-fast-mdx-imports: the temporary content file {string} holds:', function (file, text) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  const path = join(this.contentDir, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`);
});

When('fail-fast-mdx-imports: I run the import check on the temporary content directory', function () {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  this.result = run([this.contentDir]);
});

When('fail-fast-mdx-imports: I run the import check on {string}', function (dir) {
  this.result = run([dir]);
});

Then('fail-fast-mdx-imports: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-mdx-imports: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-mdx-imports: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.stdout).length, count, `${P}: expected ${count} problem line(s) on stdout from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-mdx-imports: exactly 1 output line names the article {string} and the missing import {string}', function (file, target) {
  const r = need(this);
  const path = join(this.contentDir, file);
  const hits = lines(r.stdout).filter((line) => line.includes(path) && line.includes(target));
  assert.equal(hits.length, 1, `${P}: expected 1 stdout line from ${r.command} naming ${JSON.stringify(path)} and ${JSON.stringify(target)}, found ${hits.length}. Output:\n${r.output}`);
});

Then('fail-fast-mdx-imports: the script test file passes under node --test', function () {
  const result = spawnSync(process.execPath, ['--test', TEST_FILE], { encoding: 'utf8', timeout: 100000, cwd: process.cwd() });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  assert.equal(result.status, 0, `${P}: node --test ${TEST_FILE} exited ${result.status}. Output:\n${output}`);
  assert.match(output, /pass\s+[1-9]/, `${P}: node --test ${TEST_FILE} reported no passing test. Output:\n${output}`);
});

Then('fail-fast-mdx-imports: the build script runs the import check before astro build', function () {
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  const check = parts.indexOf(`node ${SCRIPT}`);
  const astro = parts.findIndex((part) => /^astro\s+build(\s|$)/.test(part));
  const tweets = parts.indexOf('node scripts/check-tweets.mjs');
  assert.ok(check >= 0, `${P}: build script has no "node ${SCRIPT}" step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.ok(check < astro, `${P}: "node ${SCRIPT}" must run before astro build in the && chain: ${build}`);
  assert.ok(tweets >= 0 && Math.abs(check - tweets) <= 1, `${P}: "node ${SCRIPT}" must sit next to the other check scripts (here node scripts/check-tweets.mjs): ${build}`);
});
