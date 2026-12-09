import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-duplicate-provider-names';
const SCRIPT = 'scripts/check-providers.mjs';
const TEST_FILE = 'scripts/check-providers.test.mjs';
const REAL_DATA = 'src/data/providers.json';
const REAL_NAMES = 'src/data/cli-provider-names.txt';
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
    dataPath: args[0],
    namesPath: args[1],
  };
}

function lines(output) {
  return output.split('\n').filter((line) => line.trim() !== '');
}

function need(world) {
  assert.ok(world.result, `${P}: the check has not been run`);
  return world.result;
}

function listed(text) {
  return text.split('\n').map((line) => line.trim()).filter(Boolean);
}

Given('fail-fast-duplicate-provider-names: a temporary directory for the provider files', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffdpn-'));
  tempDirs.push(dir);
  this.dir = dir;
  this.dataPath = join(dir, 'providers.json');
  this.namesPath = join(dir, 'cli-provider-names.txt');
});

Given('fail-fast-duplicate-provider-names: the providers data file lists these real providers in this order:', function (text) {
  assert.ok(this.dir, `${P}: a temporary directory must be created first`);
  const real = JSON.parse(readFileSync(REAL_DATA, 'utf8')).providers;
  const providers = listed(text).map((name) => {
    const entry = real.find((provider) => provider.name === name);
    assert.ok(entry, `${P}: ${REAL_DATA} has no provider ${name}`);
    return entry;
  });
  writeFileSync(this.dataPath, JSON.stringify({ providers }));
});

Given('fail-fast-duplicate-provider-names: the CLI provider names file lists these names in this order:', function (text) {
  assert.ok(this.dir, `${P}: a temporary directory must be created first`);
  writeFileSync(this.namesPath, `${listed(text).join('\n')}\n`);
});

When('fail-fast-duplicate-provider-names: I run the provider check on the temporary files', function () {
  assert.ok(this.dir, `${P}: a temporary directory must be created first`);
  this.result = run([this.dataPath, this.namesPath]);
});

When('fail-fast-duplicate-provider-names: I run the provider check on the real provider files', function () {
  this.result = run([REAL_DATA, REAL_NAMES]);
});

Then('fail-fast-duplicate-provider-names: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-duplicate-provider-names: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.output).length, count, `${P}: expected ${count} problem line(s) from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-duplicate-provider-names: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-duplicate-provider-names: the output has a line naming {string} and the {string} file', function (name, which) {
  const r = need(this);
  assert.ok(['providers data', 'CLI provider names'].includes(which), `${P}: unknown file ${which}`);
  const [path, other] = which === 'providers data' ? [r.dataPath, r.namesPath] : [r.namesPath, r.dataPath];
  const hits = lines(r.output).filter((line) => line.includes(name) && line.includes(path) && !line.includes(other));
  assert.equal(hits.length, 1, `${P}: expected exactly one line from ${r.command} naming ${JSON.stringify(name)} and ${JSON.stringify(path)} but not ${JSON.stringify(other)}. Output:\n${r.output}`);
});

Then('fail-fast-duplicate-provider-names: the script test file passes under node --test', function () {
  const result = spawnSync(process.execPath, ['--test', TEST_FILE], { encoding: 'utf8', timeout: 100000, cwd: process.cwd() });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  assert.equal(result.status, 0, `${P}: node --test ${TEST_FILE} exited ${result.status}. Output:\n${output}`);
  assert.match(output, /pass\s+[1-9]/, `${P}: node --test ${TEST_FILE} reported no passing test. Output:\n${output}`);
});

Then('fail-fast-duplicate-provider-names: the script test file runs the provider check script', function () {
  const text = readFileSync(TEST_FILE, 'utf8');
  assert.ok(text.includes(SCRIPT), `${P}: ${TEST_FILE} does not run ${SCRIPT}`);
});
