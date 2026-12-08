import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-site-brand-assets-check';
const SCRIPT = 'scripts/check-images.mjs';
const FIXED_FILES = ['brand/kogen-kit-black.svg', 'brand/kogen-wordmark-black.svg', 'favicon.svg', 'og.png'];
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function workspace(world) {
  if (!world.workDir) {
    const dir = mkdtempSync(join(tmpdir(), 'ffsbac-'));
    tempDirs.push(dir);
    mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
    mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
    mkdirSync(join(dir, 'public'), { recursive: true });
    world.workDir = dir;
  }
  return world.workDir;
}

function writePublic(world, file) {
  const target = join(workspace(world), 'public', file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, 'asset bytes');
}

function run(world) {
  const dir = workspace(world);
  const args = [join(dir, 'content'), join(dir, 'public')];
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  world.result = {
    command: `node ${SCRIPT} ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
    publicDir: args[1],
  };
}

function lines(result) {
  return result.output.split('\n').filter((line) => line.trim() !== '');
}

function current(world) {
  assert.ok(world.result, `${P}: the check has not been run`);
  return world.result;
}

Given('fail-fast-site-brand-assets-check: a public directory containing the four fixed files', function () {
  for (const file of FIXED_FILES) writePublic(this, file);
});

Given('fail-fast-site-brand-assets-check: a public file {string}', function (file) {
  writePublic(this, file);
});

Given('fail-fast-site-brand-assets-check: the public file {string} is removed', function (file) {
  rmSync(join(workspace(this), 'public', file), { force: true });
});

Given('fail-fast-site-brand-assets-check: a content file {string} containing:', function (file, text) {
  const target = join(workspace(this), 'content', file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
});

When('fail-fast-site-brand-assets-check: I run the image check on the temporary content and public directories', function () {
  run(this);
});

When('fail-fast-site-brand-assets-check: I remove the public file {string} and run the image check again', function (file) {
  rmSync(join(workspace(this), 'public', file), { force: true });
  run(this);
});

Then('fail-fast-site-brand-assets-check: the exit status is {int}', function (expected) {
  const r = current(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-site-brand-assets-check: the output is empty', function () {
  const r = current(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-site-brand-assets-check: the output has exactly {int} problem lines', function (expected) {
  const r = current(this);
  assert.equal(lines(r).length, expected, `${P}: expected ${r.command} to print exactly ${expected} problem lines. Output:\n${r.output}`);
});

Then('fail-fast-site-brand-assets-check: the output mentions {string}', function (text) {
  const r = current(this);
  assert.ok(r.output.includes(text), `${P}: expected the output of ${r.command} to mention ${JSON.stringify(text)}. Output:\n${r.output}`);
});

Then('fail-fast-site-brand-assets-check: a line of the output mentions {string} and the temporary public directory', function (text) {
  const r = current(this);
  assert.ok(
    lines(r).some((line) => line.includes(text) && line.includes(r.publicDir)),
    `${P}: expected one line of the output of ${r.command} to mention ${JSON.stringify(text)} and ${r.publicDir}. Output:\n${r.output}`,
  );
});

Then('fail-fast-site-brand-assets-check: a line of the output mentions {string} and {string}', function (first, second) {
  const r = current(this);
  assert.ok(
    lines(r).some((line) => line.includes(first) && line.includes(second)),
    `${P}: expected one line of the output of ${r.command} to mention ${JSON.stringify(first)} and ${JSON.stringify(second)}. Output:\n${r.output}`,
  );
});
