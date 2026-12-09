import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const real = JSON.parse(readFileSync('src/data/providers.json', 'utf8')).providers;
const entry = (name) => real.find((provider) => provider.name === name);

test('provider check reports each duplicated name once per file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'provider-check-'));
  try {
    const data = join(dir, 'providers.json');
    const names = join(dir, 'cli-provider-names.txt');
    const check = (providerNames, cliNames, status) => {
      writeFileSync(data, JSON.stringify({ providers: providerNames.map(entry) }));
      writeFileSync(names, `${cliNames.join('\n')}\n`);
      const result = spawnSync(process.execPath, ['scripts/check-providers.mjs', data, names], { encoding: 'utf8' });
      assert.equal(result.status, status, result.stderr || result.stdout);
      assert.equal(result.stderr, '');
      return result.stdout.split('\n').filter(Boolean);
    };

    assert.deepEqual(check(['chatgpt', 'supergrok'], ['chatgpt', 'supergrok'], 0), []);

    assert.deepEqual(check(['chatgpt', 'chatgpt'], ['chatgpt'], 1), [
      `provider chatgpt is listed more than once in ${data}`,
    ]);
    assert.deepEqual(check(['chatgpt'], ['chatgpt', 'chatgpt'], 1), [
      `CLI provider name chatgpt is listed more than once in ${names}`,
    ]);

    const both = ['chatgpt', 'supergrok', 'chatgpt', 'supergrok', 'supergrok'];
    assert.deepEqual(check(both, both, 1), [
      `provider chatgpt is listed more than once in ${data}`,
      `provider supergrok is listed more than once in ${data}`,
      `CLI provider name chatgpt is listed more than once in ${names}`,
      `CLI provider name supergrok is listed more than once in ${names}`,
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('provider check accepts the real provider files', () => {
  const result = spawnSync(process.execPath, ['scripts/check-providers.mjs'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});
