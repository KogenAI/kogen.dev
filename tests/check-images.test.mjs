import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = resolve('scripts/check-images.mjs');

test('checks each local reference in both collections and ignores other attributes and URLs', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    const content = join(root, 'content');
    const publicDir = join(root, 'public');
    mkdirSync(join(content, 'notes', 'nested'), { recursive: true });
    mkdirSync(join(content, 'announcements'), { recursive: true });
    mkdirSync(publicDir);
    writeFileSync(join(content, 'notes', 'nested', 'note.md'), `![a](/same.PNG "title")\n![b](/same.PNG)\n<img data-src="/ignored.png" src='/missing.gif'>\n![remote](https://example.com/a.jpg)\n`);
    writeFileSync(join(content, 'announcements', 'post.mdx'), `<img src="/a.svg"><img src='/b.jpg'><img src="/c.jpeg"><img src='/d.webp'>\n<img src="http://example.com/a.png">`);
    writeFileSync(join(content, 'notes', 'ignored.txt'), '![x](/ignored.png)');
    const result = spawnSync(process.execPath, [script, content, publicDir], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stderr);
    const lines = result.stdout.trim().split('\n');
    assert.equal(lines.length, 7);
    assert.equal(lines.filter((line) => line.includes('/same.PNG')).length, 2);
    for (const path of ['/missing.gif', '/a.svg', '/b.jpg', '/c.jpeg', '/d.webp']) {
      assert.ok(lines.some((line) => line.includes(path)), path);
    }
    assert.ok(!result.stdout.includes('/ignored.png'));
    assert.ok(lines.some((line) => line.includes('nested/note.md')));
    assert.ok(lines.some((line) => line.includes('announcements/post.mdx')));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('defaults to src/content and public and succeeds for empty and present content', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    mkdirSync(join(root, 'src/content/notes'), { recursive: true });
    mkdirSync(join(root, 'public'));
    let result = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
    writeFileSync(join(root, 'src/content/notes/a.mdx'), '![x](/here.png)');
    writeFileSync(join(root, 'public/here.png'), '');
    result = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
