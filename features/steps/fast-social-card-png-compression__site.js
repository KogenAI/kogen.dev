import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { Given, When, Then } = require('@cucumber/cucumber');
const P = 'fast-social-card-png-compression';
const MODULE = 'src/lib/social-card.ts';
const BASELINE = '.kogen/intents/fast-social-card-png-compression/baseline-social-card.ts';
const DRIVER = 'features/steps/fast-social-card-png-compression__driver/main.mjs';
const WORDS = ['abcdefghijkl', 'mnopqrstuvwx', 'yzabcdefghij', 'klmnopqrstuv'];

// Runs the driver (repository root as working directory) for one social card module and returns its JSON result.
function render(modulePath, input) {
  const result = spawnSync(process.execPath, [DRIVER, modulePath], {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 100000,
    input: JSON.stringify(input),
  });
  const command = `node ${DRIVER} ${modulePath}`;
  assert.equal(result.status, 0, `${P}: ${command} exited ${result.status} (signal ${result.signal}${result.error ? `, ${result.error}` : ''}). Output:\n${result.stdout}${result.stderr}`);
  try {
    return JSON.parse(result.stdout);
  } catch {
    assert.fail(`${P}: ${command} did not print JSON. Output:\n${result.stdout}${result.stderr}`);
  }
}

function succeeded(world) {
  assert.ok(world.result, `${P}: socialCard was not called`);
  assert.equal(world.result.ok, true, `${P}: socialCard rejected with: ${world.result.message}`);
  return Buffer.from(world.result.png, 'base64');
}

// Returns the first two bytes of the zlib stream in the first IDAT chunk of a PNG buffer.
function firstIdatZlibHeader(png) {
  let offset = 8;
  while (offset + 12 <= png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('latin1', offset + 4, offset + 8);
    if (type === 'IDAT') return [png[offset + 8], png[offset + 9]];
    offset += 12 + length;
  }
  assert.fail(`${P}: the returned buffer has no IDAT chunk`);
}

const hex = bytes => bytes.map(byte => `0x${byte.toString(16).toUpperCase().padStart(2, '0')}`).join(' ');

Given('fast-social-card-png-compression: the card title {string} with label {string}', function (title, label) {
  this.input = { title, label };
});

Given('fast-social-card-png-compression: the card date {string}', function (date) {
  this.input = { ...this.input, date };
});

Given('fast-social-card-png-compression: the card title is {int} twelve-letter words with label {string}', function (count, label) {
  this.input = { title: WORDS.slice(0, count).join(' '), label };
});

When('fast-social-card-png-compression: socialCard is called', function () {
  this.result = render(MODULE, this.input);
});

Then('fast-social-card-png-compression: it returns a PNG buffer whose first four bytes are {string}', function (expected) {
  const png = succeeded(this);
  assert.equal(hex([...png.subarray(0, 4)]), expected, `${P}: the first four bytes of the returned buffer differ`);
});

Then('fast-social-card-png-compression: the first IDAT zlib stream starts with the bytes {string}', function (expected) {
  const png = succeeded(this);
  assert.equal(hex(firstIdatZlibHeader(png)), expected, `${P}: the first IDAT zlib stream of the returned ${png.length}-byte buffer starts with different bytes`);
});

Then('fast-social-card-png-compression: it decodes to a {int} by {int} image with three or four channels', function (width, height) {
  succeeded(this);
  const { raw } = this.result;
  assert.ok(!raw.error, `${P}: the returned buffer does not decode: ${raw.error}`);
  assert.equal(`${raw.width}x${raw.height}`, `${width}x${height}`, `${P}: decoded size differs`);
  assert.ok(raw.channels === 3 || raw.channels === 4, `${P}: decoded image has ${raw.channels} channels`);
});

Then('fast-social-card-png-compression: its raw pixel bytes equal those of the card rendered at the default zlib level', function () {
  succeeded(this);
  const baseline = render(BASELINE, this.input);
  assert.equal(baseline.ok, true, `${P}: the frozen pre-change renderer rejected with: ${baseline.message}`);
  assert.deepEqual(this.result.raw, baseline.raw, `${P}: decoded size, channels or pixel hash differ from the card rendered by ${BASELINE}`);
});

Then('fast-social-card-png-compression: it rejects with a message starting with {string}', function (prefix) {
  assert.ok(this.result, `${P}: socialCard was not called`);
  assert.equal(this.result.ok, false, `${P}: socialCard resolved instead of rejecting`);
  assert.ok(this.result.message.startsWith(prefix), `${P}: rejection message "${this.result.message}" does not start with "${prefix}"`);
});
