import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('redirect validation reports independent problems and handles file errors', () => {
  const dir = mkdtempSync(join(tmpdir(), 'redirect-check-'));
  try {
    const content = join(dir, 'content');
    mkdirSync(join(content, 'notes'), { recursive: true });
    writeFileSync(join(content, 'notes', 'valid.md'), '');
    const file = join(dir, 'redirects.json');
    const run = () => spawnSync(process.execPath, ['scripts/check-redirects.mjs', file, content], { encoding: 'utf8' });
    const check = (data, status) => {
      writeFileSync(file, JSON.stringify(data));
      const result = run();
      assert.equal(result.status, status, result.stderr);
      assert.equal(result.stderr, '');
      return result.stdout;
    };
    assert.equal(check({}, 0), '');
    assert.equal(check({ '/notes/2026-01-01/old/': '/notes/2026-01-02/valid/' }, 0), '');
    const output = check({ 'bad\nsource': '/notes/2026-01-02/missing/' }, 1);
    assert.equal(output.trimEnd().split('\n').length, 2);
    assert.match(output, /missing/);
    assert.match(check({ '/notes/2026-01-01/valid/': '/notes/2026-01-01/valid/' }, 1), /itself/);
    assert.match(check({ '/notes/2026-01-01/old/': '/notes/2026-01-02/Bad--slug/' }, 1), /Bad--slug/);
    assert.match(check([], 1), /object/);
    writeFileSync(file, '{');
    assert.match(run().stdout, /cannot read/);
    rmSync(file);
    const missing = run();
    assert.equal(missing.status, 1);
    assert.match(missing.stdout, /cannot read/);
    writeFileSync(file, JSON.stringify({ '/announcements/2026-01-01/old/': '/announcements/2026-01-02/missing/' }));
    writeFileSync(join(content, 'announcements'), 'not a directory');
    const notDirectory = run();
    assert.equal(notDirectory.status, 1);
    assert.equal(notDirectory.stderr, '');
    assert.match(notDirectory.stdout, /missing/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
