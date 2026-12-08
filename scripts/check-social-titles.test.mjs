import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function check(t, frontmatter) {
  const dir = mkdtempSync(join(tmpdir(), 'social-title-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'notes'));
  const file = join(dir, 'notes', 'title.md');
  writeFileSync(file, `---\n${frontmatter}\n---\nBody.\n`);
  const result = spawnSync(process.execPath, ['scripts/check-social-titles.mjs', dir], { encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.stderr, '');
  return { ...result, file };
}

for (const indicator of ['>', '>-', '|', '|-']) {
  test(`${indicator} reads all indented lines and ignores blanks`, (t) => {
    const result = check(t, `title: ${indicator}\n  Alpha bravo charlie delta echo foxtrot\n\n  golf hotel india juliet kilo lima`);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, `${result.file}: title needs more than 3 social card lines at 21 characters: Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima\n`);
  });

  test(`${indicator} stops at the next unindented key`, (t) => {
    const result = check(t, `title: ${indicator}\n  Short folded\n\n  title here\nsummary: Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima\n  More summary text`);
    assert.equal(result.status, 0);
    assert.equal(result.stdout, '');
  });
}

test('an unquoted trailing comment is not title text', (t) => {
  const result = check(t, 'title: Three short lines fit here # this comment is deliberately very long and would need a fourth line');
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
});

for (const quote of ['"', "'"]) {
  test(`${quote} quoted titles keep hashes`, (t) => {
    const title = 'Alpha bravo charlie delta echo # foxtrot golf hotel india juliet kilo lima';
    const result = check(t, `title: ${quote}${title}${quote}`);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, `${result.file}: title needs more than 3 social card lines at 21 characters: ${title}\n`);
  });
}
