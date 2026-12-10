import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'compare-canonical-working-directories-in-runner';
const TEST_FILE = 'scripts/run-checks.test.mjs';
const RUNNER = 'scripts/run-checks.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function scratch() {
  const dir = mkdtempSync(join(tmpdir(), 'ccwdr-'));
  tempDirs.push(dir);
  return dir;
}

function runTest(file, cwd, env) {
  const result = spawnSync(process.execPath, ['--test', file], {
    cwd, env: { ...process.env, ...env }, encoding: 'utf8', timeout: 90000,
  });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  return {
    status: result.status,
    output,
    describe: `node --test ${file} exited ${result.status} (signal ${result.signal}${result.error ? `, ${result.error}` : ''}). Output:\n${output.slice(-4000)}`,
  };
}

Given('compare-canonical-working-directories-in-runner: a temporary root that is reached through a symlink', function () {
  const base = scratch();
  const real = join(base, 'real-root');
  const link = join(base, 'link-root');
  mkdirSync(real);
  symlinkSync(real, link);
  assert.notEqual(realpathSync(link), link, `${P}: ${link} must be a symlink to another spelling of ${real}`);
  this.link = link;
});

Given('compare-canonical-working-directories-in-runner: a copy of the runner test next to a runner whose checks start in a different directory', function () {
  const dir = scratch();
  const scripts = join(dir, 'scripts');
  mkdirSync(scripts);
  const wrong = mkdtempSync(join(dir, 'other-'));
  copyFileSync(TEST_FILE, join(scripts, 'run-checks.test.mjs'));
  const source = readFileSync(RUNNER, 'utf8');
  const marker = "stdio: ['ignore', 'pipe', 'pipe']";
  assert.ok(source.includes(marker), `${P}: ${RUNNER} no longer spawns its checks with ${marker}`);
  writeFileSync(join(scripts, 'run-checks.mjs'), source.replace(marker, `cwd: ${JSON.stringify(realpathSync(wrong))}, ${marker}`));
  this.copyDir = dir;
  this.wrongName = basename(wrong);
});

When('compare-canonical-working-directories-in-runner: I run the runner test with the temporary directory set to that symlink', function () {
  assert.ok(this.link, `${P}: the symlinked temporary root must be created first`);
  this.run = runTest(TEST_FILE, process.cwd(), { TMPDIR: this.link });
});

When('compare-canonical-working-directories-in-runner: I run the copy of the runner test', function () {
  assert.ok(this.copyDir, `${P}: the copy of the runner test must be created first`);
  this.run = runTest(join('scripts', 'run-checks.test.mjs'), this.copyDir, {});
});

When('compare-canonical-working-directories-in-runner: I run the pre-build checks', function () {
  const result = spawnSync(process.execPath, [RUNNER], { cwd: process.cwd(), encoding: 'utf8', timeout: 100000 });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  this.run = { status: result.status, output, describe: `node ${RUNNER} exited ${result.status}. Output:\n${output.slice(-4000)}` };
});

function observed(world) {
  assert.ok(world.run, `${P}: nothing has been run yet`);
  return world.run;
}

Then('compare-canonical-working-directories-in-runner: the runner test passes', function () {
  const run = observed(this);
  assert.equal(run.status, 0, run.describe);
  const pass = /ℹ pass (\d+)/.exec(run.output);
  assert.ok(pass && Number(pass[1]) >= 1, `${P}: the runner test reported no passing test. ${run.describe}`);
  assert.match(run.output, /ℹ fail 0\b/, run.describe);
});

Then('compare-canonical-working-directories-in-runner: the runner test fails because a check ran in a different directory', function () {
  const run = observed(this);
  assert.ok(this.wrongName, `${P}: the different directory must be created first`);
  assert.notEqual(run.status, 0, `${P}: the runner test passed although the checks ran in a different directory. ${run.describe}`);
  assert.ok(run.output.includes(this.wrongName), `${P}: the failure does not name the different working directory ${this.wrongName}. ${run.describe}`);
});

Then('compare-canonical-working-directories-in-runner: the pre-build checks pass', function () {
  const run = observed(this);
  assert.equal(run.status, 0, run.describe);
  assert.equal(run.output, '', run.describe);
});

Then('compare-canonical-working-directories-in-runner: the build script and the project check still run the pre-build checks', function () {
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts.build;
  assert.ok(build.startsWith('node scripts/run-checks.mjs && '), `${P}: the build script is ${build}`);
  const project = readFileSync('.kogen/project.yaml', 'utf8');
  assert.match(project, /name: build\s+run: npm run build/, `${P}: .kogen/project.yaml no longer lists the build check`);
});
