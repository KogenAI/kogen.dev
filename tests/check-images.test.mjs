import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = resolve('scripts/check-images.mjs');
const fixedFiles = ['brand/kogen-kit-black.svg', 'brand/kogen-wordmark-black.svg', 'favicon.svg', 'og.png'];

function addFixedFiles(publicDir) {
  for (const path of fixedFiles) {
    mkdirSync(dirname(join(publicDir, path)), { recursive: true });
    writeFileSync(join(publicDir, path), '');
  }
}

function run(content, publicDir) {
  return spawnSync(process.execPath, [script, content, publicDir], { encoding: 'utf8' });
}

test('checks each local reference in both collections and ignores other attributes and URLs', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    const content = join(root, 'content');
    const publicDir = join(root, 'public');
    mkdirSync(join(content, 'notes', 'nested'), { recursive: true });
    mkdirSync(join(content, 'announcements'), { recursive: true });
    mkdirSync(publicDir);
    addFixedFiles(publicDir);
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
    addFixedFiles(join(root, 'public'));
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

test('reports a missing fixed file even when the content has no image references', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    const content = join(root, 'content');
    const publicDir = join(root, 'public');
    mkdirSync(join(content, 'notes'), { recursive: true });
    mkdirSync(publicDir);
    addFixedFiles(publicDir);
    rmSync(join(publicDir, 'brand/kogen-wordmark-black.svg'));
    const result = run(content, publicDir);
    assert.equal(result.status, 1, result.stderr);
    const lines = result.stdout.trim().split('\n');
    assert.equal(lines.length, 1);
    assert.ok(lines[0].includes('brand/kogen-wordmark-black.svg') && lines[0].includes(publicDir));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('reports each missing fixed file on its own line', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    const content = join(root, 'content');
    const publicDir = join(root, 'public');
    mkdirSync(content);
    mkdirSync(publicDir);
    addFixedFiles(publicDir);
    const missing = ['brand/kogen-kit-black.svg', 'favicon.svg', 'og.png'];
    for (const path of missing) rmSync(join(publicDir, path));
    const result = run(content, publicDir);
    assert.equal(result.status, 1, result.stderr);
    const lines = result.stdout.trim().split('\n');
    assert.equal(lines.length, 3);
    for (const path of missing) {
      assert.equal(lines.filter((line) => line.includes(path) && line.includes(publicDir)).length, 1, path);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('passes silently with all fixed files present and fails once one is removed', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    const content = join(root, 'content');
    const publicDir = join(root, 'public');
    mkdirSync(join(content, 'notes'), { recursive: true });
    mkdirSync(publicDir);
    addFixedFiles(publicDir);
    let result = run(content, publicDir);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
    rmSync(join(publicDir, 'og.png'));
    result = run(content, publicDir);
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stdout.includes('og.png'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('looks for fixed files only in the public directory', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    const content = join(root, 'content');
    const publicDir = join(root, 'public');
    mkdirSync(join(content, 'notes'), { recursive: true });
    mkdirSync(publicDir);
    addFixedFiles(content);
    const result = run(content, publicDir);
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stdout.trim().split('\n').length, 4);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('reports a missing fixed file together with a missing content image', () => {
  const root = mkdtempSync(join(tmpdir(), 'check-images-'));
  try {
    const content = join(root, 'content');
    const publicDir = join(root, 'public');
    mkdirSync(join(content, 'notes'), { recursive: true });
    mkdirSync(publicDir);
    addFixedFiles(publicDir);
    rmSync(join(publicDir, 'og.png'));
    writeFileSync(join(content, 'notes', 'demo.md'), '![Demo shot](/notes/demo/shot.png)');
    const result = run(content, publicDir);
    assert.equal(result.status, 1, result.stderr);
    const lines = result.stdout.trim().split('\n');
    assert.equal(lines.length, 2);
    assert.ok(lines.some((line) => line.includes('notes/demo.md') && line.includes('/notes/demo/shot.png')));
    assert.ok(lines.some((line) => line.includes('og.png') && line.includes(publicDir)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
