import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-provider-test-date';
const SCRIPT = 'scripts/check-providers.mjs';
const TEST_FILE = 'scripts/check-providers.test.mjs';
const REAL_DATA = 'src/data/providers.json';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function lines(output) {
  return output.split('\n').filter((line) => line.trim() !== '');
}

function need(world) {
  assert.ok(world.result, `${P}: the check has not been run`);
  return world.result;
}

Given('fail-fast-provider-test-date: a temporary directory for the provider files', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffptd-'));
  tempDirs.push(dir);
  this.dir = dir;
  this.dataPath = join(dir, 'providers.json');
  this.namesPath = join(dir, 'cli-provider-names.txt');
  this.providers = [];
});

Given('fail-fast-provider-test-date: the providers data file lists the real provider {string} with its {string} role connection tested on {string}', function (name, role, date) {
  assert.ok(this.dir, `${P}: a temporary directory must be created first`);
  const real = JSON.parse(readFileSync(REAL_DATA, 'utf8')).providers;
  const source = real.find((provider) => provider.name === name);
  assert.ok(source, `${P}: ${REAL_DATA} has no provider ${name}`);
  const provider = structuredClone(source);
  assert.ok(provider.roles?.[role], `${P}: provider ${name} has no role ${role} in ${REAL_DATA}`);
  provider.roles[role] = { ...provider.roles[role], state: 'connection tested', model: 'qwen4-max', effort: 'medium', date };
  this.providers.push(provider);
  writeFileSync(this.dataPath, JSON.stringify({ providers: this.providers }));
});

Given('fail-fast-provider-test-date: the CLI provider names file lists the providers of the data file', function () {
  assert.ok(this.dir && this.providers.length > 0, `${P}: the providers data file must list a provider first`);
  writeFileSync(this.namesPath, `${this.providers.map((provider) => provider.name).join('\n')}\n`);
});

When('fail-fast-provider-test-date: I run the provider check on the temporary files', function () {
  assert.ok(this.dir, `${P}: a temporary directory must be created first`);
  const args = [this.dataPath, this.namesPath];
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = {
    command: `node ${SCRIPT} ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
});

Then('fail-fast-provider-test-date: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-provider-test-date: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.output).length, count, `${P}: expected ${count} problem line(s) from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-provider-test-date: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-provider-test-date: one output line names the provider {string} and the role {string}', function (name, role) {
  const r = need(this);
  const hits = lines(r.output).filter((line) => line.includes(name) && line.split(/[^a-z-]+/i).includes(role));
  assert.equal(hits.length, 1, `${P}: expected exactly one line from ${r.command} naming provider ${JSON.stringify(name)} and role ${JSON.stringify(role)}. Output:\n${r.output}`);
});

Then('fail-fast-provider-test-date: every output line says the date is not YYYY-MM-DD', function () {
  const r = need(this);
  const all = lines(r.output);
  assert.ok(all.length > 0, `${P}: ${r.command} printed no line. Output:\n${r.output}`);
  for (const line of all) {
    assert.ok(line.includes('YYYY-MM-DD'), `${P}: output line does not mention YYYY-MM-DD: ${line}`);
  }
});

Then('fail-fast-provider-test-date: the script test file passes under node --test', function () {
  const result = spawnSync(process.execPath, ['--test', TEST_FILE], { encoding: 'utf8', timeout: 100000, cwd: process.cwd() });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  assert.equal(result.status, 0, `${P}: node --test ${TEST_FILE} exited ${result.status}. Output:\n${output}`);
  assert.match(output, /pass\s+[1-9]/, `${P}: node --test ${TEST_FILE} reported no passing test. Output:\n${output}`);
});

Then('fail-fast-provider-test-date: the script test file runs the provider check script with the dates {string}, {string} and {string}', function (a, b, c) {
  const text = readFileSync(TEST_FILE, 'utf8');
  assert.ok(text.includes(SCRIPT), `${P}: ${TEST_FILE} does not run ${SCRIPT}`);
  for (const date of [a, b, c]) {
    assert.ok(text.includes(date), `${P}: ${TEST_FILE} does not use the date ${date}`);
  }
});
