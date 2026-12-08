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
    writeFileSync(join(content, 'notes', 'valid.md'), '---\npublishedAt: 2026-01-02\n---\n');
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

    const article = (name, ...lines) => writeFileSync(join(content, 'notes', name), `---\n${lines.join('\n')}\n---\nBody\n`);
    article('quoted.md', 'publishedAt: "2026-10-30"');
    article('commented.md', 'publishedAt: "2026-10-30" # comment');
    article('single.mdx', "publishedAt: '2026-10-30'");
    article('bare.md', 'publishedAt: 2026-10-30 # comment');
    article('stamp.md', 'publishedAt: 2026-10-08T17:14:00Z');
    article('undated.md', 'title: Undated', 'status: published');
    article('empty.md', 'publishedAt:');
    writeFileSync(join(content, 'notes', 'plain.md'), 'No front matter\n');
    for (const slug of ['quoted', 'commented', 'single', 'bare']) {
      assert.equal(check({ '/notes/2026-01-01/old/': `/notes/2026-10-30/${slug}/` }, 0), '');
      const wrong = check({ '/notes/2026-01-01/old/': `/notes/2026-10-31/${slug}/` }, 1);
      assert.equal(wrong.trimEnd().split('\n').length, 1);
      assert.match(wrong, /\/notes\/2026-01-01\/old\//);
      assert.match(wrong, new RegExp(`/notes/2026-10-31/${slug}/`));
      assert.match(wrong, /2026-10-30/);
    }
    assert.equal(check({ '/notes/2026-01-01/old/': '/notes/2026-10-08/stamp/' }, 0), '');
    assert.match(check({ '/notes/2026-01-01/old/': '/notes/2026-10-09/stamp/' }, 1), /2026-10-08/);
    for (const slug of ['undated', 'empty', 'plain']) {
      const none = check({ '/notes/2026-01-01/old/': `/notes/2026-09-16/${slug}/` }, 1);
      assert.equal(none.trimEnd().split('\n').length, 1);
      assert.match(none, /no publication date/);
      assert.match(none, /\/notes\/2026-01-01\/old\//);
      assert.match(none, new RegExp(`/notes/2026-09-16/${slug}/`));
    }
    assert.doesNotMatch(check({ '/notes/2026-01-01/old/': '/notes/2026-09-16/missing/' }, 1), /publication|expected/);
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
