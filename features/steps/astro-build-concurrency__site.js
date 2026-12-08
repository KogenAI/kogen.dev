import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');

const P = 'astro-build-concurrency';
const CONFIG = 'astro.config.mjs';

Given('astro-build-concurrency: the Astro configuration is loaded', { timeout: 30000 }, async function () {
  const file = resolve(CONFIG);
  assert.ok(existsSync(file), `${P}: ${CONFIG} not found in ${process.cwd()}`);
  const module = await import(`${pathToFileURL(file).href}?t=${Date.now()}`);
  assert.ok(module.default && typeof module.default === 'object', `${P}: the default export of ${CONFIG} is not a configuration object`);
  this.config = module.default;
});

Then('astro-build-concurrency: the build option concurrency is {int}', function (expected) {
  assert.ok(this.config, `${P}: the configuration has not been loaded`);
  const build = this.config.build;
  assert.ok(build && typeof build === 'object', `${P}: the configuration has no build section`);
  assert.strictEqual(build.concurrency, expected, `${P}: expected build.concurrency to be ${expected}, got ${JSON.stringify(build.concurrency)}`);
});

Then('astro-build-concurrency: the build option inlineStylesheets is {string}', function (expected) {
  assert.ok(this.config, `${P}: the configuration has not been loaded`);
  const build = this.config.build;
  assert.ok(build && typeof build === 'object', `${P}: the configuration has no build section`);
  assert.strictEqual(build.inlineStylesheets, expected, `${P}: expected build.inlineStylesheets to be ${JSON.stringify(expected)}, got ${JSON.stringify(build.inlineStylesheets)}`);
});

Then('astro-build-concurrency: the other existing options are unchanged', function () {
  assert.ok(this.config, `${P}: the configuration has not been loaded`);
  const c = this.config;
  assert.strictEqual(c.output, 'static', `${P}: expected output "static", got ${JSON.stringify(c.output)}`);
  assert.strictEqual(c.trailingSlash, 'always', `${P}: expected trailingSlash "always", got ${JSON.stringify(c.trailingSlash)}`);
  assert.ok(Array.isArray(c.integrations), `${P}: integrations is not an array`);
  assert.deepEqual(c.integrations.map((i) => i && i.name), ['@astrojs/mdx'], `${P}: expected exactly the MDX integration`);
});

// Runs the commands of the build script of package.json one after another, each program started
// directly (no npm in between) with node_modules/.bin on PATH, and stops at the first failing one.
When('astro-build-concurrency: I run the build command from the scripts section of package.json', { timeout: 115000 }, function () {
  const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts || {};
  assert.equal(typeof scripts.build, 'string', `${P}: package.json has no build script`);
  const parts = scripts.build.split('&&').map((part) => part.trim()).filter(Boolean);
  assert.ok(parts.length > 0, `${P}: the build script is empty`);
  rmSync('dist', { recursive: true, force: true });
  const env = { ...process.env, PATH: `${resolve('node_modules', '.bin')}${delimiter}${process.env.PATH || ''}` };
  const deadline = Date.now() + 105000;
  let output = '';
  let status = 0;
  let signal = null;
  let error = '';
  let failed = '';
  for (const part of parts) {
    const tokens = part.split(/\s+/);
    const program = tokens[0] === 'node' ? process.execPath : tokens[0];
    const left = deadline - Date.now();
    const result = spawnSync(program, tokens.slice(1), {
      encoding: 'utf8',
      timeout: Math.max(left, 1000),
      maxBuffer: 64 * 1024 * 1024,
      cwd: process.cwd(),
      env,
    });
    output += `${result.stdout || ''}${result.stderr || ''}`;
    if (result.status !== 0) {
      status = result.status;
      signal = result.signal;
      error = result.error ? String(result.error) : '';
      failed = part;
      break;
    }
  }
  this.build = { command: scripts.build, failed, status, signal, error, output };
});

Then('astro-build-concurrency: the build command exits with status {int}', function (expected) {
  const r = this.build;
  assert.ok(r, `${P}: the build has not been run`);
  assert.equal(r.status, expected, `${P}: the build script "${r.command}" stopped at "${r.failed}" with status ${r.status} (signal ${r.signal}${r.error ? `, ${r.error}` : ''}), expected ${expected}. Last output:\n${r.output.slice(-3000)}`);
});

Then('astro-build-concurrency: the built file {string} exists', function (file) {
  assert.ok(this.build, `${P}: the build has not been run`);
  assert.ok(existsSync(file), `${P}: expected ${file} to exist after the build script "${this.build.command}"`);
});
