import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'report-all-build-check-failures';
const NAMES = [
  'check-redirects',
  'check-providers',
  'check-agent-site',
  'check-images',
  'check-tweets',
  'check-mdx-imports',
  'check-internal-links',
  'check-social-titles',
  'check-content',
];
const RUNNER = 'scripts/run-checks.mjs';
const TEST_FILE = 'scripts/run-checks.test.mjs';
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function need(world) {
  assert.ok(world.dir, `${P}: a temporary copy of the site must be created first`);
  return world.dir;
}

function show(r) {
  return `${r.command} exited ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}). Output:\n${r.output}`;
}

function observed(world) {
  assert.ok(world.result, `${P}: the runner has not been run`);
  return world.result;
}

Given('report-all-build-check-failures: a temporary copy of the site with the check scripts and their input files', function () {
  const dir = mkdtempSync(join(tmpdir(), 'rabcf-'));
  tempDirs.push(dir);
  mkdirSync(join(dir, 'scripts'));
  for (const name of readdirSync('scripts')) {
    if (name.endsWith('.mjs') && !name.endsWith('.test.mjs')) cpSync(join('scripts', name), join(dir, 'scripts', name));
  }
  for (const path of ['package.json', 'agent-site.json', 'lib/article-redirects.json', 'src/data', 'src/content']) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    cpSync(path, join(dir, path), { recursive: true });
  }
  symlinkSync(join(process.cwd(), 'public'), join(dir, 'public'));
  this.dir = dir;
});

Given('report-all-build-check-failures: the redirect table of the copy points at a note that does not exist', function () {
  const dir = need(this);
  writeFileSync(join(dir, 'lib', 'article-redirects.json'), JSON.stringify({ '/notes/2026-01-01/old-note/': '/notes/2026-01-02/no-such-note/' }));
});

Given('report-all-build-check-failures: the copy holds a note whose updatedAt is not a date', function () {
  const dir = need(this);
  writeFileSync(
    join(dir, 'src', 'content', 'notes', 'broken-date.md'),
    '---\ntitle: Broken date\nsummary: A note with an invalid update date.\nauthor: Test Author\nstatus: published\npublishedAt: 2026-01-02\nupdatedAt: not-a-date\n---\n\nBody.\n',
  );
});

Given('report-all-build-check-failures: every check script of the copy is replaced by a stand-in that waits until all nine have started', function () {
  const dir = need(this);
  const marks = mkdtempSync(join(tmpdir(), 'rabcf-marks-'));
  tempDirs.push(marks);
  this.marks = marks;
  for (const name of NAMES) {
    writeFileSync(
      join(dir, 'scripts', `${name}.mjs`),
      `import { readdirSync, writeFileSync } from 'node:fs';
writeFileSync(${JSON.stringify(join(marks, name))}, '');
const deadline = Date.now() + 3000;
const timer = setInterval(() => {
  if (readdirSync(${JSON.stringify(marks)}).length >= ${NAMES.length}) { clearInterval(timer); process.exit(0); }
  if (Date.now() > deadline) { console.log('barrier timeout: not all nine checks were running at the same time'); process.exit(3); }
}, 20);
`,
    );
  }
});

When('report-all-build-check-failures: I run the runner in the copy', function () {
  const dir = need(this);
  const result = spawnSync(process.execPath, [RUNNER], { encoding: 'utf8', timeout: 100000, cwd: dir });
  this.result = {
    command: `node ${RUNNER}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
});

When('report-all-build-check-failures: I run the build script of package.json in the copy with stand-ins for astro and python3', function () {
  const dir = need(this);
  const build = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const bin = mkdtempSync(join(tmpdir(), 'rabcf-bin-'));
  tempDirs.push(bin);
  const log = join(bin, 'calls.log');
  for (const tool of ['astro', 'python3']) {
    writeFileSync(join(bin, tool), `#!/bin/sh\necho ${tool} >> ${JSON.stringify(log)}\n`);
    chmodSync(join(bin, tool), 0o755);
  }
  const path = [bin, dirname(process.execPath), '/usr/bin', '/bin'].join(delimiter);
  const result = spawnSync('/bin/sh', ['-c', build], { encoding: 'utf8', timeout: 100000, cwd: dir, env: { ...process.env, PATH: path } });
  this.result = {
    command: `sh -c ${JSON.stringify(build)}`,
    status: result.status,
    signal: result.signal,
    error: result.error ? String(result.error) : '',
    output: `${result.stdout || ''}${result.stderr || ''}`,
  };
  this.calls = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : [];
});

