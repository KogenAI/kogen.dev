import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('an id embedded in another attribute is not a Tweet id', () => {
  const dir = mkdtempSync(join(tmpdir(), 'check-tweets-'));
  try {
    mkdirSync(join(dir, 'notes'));
    writeFileSync(join(dir, 'notes', 'example.mdx'), `import Tweet from 'astro-tweet';\n<Tweet title=" id='123'" />\n`);
    const result = spawnSync(process.execPath, ['scripts/check-tweets.mjs', dir], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /example\.mdx:.*no id attribute/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
