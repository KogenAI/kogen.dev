import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-content-required-fields';
const SCRIPT = 'scripts/check-content.mjs';
const TEST_FILE = 'scripts/check-content.test.mjs';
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

Given('fail-fast-content-required-fields: a temporary content directory with empty notes and announcements folders', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffcrf-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
  mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
  this.contentDir = join(dir, 'content');
});

// "{spaces}" in the text stands for four space characters, so that blanks survive editors.
Given('fail-fast-content-required-fields: the temporary content file {string} holds:', function (file, text) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  const path = join(this.contentDir, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text.replaceAll('{spaces}', '    ')}\n`);
});

When('fail-fast-content-required-fields: I run the content check on the temporary content directory', function () {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  this.result = run([this.contentDir]);
});

When('fail-fast-content-required-fields: I run the content check with no arguments', function () {
  this.result = run([]);
});

Then('fail-fast-content-required-fields: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-content-required-fields: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-content-required-fields: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.output).length, count, `${P}: expected ${count} problem line(s) from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-content-required-fields: the output has the line for {string} saying {string}', function (file, text) {
  const r = need(this);
  const expected = `${join(this.contentDir, file)}: ${text}`;
  assert.ok(lines(r.output).includes(expected), `${P}: expected ${r.command} to print the line ${JSON.stringify(expected)}. Output:\n${r.output}`);
});

Then('fail-fast-content-required-fields: the output has {int} line(s) ending with {string}', function (count, ending) {
  const r = need(this);
  const hits = lines(r.output).filter((line) => line.endsWith(ending));
  assert.equal(hits.length, count, `${P}: expected ${count} line(s) ending with ${JSON.stringify(ending)} from ${r.command}, found ${hits.length}. Output:\n${r.output}`);
});

Then('fail-fast-content-required-fields: the script test file passes under node --test', function () {
  const result = spawnSync(process.execPath, ['--test', TEST_FILE], { encoding: 'utf8', timeout: 100000, cwd: process.cwd() });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  assert.equal(result.status, 0, `${P}: node --test ${TEST_FILE} exited ${result.status}. Output:\n${output}`);
  assert.match(output, /pass\s+[1-9]/, `${P}: node --test ${TEST_FILE} reported no passing test. Output:\n${output}`);
});

Then('fail-fast-content-required-fields: the script test file has cases for title, summary and author being required', function () {
  const text = readFileSync(TEST_FILE, 'utf8');
  assert.ok(text.includes('is required'), `${P}: ${TEST_FILE} never expects an "is required" line`);
  for (const field of ['title', 'summary', 'author']) {
    assert.ok(text.includes(field), `${P}: ${TEST_FILE} has no case mentioning ${field}`);
  }
});
