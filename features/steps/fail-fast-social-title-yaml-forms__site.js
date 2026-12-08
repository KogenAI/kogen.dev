import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-social-title-yaml-forms';
const SCRIPT = 'scripts/check-social-titles.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function workspace(world) {
  if (!world.workDir) {
    const dir = mkdtempSync(join(tmpdir(), 'ffsty-'));
    tempDirs.push(dir);
    mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
    mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
    world.workDir = dir;
  }
  return world.workDir;
}

Given('fail-fast-social-title-yaml-forms: a content file {string} containing:', function (file, text) {
  const target = join(workspace(this), 'content', file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
});

When('fail-fast-social-title-yaml-forms: I run the title check on the temporary content directory', function () {
  const args = [join(workspace(this), 'content')];
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout: 60000, cwd: process.cwd() });
  this.result = {
    command: `node ${SCRIPT} ${args.join(' ')}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
});

Then('fail-fast-social-title-yaml-forms: the exit status is {int}', function (expected) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-social-title-yaml-forms: the output is empty', function () {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-social-title-yaml-forms: the output is a single line naming {string}', function (text) {
  const r = this.result;
  assert.ok(r, `${P}: the check has not been run`);
  const lines = r.output.split(/\r?\n/).filter((line) => line.trim() !== '');
  assert.equal(lines.length, 1, `${P}: expected ${r.command} to print exactly one line, got ${lines.length}. Output:\n${r.output}`);
  assert.ok(lines[0].includes(text), `${P}: expected the printed line to name ${JSON.stringify(text)}. Output:\n${r.output}`);
});
