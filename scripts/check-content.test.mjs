import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('empty status and empty publishedAt on a draft are invalid', () => {
  const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
  try {
    mkdirSync(join(dir, 'notes'));
    writeFileSync(join(dir, 'notes', 'status.md'), '---\nstatus: ""\n---\n');
    writeFileSync(join(dir, 'notes', 'date.md'), '---\nstatus: draft\npublishedAt: ""\n---\n');
    const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.equal(result.stderr, '');
    const lines = result.stdout.trim().split('\n');
    assert.equal(lines.length, 2);
    assert.ok(lines.some((line) => line.includes('status.md') && line.includes('status')));
    assert.ok(lines.some((line) => line.includes('date.md') && line.includes('publishedAt')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
