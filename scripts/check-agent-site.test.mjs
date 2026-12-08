import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('agent site validation reports independent problems and handles file errors', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agent-site-check-'));
  try {
    const file = join(dir, 'agent-site.json');
    const run = () => spawnSync(process.execPath, ['scripts/check-agent-site.mjs', file], { encoding: 'utf8' });
    const valid = { origin: 'https://kogen.dev', name: 'Kogen', description: 'Builds.', whenToUse: 'Use it.' };
    const check = (data, status) => {
      writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
      const result = run();
      assert.equal(result.status, status, result.stderr);
      assert.equal(result.stderr, '');
      return result.stdout;
    };
    const lines = (output) => output.split('\n').filter((line) => line.trim() !== '');

    assert.equal(check(valid, 0), '');
    assert.equal(check({ ...valid, siteType: 'content', organization: {} }, 0), '');
    assert.equal(check({ ...valid, origin: 'https://kogen.dev:8443' }, 0), '');

    for (const origin of ['https://kogen.dev/', 'http://kogen.dev', 'kogen.dev', '', 42]) {
      const output = check({ ...valid, origin }, 1);
      assert.equal(lines(output).length, 1);
      assert.match(output, /origin/);
    }
    const { origin, ...withoutOrigin } = valid;
    assert.match(check(withoutOrigin, 1), /origin/);

    for (const field of ['name', 'description', 'whenToUse']) {
      const { [field]: removed, ...rest } = valid;
      const missing = check(rest, 1);
      assert.equal(lines(missing).length, 1);
      assert.match(missing, new RegExp(field));
      assert.match(check({ ...valid, [field]: '   ' }, 1), new RegExp(field));
    }

    const output = check({ origin: 'https://kogen.dev', name: '   ', whenToUse: 'Use it.' }, 1);
    assert.equal(lines(output).length, 2);
    assert.match(output, /name/);
    assert.match(output, /description/);

    assert.equal(lines(check('{', 1)).length, 1);
    assert.equal(lines(check('[]', 1)).length, 1);
    assert.equal(lines(check('null', 1)).length, 1);
    rmSync(file);
    const missing = run();
    assert.equal(missing.status, 1);
    assert.equal(missing.stderr, '');
    assert.equal(lines(missing.stdout).length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
