import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('internal link CLI checks dates, collection and slug while ignoring other link forms', () => {
  const dir = mkdtempSync(join(tmpdir(), 'internal-links-'));
  try {
    for (const collection of ['notes', 'announcements']) mkdirSync(join(dir, collection));
    const write = (file, text) => writeFileSync(join(dir, file), text);
    write('notes/note.md', '---\npublishedAt: 2026-01-02\n---\n');
    write('announcements/news.mdx', '---\npublishedAt: "2026-04-05T10:00:00Z" # UTC\n---\n');
    write('notes/undated.md', '---\ntitle: No date\n---\n');
    write('notes/plain.md', 'publishedAt: 2026-01-02\n');
    const run = () => spawnSync(process.execPath, ['scripts/check-internal-links.mjs', dir], { encoding: 'utf8' });
    write('notes/linker.mdx', `
[Note](/notes/2026-01-02/note)
[Note slash](/notes/2026-01-02/note/)
[Note fragment](/notes/2026-01-02/note/#section)
[News query](/announcements/2026-04-05/news?source=note#section)
[Notes](/notes/) [Announcements](/announcements/)
[Media](/notes/folder/image.png)
[External](https://example.com/notes/2026-01-01/missing/)
[Reference][target]
[target]: /notes/2026-01-01/missing/
<a href="/notes/2026-01-01/missing/">HTML</a>
![Image](/notes/2026-01-01/missing/)
`);
    const valid = run();
    assert.equal(valid.status, 0, valid.stderr);
    assert.equal(valid.stdout + valid.stderr, '');

    const targets = [
      '/notes/2026-01-01/note/',
      '/announcements/2026-01-02/note/',
      '/notes/2026-01-02/missing/',
      '/notes/2026-01-02/undated/',
      '/notes/2026-01-02/plain/',
    ];
    write('announcements/linker.md', targets.map((target) => `[Link](${target})`).join('\n'));
    const invalid = run();
    assert.equal(invalid.status, 1, invalid.stderr);
    assert.equal(invalid.stderr, '');
    assert.deepEqual(invalid.stdout.trimEnd().split('\n'), targets.map((target) => `${join(dir, 'announcements/linker.md')}: broken internal link ${target}`));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