Then('report-all-build-check-failures: the exit status is {int}', function (expected) {
  const r = observed(this);
  assert.equal(r.status, expected, `${P}: expected exit ${expected}. ${show(r)}`);
});

Then('report-all-build-check-failures: the output names {string} followed by a line containing {string} and no line of any other script', function (script, text) {
  const r = observed(this);
  const all = NAMES.map((name) => `scripts/${name}.mjs`);
  const marks = [];
  for (const name of all) {
    let at = r.output.indexOf(name);
    while (at !== -1) {
      marks.push({ name, at });
      at = r.output.indexOf(name, at + name.length);
    }
  }
  marks.sort((a, b) => a.at - b.at);
  const index = marks.findIndex((mark) => mark.name === script);
  assert.notEqual(index, -1, `${P}: the output does not name ${script}. ${show(r)}`);
  const end = index + 1 < marks.length ? marks[index + 1].at : r.output.length;
  const under = r.output.slice(marks[index].at + script.length, end);
  assert.ok(under.includes(text), `${P}: expected the output under ${script} to contain ${JSON.stringify(text)}, got ${JSON.stringify(under)}. ${show(r)}`);
});

Then('report-all-build-check-failures: the output names no other check script than {string}', function (script) {
  const r = observed(this);
  for (const name of NAMES) {
    const label = `scripts/${name}.mjs`;
    if (label === script) continue;
    assert.ok(!r.output.includes(label), `${P}: the output names ${label} although only ${script} fails. ${show(r)}`);
  }
});

Then('report-all-build-check-failures: the output names none of the nine check scripts', function () {
  const r = observed(this);
  for (const name of NAMES) {
    assert.ok(!r.output.includes(`${name}.mjs`), `${P}: the output reports ${name}.mjs on a passing tree. ${show(r)}`);
  }
});

Then('report-all-build-check-failures: all nine stand-ins have started', function () {
  const r = observed(this);
  const started = readdirSync(this.marks).sort();
  assert.deepEqual(started, [...NAMES].sort(), `${P}: the checks that started were ${started.join(', ')}. ${show(r)}`);
});

Then('report-all-build-check-failures: the build script is the runner, then astro build, then the Python agent-content step', function () {
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build;
  assert.equal(typeof build, 'string', `${P}: package.json has no build script`);
  const parts = build.split('&&').map((part) => part.trim());
  assert.deepEqual(parts, [`node ${RUNNER}`, 'astro build', 'python3 scripts/build-agent-content.py'], `${P}: build script is ${JSON.stringify(build)}`);
});

Then('report-all-build-check-failures: the build script names none of the nine check scripts directly', function () {
  const build = JSON.parse(readFileSync('package.json', 'utf8')).scripts?.build ?? '';
  for (const name of NAMES) {
    assert.ok(!build.includes(`${name}.mjs`), `${P}: the build script still names ${name}.mjs: ${build}`);
  }
});

Then('report-all-build-check-failures: neither astro nor the Python step ran', function () {
  assert.deepEqual(this.calls, [], `${P}: expected no later build step, but these ran: ${this.calls.join(', ')}. ${show(observed(this))}`);
});

Then('report-all-build-check-failures: astro ran and then the Python step ran', function () {
  assert.deepEqual(this.calls, ['astro', 'python3'], `${P}: later build steps that ran: ${this.calls.join(', ')}. ${show(observed(this))}`);
});

Then('report-all-build-check-failures: the runner test file exists and passes under node --test', function () {
  assert.ok(existsSync(TEST_FILE), `${P}: ${TEST_FILE} does not exist`);
  const result = spawnSync(process.execPath, ['--test', TEST_FILE], { encoding: 'utf8', timeout: 100000, cwd: process.cwd() });
  const output = `${result.stdout || ''}${result.stderr || ''}`;
  assert.equal(result.status, 0, `${P}: node --test ${TEST_FILE} exited ${result.status}. Output:\n${output}`);
  assert.match(output, /pass\s+[1-9]/, `${P}: node --test ${TEST_FILE} reported no passing test. Output:\n${output}`);
});
