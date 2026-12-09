import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-frontmatter-non-string-values';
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

function writeContent(world, file, text) {
  assert.ok(world.contentDir, `${P}: a temporary content directory must be created first`);
  const path = join(world.contentDir, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`);
}

Given('fail-fast-frontmatter-non-string-values: a temporary content directory with empty notes and announcements folders', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffnsv-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
  mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
  this.contentDir = join(dir, 'content');
});

Given('fail-fast-frontmatter-non-string-values: the temporary content file {string} holds:', function (file, text) {
  writeContent(this, file, text);
});

When('fail-fast-frontmatter-non-string-values: I replace the temporary content file {string} with:', function (file, text) {
  writeContent(this, file, text);
});

When('fail-fast-frontmatter-non-string-values: I run the content check on the temporary content directory', function () {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  this.result = run([this.contentDir]);
});

Then('fail-fast-frontmatter-non-string-values: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-frontmatter-non-string-values: the output has a line for {string} naming the field {string} and saying it needs quotes', function (file, field) {
  const r = need(this);
  const path = join(this.contentDir, file);
  const hit = lines(r.output).some((line) => {
    if (!line.includes(path)) return false;
    const rest = line.split(path).join('');
    return rest.includes(field) && rest.includes('needs quotes');
  });
  assert.ok(hit, `${P}: expected ${r.command} to print one line containing ${JSON.stringify(path)}, the field ${JSON.stringify(field)} and "needs quotes". Output:\n${r.output}`);
});

Then('fail-fast-frontmatter-non-string-values: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.output).length, count, `${P}: expected ${count} problem line(s) from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-frontmatter-non-string-values: the script test file passes under node --test', function () {
  const result = spawnSync(process.execPath, ['--test', TEST_FILE], { encoding: 'utf8', timeout: 100000, cwd: process.cwd() });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  assert.equal(result.status, 0, `${P}: node --test ${TEST_FILE} exited ${result.status}. Output:\n${output}`);
  assert.match(output, /pass\s+[1-9]/, `${P}: node --test ${TEST_FILE} reported no passing test. Output:\n${output}`);
});

Then('fail-fast-frontmatter-non-string-values: the script test file has cases for the values {string}', function (list) {
  const text = readFileSync(TEST_FILE, 'utf8');
  for (const value of list.split(' ')) {
    assert.ok(text.includes(value), `${P}: ${TEST_FILE} has no case mentioning ${JSON.stringify(value)}`);
  }
});
