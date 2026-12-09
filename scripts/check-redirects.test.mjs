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

test('redirect sources reject every live file in their own collection only', () => {
  const dir = mkdtempSync(join(tmpdir(), 'redirect-source-check-'));
  try {
    const content = join(dir, 'content');
    const article = (collection, name, ...lines) => {
      const path = join(content, collection, name);
      writeFileSync(path, `---\n${lines.join('\n')}\n---\nBody\n`);
      return path;
    };
    for (const collection of ['notes', 'announcements']) {
      mkdirSync(join(content, collection), { recursive: true });
      article(collection, 'target.md', 'status: published', 'publishedAt: 2026-02-01');
    }
    const file = join(dir, 'redirects.json');
    const check = (collection, slug, status) => {
      const source = `/${collection}/2026-01-01/${slug}/`;
      writeFileSync(file, JSON.stringify({ [source]: `/${collection}/2026-02-01/target/` }));
      const result = spawnSync(process.execPath, ['scripts/check-redirects.mjs', file, content], { encoding: 'utf8' });
      assert.equal(result.status, status, result.stderr || result.stdout);
      assert.equal(result.stderr, '');
      if (status === 0) assert.equal(result.stdout, '');
      else for (const line of result.stdout.trimEnd().split('\n')) assert.ok(line.includes(source), line);
      return result.stdout.trimEnd().split('\n');
    };

    for (const collection of ['notes', 'announcements']) {
      const md = article(collection, 'live.md', 'status: published', 'publishedAt: 2026-01-01');
      const mdx = article(collection, 'live.mdx', "status: 'published' # comment", 'publishedAt: "2026-01-01T09:30:00Z" # comment');
      const lines = check(collection, 'live', 1);
      assert.equal(lines.length, 2);
      assert.ok(lines[0].includes(md), lines[0]);
      assert.ok(lines[1].includes(mdx), lines[1]);
      article(collection, 'quoted.md', 'status: "published"', "publishedAt: '2026-01-01' # comment");
      const quoted = check(collection, 'quoted', 1);
      assert.equal(quoted.length, 1);
      assert.ok(quoted[0].includes(join(content, collection, 'quoted.md')));

      article(collection, 'draft.md', 'status: draft', 'publishedAt: 2026-01-01');
      article(collection, 'moved.md', 'status: published', 'publishedAt: 2026-03-05');
      article(collection, 'no-status.md', 'publishedAt: 2026-01-01');
      article(collection, 'undated.md', 'status: published');
      article(collection, 'empty.md', 'status: published', 'publishedAt:');
      for (const slug of ['gone', 'draft', 'moved', 'no-status', 'undated', 'empty']) {
        check(collection, slug, 0);
      }
    }
    article('notes', 'shared.md', 'status: published', 'publishedAt: 2026-01-01');
    check('announcements', 'shared', 0);
    article('announcements', 'other.md', 'status: published', 'publishedAt: 2026-01-01');
    check('notes', 'other', 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
