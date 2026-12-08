import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-redirect-target-date';
const SCRIPT = 'scripts/check-redirects.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function workDir(world) {
  if (!world.workDir) {
    world.workDir = mkdtempSync(join(tmpdir(), 'frtd-'));
    tempDirs.push(world.workDir);
    world.runs = 0;
  }
  return world.workDir;
}

function run(world, contentDir, from, to) {
  world.runs += 1;
  const redirectsPath = join(workDir(world), `redirects-${world.runs}.json`);
  writeFileSync(redirectsPath, JSON.stringify({ [from]: to }, null, 2));
  const env = { ...process.env };
  if (world.timeZone) env.TZ = world.timeZone;
  const args = [SCRIPT, redirectsPath, contentDir];
  const result = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 60000, cwd: process.cwd(), env });
  world.result = {
    command: `${world.timeZone ? `TZ=${world.timeZone} ` : ''}node ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
}

Given('fail-fast-redirect-target-date: a temporary content directory with the file {string} whose front matter lines are {string}', function (file, lines) {
  const dir = join(workDir(this), 'content');
  mkdirSync(join(dir, 'notes'), { recursive: true });
  mkdirSync(join(dir, 'announcements'), { recursive: true });
  mkdirSync(dirname(join(dir, file)), { recursive: true });
  const body = lines.split('|').map((line) => line.trim()).filter(Boolean).join('\n');
  writeFileSync(join(dir, file), `---\n${body}\n---\n\nBody text.\n`);
  this.contentDir = dir;
});

Given('fail-fast-redirect-target-date: the check runs in the time zone {string}', function (zone) {
  this.timeZone = zone;
});

When('fail-fast-redirect-target-date: I run the redirect check on the repository content with the redirect {string} to {string}', function (from, to) {
  run(this, 'src/content', from, to);
});

When('fail-fast-redirect-target-date: I run the redirect check on the temporary content directory with the redirect {string} to {string}', function (from, to) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  run(this, this.contentDir, from, to);
});

Then('fail-fast-redirect-target-date: the exit status is {int}', function (expected) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-redirect-target-date: the output is empty', function () {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-redirect-target-date: the output is one line mentioning {string}', function (parts) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  const lines = r.output.split('\n').filter((line) => line.trim() !== '');
  assert.equal(lines.length, 1, `${P}: expected ${r.command} to print exactly one problem line. Output:\n${r.output}`);
  for (const part of parts.split('|').map((item) => item.trim())) {
    assert.ok(
      lines[0].toLowerCase().includes(part.toLowerCase()),
      `${P}: expected the problem line of ${r.command} to mention ${JSON.stringify(part)}. Output:\n${r.output}`,
    );
  }
});
