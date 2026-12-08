import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-agent-site-check';
const SCRIPT = 'scripts/check-agent-site.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function workspace(world) {
  if (!world.workDir) {
    const dir = mkdtempSync(join(tmpdir(), 'ffas-'));
    tempDirs.push(dir);
    world.workDir = dir;
  }
  return world.workDir;
}

function configPath(world) {
  return join(workspace(world), 'agent-site.json');
}

function realConfig() {
  assert.ok(existsSync('agent-site.json'), `${P}: agent-site.json not found in ${process.cwd()}`);
  return JSON.parse(readFileSync('agent-site.json', 'utf8'));
}

function record(command, result) {
  return {
    command,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

Given('fail-fast-agent-site-check: a copy of agent-site.json with the field {string} removed', function (field) {
  const config = realConfig();
  delete config[field];
  writeFileSync(configPath(this), JSON.stringify(config, null, 2));
});

Given('fail-fast-agent-site-check: a copy of agent-site.json with the field {string} set to {string}', function (field, value) {
  const config = realConfig();
  config[field] = value;
  writeFileSync(configPath(this), JSON.stringify(config, null, 2));
});

Given('fail-fast-agent-site-check: a config file containing:', function (text) {
  writeFileSync(configPath(this), text);
});

Given('fail-fast-agent-site-check: no config file exists at the path', function () {
  rmSync(configPath(this), { force: true });
});

When('fail-fast-agent-site-check: I run the agent site check on that config file', function () {
  const file = configPath(this);
  const result = spawnSync(process.execPath, [SCRIPT, file], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = record(`node ${SCRIPT} ${file}`, result);
});

When('fail-fast-agent-site-check: I run the agent site check with no arguments in the repository root', function () {
  const result = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = record(`node ${SCRIPT}`, result);
});

Then('fail-fast-agent-site-check: the exit status is {int}', function (expected) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-agent-site-check: the output mentions {string}', function (text) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.ok(r.output.includes(text), `${P}: expected the output of ${r.command} to mention ${JSON.stringify(text)}. Output:\n${r.output}`);
});

Then('fail-fast-agent-site-check: the output is empty', function () {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-agent-site-check: the output has {int} non-empty line(s)', function (expected) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  const lines = r.output.split('\n').filter((line) => line.trim() !== '');
  assert.equal(lines.length, expected, `${P}: expected ${r.command} to print ${expected} non-empty line(s), got ${lines.length}. Output:\n${r.output}`);
});

function buildParts() {
  assert.ok(existsSync('package.json'), `${P}: package.json not found`);
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  return { build, parts: build.split('&&').map((part) => part.trim()) };
}

Then('fail-fast-agent-site-check: the build script runs the agent site check right after the provider check and before astro build', function () {
  const { build, parts } = buildParts();
  const providers = parts.findIndex((part) => /^node\s+scripts\/check-providers\.mjs(\s|$)/.test(part));
  const agent = parts.findIndex((part) => /^node\s+scripts\/check-agent-site\.mjs(\s|$)/.test(part));
  const astro = parts.findIndex((part) => /^astro\s+build(\s|$)/.test(part));
  assert.ok(providers >= 0, `${P}: build script has no check-providers.mjs step: ${build}`);
  assert.ok(agent >= 0, `${P}: build script has no check-agent-site.mjs step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.equal(agent, providers + 1, `${P}: check-agent-site.mjs must directly follow check-providers.mjs: ${build}`);
  assert.ok(agent < astro, `${P}: check-agent-site.mjs must run before astro build: ${build}`);
});

Then('fail-fast-agent-site-check: the build script commands before astro build stop with exit 1 naming whenToUse on a config without whenToUse and create no dist directory', function () {
  const root = process.cwd();
  const { build, parts } = buildParts();
  const astro = parts.findIndex((part) => /^astro\s+build(\s|$)/.test(part));
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  const dir = workspace(this);
  const sandbox = join(dir, 'site');
  mkdirSync(sandbox);
  copyFileSync(join(root, 'package.json'), join(sandbox, 'package.json'));
  for (const entry of readdirSync(root)) {
    if (['package.json', 'agent-site.json', 'node_modules', 'dist', '.astro', '.git', '.kogen', 'features'].includes(entry)) continue;
    symlinkSync(resolve(root, entry), join(sandbox, entry));
  }
  const config = realConfig();
  delete config.whenToUse;
  writeFileSync(join(sandbox, 'agent-site.json'), JSON.stringify(config, null, 2));
  // Run the commands in front of astro build in order, as the && chain of the build script does, each node program directly.
  let failed = null;
  for (const part of parts.slice(0, astro)) {
    const tokens = part.split(/\s+/);
    assert.equal(tokens[0], 'node', `${P}: expected only node commands before astro build, found: ${part}`);
    const result = spawnSync(process.execPath, tokens.slice(1), { encoding: 'utf8', timeout: 60000, cwd: sandbox });
    const r = record(part, result);
    if (r.status !== 0) {
      failed = r;
      break;
    }
  }
  assert.ok(failed, `${P}: every command before astro build passed on a config without whenToUse, so the broken config would only fail after the Astro build. Build script: ${build}`);
  assert.equal(failed.status, 1, `${P}: ${failed.command} exited ${failed.status} (signal ${failed.signal}${failed.error ? `, ${failed.error}` : ''}), expected 1. Output:\n${failed.output}`);
  assert.ok(failed.output.includes('whenToUse'), `${P}: expected the output of ${failed.command} to name whenToUse. Output:\n${failed.output}`);
  assert.ok(!existsSync(join(sandbox, 'dist')), `${P}: a dist directory exists after ${failed.command} failed`);
});
