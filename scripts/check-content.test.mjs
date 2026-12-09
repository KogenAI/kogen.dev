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
    writeFileSync(join(dir, 'notes', 'status.md'), '---\ntitle: Title\nsummary: Summary\nauthor: A\nstatus: ""\n---\n');
    writeFileSync(join(dir, 'notes', 'date.md'), '---\ntitle: Title\nsummary: Summary\nauthor: A\nstatus: draft\npublishedAt: ""\n---\n');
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

for (const collection of ['notes', 'announcements']) {
  for (const field of ['title', 'summary', 'author']) {
    for (const [kind, value] of [
      ['missing', undefined],
      ['empty', ''],
      ['quoted empty', '""'],
      ['whitespace-only', '   '],
      ['quoted blank', '"   "'],
      ['single-quoted blank', "'   '"],
    ]) {
      test(`${collection}: ${kind} ${field} is required`, () => {
        const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
        try {
          mkdirSync(join(dir, collection));
          const path = join(dir, collection, 'entry.md');
          const fields = { title: 'Title', summary: 'Summary', author: 'A' };
          fields[field] = value;
          const lines = Object.entries(fields)
            .filter(([, value]) => value !== undefined)
            .map(([key, value]) => `${key}: ${value}`);
          writeFileSync(path, `---\n${lines.join('\n')}\n---\n`);
          const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
          assert.equal(result.status, 1);
          assert.equal(result.stderr, '');
          assert.equal(result.stdout, `${path}: ${field} is required\n`);
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      });
    }
  }

  test(`${collection}: reports every missing required field`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
    try {
      mkdirSync(join(dir, collection));
      const path = join(dir, collection, 'bare.mdx');
      writeFileSync(path, '---\nstatus: draft\n---\n');
      const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.equal(result.stderr, '');
      assert.equal(result.stdout, ['title', 'summary', 'author']
        .map((field) => `${path}: ${field} is required\n`).join(''));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test('complete entries retain the existing quote and comment handling', () => {
  const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
  try {
    for (const collection of ['notes', 'announcements']) {
      mkdirSync(join(dir, collection));
      writeFileSync(join(dir, collection, 'complete.md'),
        '---\ntitle: "Title"\nsummary: Text # note\nauthor: #counts as non-empty\n---\n');
    }
    const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.equal(result.stdout, '');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

for (const collection of ['notes', 'announcements']) {
  for (const extension of ['.md', '.mdx']) {
    test(`${collection}: ${extension} articles in subfolders each report only their location problem`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
      try {
        const folder = join(dir, collection);
        mkdirSync(join(folder, 'archive', 'deep'), { recursive: true });
        const valid = '---\ntitle: Title\nsummary: Summary\nauthor: A\nstatus: draft\n---\nBody\n';
        writeFileSync(join(folder, `entry${extension}`), valid);
        const paths = [
          join(folder, 'archive', `entry${extension}`),
          join(folder, 'archive', 'deep', `entry${extension}`),
        ];
        writeFileSync(paths[0], valid);
        writeFileSync(paths[1], 'No front matter');
        const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
        assert.equal(result.status, 1);
        assert.equal(result.stderr, '');
        assert.deepEqual(result.stdout.trim().split('\n').sort(), paths.map((path) =>
          `${path}: article files must sit directly in the collection folder`).sort());
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }
}

test('nested non-article files are ignored and direct articles remain valid', () => {
  const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
  try {
    for (const collection of ['notes', 'announcements']) {
      mkdirSync(join(dir, collection, 'media', 'deep'), { recursive: true });
      writeFileSync(join(dir, collection, 'media', 'cover.png'), 'image');
      writeFileSync(join(dir, collection, 'media', 'deep', 'readme.txt'), 'text');
      for (const extension of ['.md', '.mdx']) {
        writeFileSync(join(dir, collection, `direct${extension.slice(1)}${extension}`),
          '---\ntitle: Title\nsummary: Summary\nauthor: A\nstatus: draft\n---\n');
      }
    }
    const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.equal(result.stdout, '');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
