import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-provider-display-fields';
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

function realProvider(name) {
  const source = JSON.parse(readFileSync(REAL_DATA, 'utf8')).providers.find((provider) => provider.name === name);
  assert.ok(source, `${P}: ${REAL_DATA} has no provider ${name}`);
  return structuredClone(source);
}

function addProvider(world, provider) {
  assert.ok(world.dir, `${P}: a temporary directory must be created first`);
  world.providers.push(provider);
  writeFileSync(world.dataPath, JSON.stringify({ providers: world.providers }));
}

function parentOf(provider, path) {
  const keys = path.split('.');
  const last = keys.pop();
  let target = provider;
  for (const key of keys) target = target[key];
  assert.ok(target && typeof target === 'object', `${P}: provider ${provider.name} has no ${path}`);
  return [target, last];
}

function run(world, args) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  world.result = {
    command: `node ${[SCRIPT, ...args].join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

Given('fail-fast-provider-display-fields: a temporary directory for the provider files', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffpdf-'));
  tempDirs.push(dir);
  this.dir = dir;
  this.dataPath = join(dir, 'providers.json');
  this.namesPath = join(dir, 'cli-provider-names.txt');
  this.providers = [];
});

Given('fail-fast-provider-display-fields: the providers data file lists the real provider {string}', function (name) {
  addProvider(this, realProvider(name));
});

Given('fail-fast-provider-display-fields: the providers data file lists the real provider {string} without its {string}', function (name, path) {
  const provider = realProvider(name);
  const [target, key] = parentOf(provider, path);
  assert.ok(key in target, `${P}: provider ${name} has no ${path} to remove`);
  delete target[key];
  addProvider(this, provider);
});

Given('fail-fast-provider-display-fields: the providers data file lists the real provider {string} with its {string} set to {string}', function (name, path, value) {
  const provider = realProvider(name);
  const [target, key] = parentOf(provider, path);
  target[key] = value;
  addProvider(this, provider);
});

Given('fail-fast-provider-display-fields: the CLI provider names file lists the providers of the data file', function () {
  assert.ok(this.dir && this.providers.length > 0, `${P}: the providers data file must list a provider first`);
  writeFileSync(this.namesPath, `${this.providers.map((provider) => provider.name).join('\n')}\n`);
});

When('fail-fast-provider-display-fields: I run the provider check on the temporary files', function () {
  assert.ok(this.dir, `${P}: a temporary directory must be created first`);
  run(this, [this.dataPath, this.namesPath]);
});

When('fail-fast-provider-display-fields: I run the provider check on the committed provider files', function () {
  run(this, ['src/data/providers.json', 'src/data/cli-provider-names.txt']);
});

Then('fail-fast-provider-display-fields: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-provider-display-fields: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.output).length, count, `${P}: expected ${count} problem line(s) from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-provider-display-fields: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-provider-display-fields: one output line names the provider {string} and the field {string}', function (name, field) {
  const r = need(this);
  const hits = lines(r.output).filter((line) => line.includes(name) && line.split(/[^a-z]+/i).includes(field));
  assert.equal(hits.length, 1, `${P}: expected exactly one line from ${r.command} naming provider ${JSON.stringify(name)} and field ${JSON.stringify(field)}. Output:\n${r.output}`);
});

Then('fail-fast-provider-display-fields: the script test file passes under node --test', function () {
  const result = spawnSync(process.execPath, ['--test', TEST_FILE], { encoding: 'utf8', timeout: 100000, cwd: process.cwd() });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  assert.equal(result.status, 0, `${P}: node --test ${TEST_FILE} exited ${result.status}. Output:\n${output}`);
  assert.match(output, /pass\s+[1-9]/, `${P}: node --test ${TEST_FILE} reported no passing test. Output:\n${output}`);
});

Then('fail-fast-provider-display-fields: the script test file runs the provider check script on a provider without instructions and on the hrefs {string} and {string}', function (a, b) {
  const text = readFileSync(TEST_FILE, 'utf8');
  assert.ok(text.includes(SCRIPT), `${P}: ${TEST_FILE} does not run ${SCRIPT}`);
  assert.ok(text.includes('instructions'), `${P}: ${TEST_FILE} does not cover a provider without instructions`);
  for (const href of [a, b]) {
    assert.ok(text.includes(href), `${P}: ${TEST_FILE} does not use the href ${href}`);
  }
});
