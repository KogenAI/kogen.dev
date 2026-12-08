import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'fail-fast-content-frontmatter-check';
const SCRIPT = 'scripts/check-content.mjs';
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

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A file name counts as named only when it is not a prefix or suffix of a longer name
// (example.md must not be satisfied by example.mdx).
function names(line, file) {
  return new RegExp(`(^|[^A-Za-z0-9._-])${escapeRegExp(file)}(?![A-Za-z0-9_-])(?!\\.[A-Za-z0-9])`).test(line);
}

function need(world) {
  assert.ok(world.result, `${P}: the check has not been run`);
  return world.result;
}

Given('fail-fast-content-frontmatter-check: a temporary content directory with empty notes and announcements folders', function () {
  const dir = mkdtempSync(join(tmpdir(), 'ffcfc-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'content', 'notes'), { recursive: true });
  mkdirSync(join(dir, 'content', 'announcements'), { recursive: true });
  this.contentDir = join(dir, 'content');
});

Given('fail-fast-content-frontmatter-check: the temporary content file {string} holds:', function (file, text) {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  const path = join(this.contentDir, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${text}\n`);
});

When('fail-fast-content-frontmatter-check: I run the content check on the temporary content directory', function () {
  assert.ok(this.contentDir, `${P}: a temporary content directory must be created first`);
  this.result = run([this.contentDir]);
});

When('fail-fast-content-frontmatter-check: I run the content check with no arguments', function () {
  this.result = run([]);
});

Then('fail-fast-content-frontmatter-check: the exit status is {int}', function (expected) {
  const r = need(this);
  assert.equal(r.status, expected, `${P}: ${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Output:\n${r.output}`);
});

Then('fail-fast-content-frontmatter-check: the output is empty', function () {
  const r = need(this);
  assert.equal(r.output, '', `${P}: expected ${r.command} to print nothing. Output:\n${r.output}`);
});

Then('fail-fast-content-frontmatter-check: the output has {int} problem line(s)', function (count) {
  const r = need(this);
  assert.equal(lines(r.output).length, count, `${P}: expected ${count} problem line(s) from ${r.command}. Output:\n${r.output}`);
});

Then('fail-fast-content-frontmatter-check: the output has a line naming the file {string} and mentioning {string}', function (file, text) {
  const r = need(this);
  const hit = lines(r.output).some((line) => names(line, file) && line.toLowerCase().includes(text.toLowerCase()));
  assert.ok(hit, `${P}: expected one output line of ${r.command} to name ${file} and mention ${JSON.stringify(text)}. Output:\n${r.output}`);
});

Then('fail-fast-content-frontmatter-check: the output has a line naming the files {string} and {string}', function (first, second) {
  const r = need(this);
  const hit = lines(r.output).some((line) => names(line, first) && names(line, second));
  assert.ok(hit, `${P}: expected one output line of ${r.command} to name both ${first} and ${second}. Output:\n${r.output}`);
});

Then('fail-fast-content-frontmatter-check: the build script runs the content check after the social titles check and before astro build', function () {
  assert.ok(existsSync('package.json'), `${P}: package.json not found`);
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  const index = (pattern) => parts.findIndex((part) => pattern.test(part));
  const earlier = ['redirects', 'providers', 'agent-site', 'images', 'social-titles'].map((name) => index(new RegExp(`^node\\s+scripts/check-${name}\\.mjs(\\s|$)`)));
  const content = index(/^node\s+scripts\/check-content\.mjs(\s|$)/);
  const astro = index(/^astro\s+build(\s|$)/);
  assert.ok(earlier.every((i) => i >= 0), `${P}: build script lost one of the existing check scripts: ${build}`);
  assert.ok(content >= 0, `${P}: build script has no node scripts/check-content.mjs step: ${build}`);
  assert.ok(astro >= 0, `${P}: build script has no astro build step: ${build}`);
  assert.ok(content > earlier[4], `${P}: check-content.mjs must come after check-social-titles.mjs in the && chain: ${build}`);
  assert.ok(content < astro, `${P}: check-content.mjs must come before astro build in the && chain: ${build}`);
});
