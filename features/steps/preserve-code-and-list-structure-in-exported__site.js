import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'preserve-code-and-list-structure-in-exported';
const SCRIPT = resolve('scripts/build-agent-content.py');
const tempDirs = [];

process.on('exit', () => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function site(world) {
  if (!world.site) {
    const dir = mkdtempSync(join(tmpdir(), 'pclse-'));
    tempDirs.push(dir);
    assert.ok(existsSync('agent-site.json'), `${P}: agent-site.json not found in ${process.cwd()}`);
    assert.ok(existsSync('lib/article-redirects.json'), `${P}: lib/article-redirects.json not found in ${process.cwd()}`);
    copyFileSync('agent-site.json', join(dir, 'agent-site.json'));
    mkdirSync(join(dir, 'lib'));
    copyFileSync('lib/article-redirects.json', join(dir, 'lib', 'article-redirects.json'));
    mkdirSync(join(dir, 'dist'));
    world.site = dir;
  }
  return world.site;
}

function exported(world, route) {
  assert.ok(world.exportRun, `${P}: the agent Markdown has not been generated yet`);
  const file = join(world.site, 'dist', 'agent-content', `${route.replace(/^\/+/, '')}.md`);
  assert.ok(existsSync(file), `${P}: no exported Markdown at ${file} after ${world.exportRun.command}. Output:\n${world.exportRun.output}`);
  return { file, markdown: readFileSync(file, 'utf8') };
}

Given('preserve-code-and-list-structure-in-exported: a built page {string} whose main content is:', function (route, html) {
  const dir = site(this);
  const file = join(dir, 'dist', route.replace(/^\/+/, ''), 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `<!doctype html><html><head><title>Fixture</title></head><body><main>\n${html}\n</main></body></html>\n`);
});

When('preserve-code-and-list-structure-in-exported: the agent Markdown is generated from the built pages', function () {
  const dir = site(this);
  const result = spawnSync('python3', [SCRIPT], { encoding: 'utf8', timeout: 60000, cwd: dir });
  this.exportRun = {
    command: `python3 ${SCRIPT} (cwd ${dir})`,
    status: result.status,
    output: `${result.stdout || ''}${result.stderr || ''}${result.error ? String(result.error) : ''}`,
  };
  assert.equal(this.exportRun.status, 0, `${P}: ${this.exportRun.command} exited ${this.exportRun.status}. Output:\n${this.exportRun.output}`);
});

Then('preserve-code-and-list-structure-in-exported: the exported Markdown for {string} contains these consecutive lines:', function (route, text) {
  const { file, markdown } = exported(this, route);
  const expected = text.split('\n');
  const lines = markdown.split('\n');
  const found = lines.some((_, i) => expected.every((line, j) => lines[i + j] === line));
  assert.ok(found, `${P}: ${file} does not contain these consecutive lines exactly (leading spaces matter):\n${JSON.stringify(expected)}\nExported Markdown lines:\n${JSON.stringify(lines)}`);
});

Then('preserve-code-and-list-structure-in-exported: the exported Markdown for {string} contains these lines in order:', function (route, text) {
  const { file, markdown } = exported(this, route);
  const expected = text.split('\n');
  const lines = markdown.split('\n');
  let from = 0;
  for (const line of expected) {
    const at = lines.indexOf(line, from);
    assert.ok(at >= 0, `${P}: ${file} has no line ${JSON.stringify(line)} after line index ${from} while checking the order ${JSON.stringify(expected)}. Exported Markdown lines:\n${JSON.stringify(lines)}`);
    from = at + 1;
  }
});

Then('preserve-code-and-list-structure-in-exported: the exported Markdown for {string} contains the line {string}', function (route, line) {
  const { file, markdown } = exported(this, route);
  const lines = markdown.split('\n');
  assert.ok(lines.includes(line), `${P}: ${file} has no line exactly ${JSON.stringify(line)}. Exported Markdown lines:\n${JSON.stringify(lines)}`);
});

Then('preserve-code-and-list-structure-in-exported: the exported Markdown for {string} has no line starting with {string}', function (route, prefix) {
  const { file, markdown } = exported(this, route);
  const bad = markdown.split('\n').filter((line) => line.startsWith(prefix));
  assert.deepEqual(bad, [], `${P}: ${file} has lines starting with ${JSON.stringify(prefix)}: ${JSON.stringify(bad)}`);
});
