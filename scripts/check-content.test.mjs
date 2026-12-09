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

for (const collection of ['notes', 'announcements']) {
  for (const [label, dates, expected] of [
    ['invalid updatedAt on a published entry', 'status: published\npublishedAt: 2026-10-31\nupdatedAt: tomorrow', 'updatedAt "tomorrow" is not a valid date'],
    ['invalid updatedAt on a draft without publishedAt', 'status: draft\nupdatedAt: "not-a-date"', 'updatedAt "not-a-date" is not a valid date'],
    ['invalid updatedAt with a comment', 'updatedAt: 2026-13-45 # invalid month', 'updatedAt "2026-13-45" is not a valid date'],
    ['valid later updatedAt', 'status: published\npublishedAt: 2026-10-31\nupdatedAt: 2026-11-02', undefined],
    ['equal dates', 'publishedAt: 2026-10-31\nupdatedAt: 2026-10-31', undefined],
    ['valid updatedAt without publishedAt', 'updatedAt: 2026-11-02', undefined],
    ['empty updatedAt', 'updatedAt:', undefined],
    ['quoted empty updatedAt', 'updatedAt: ""', undefined],
    ['updatedAt preceding publishedAt', 'publishedAt: 2026-10-31\nupdatedAt: 2026-10-30', 'updatedAt 2026-10-30 precedes publishedAt 2026-10-31'],
    ['invalid publishedAt with valid updatedAt', 'publishedAt: bad-date\nupdatedAt: 2026-10-30', 'publishedAt "bad-date" is not a valid date'],
    ['invalid publishedAt and updatedAt', 'publishedAt: bad-date\nupdatedAt: tomorrow', 'publishedAt "bad-date" is not a valid date\nPATH: updatedAt "tomorrow" is not a valid date'],
  ]) {
    test(`${collection}: ${label}`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
      try {
        mkdirSync(join(dir, collection));
        const path = join(dir, collection, 'entry.md');
        writeFileSync(path, `---\ntitle: Title\nsummary: Summary\nauthor: A\n${dates}\n---\nBody\n`);
        const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
        assert.equal(result.status, expected === undefined ? 0 : 1);
        assert.equal(result.stderr, '');
        assert.equal(result.stdout, expected === undefined ? '' : `${path}: ${expected.replace('PATH', path)}\n`);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }
}

for (const collection of ['notes', 'announcements']) {
  test(`${collection}: nested article with invalid updatedAt reports both problems`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
    try {
      mkdirSync(join(dir, collection, 'nested'), { recursive: true });
      const path = join(dir, collection, 'nested', 'entry.md');
      writeFileSync(path, '---\ntitle: Title\nsummary: Summary\nauthor: A\nupdatedAt: tomorrow\n---\n');
      const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.equal(result.stderr, '');
      assert.equal(result.stdout, `${path}: article files must sit directly in the collection folder\n${path}: updatedAt "tomorrow" is not a valid date\n`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

for (const collection of ['notes', 'announcements']) {
  for (const field of ['title', 'summary', 'author']) {
    for (const [kind, value, flagged] of [
      ['plain colon and space', 'Setup: a first look', true],
      ['plain colon and space before a comment', 'Setup: a first # note', true],
      ['double-quoted', '"Setup: a first look"', false],
      ['single-quoted', "'Setup: a first look'", false],
      ['block indicator', '|', false],
      ['block indicator with colon text', '| a: b', false],
      ['folded indicator', '>', false],
      ['colon only inside a trailing comment', 'Short text # note: draft', false],
      ['colon without a following space', 'Setup:first look', false],
      ['colon at the end', 'Setup:', false],
    ]) {
      test(`${collection}: ${field} ${kind} ${flagged ? 'needs quotes' : 'is accepted'}`, () => {
        const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
        try {
          mkdirSync(join(dir, collection));
          const path = join(dir, collection, 'entry.md');
          const fields = { title: 'Title', summary: 'Summary', author: 'A' };
          fields[field] = value;
          const lines = Object.entries(fields).map(([key, text]) => `${key}: ${text}`);
          writeFileSync(path, `---\n${lines.join('\n')}\nstatus: draft\n---\nBody\n`);
          const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
          assert.equal(result.status, flagged ? 1 : 0);
          assert.equal(result.stderr, '');
          assert.equal(result.stdout, flagged ? `${path}: ${field} is a plain value containing ": " and needs quotes\n` : '');
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      });
    }
  }

  test(`${collection}: a plain colon in a subfolder article reports only its location problem`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
    try {
      mkdirSync(join(dir, collection, 'archive'), { recursive: true });
      const path = join(dir, collection, 'archive', 'entry.md');
      writeFileSync(path, '---\ntitle: Setup: a first look\nsummary: Summary\nauthor: A\n---\n');
      const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.equal(result.stderr, '');
      assert.equal(result.stdout, `${path}: article files must sit directly in the collection folder\n`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

for (const collection of ['notes', 'announcements']) {
  for (const [label, fields, body, expected] of [
    ['duplicated front matter keys reported once per key',
      'title: Again\ntitle: Third\nstatus: draft\nstatus: published\npublishedAt: 2026-10-31\ncustom-key: one\ncustom-key: two\nrelease.version: one\nrelease.version: two\n123: one\n123: two', '',
      ['title is duplicated in the front matter', 'status is duplicated in the front matter', 'custom-key is duplicated in the front matter', 'release.version is duplicated in the front matter', '123 is duplicated in the front matter']],
    ['duplicated updatedAt with otherwise valid fields',
      'updatedAt: 2026-11-02\nupdatedAt: 2026-11-03', '',
      ['updatedAt is duplicated in the front matter']],
    ['body key-like lines are not duplicated front matter', '',
      'title: Again\nstatus: published\ntitle: Third', []],
    ['duplicate and existing problems reported together',
      'title: \nupdatedAt: yesterday\nupdatedAt: tomorrow\nstatus: published\npublishedAt: bad-date', '',
      ['title is duplicated in the front matter', 'updatedAt is duplicated in the front matter',
        'title is required', 'publishedAt "bad-date" is not a valid date', 'updatedAt "tomorrow" is not a valid date']],
  ]) {
    test(`${collection}: ${label}`, () => {
      const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
      try {
        mkdirSync(join(dir, collection));
        const path = join(dir, collection, 'entry.md');
        writeFileSync(path, `---\ntitle: Title\nsummary: Summary\nauthor: A\n${fields}\n---\n${body}\n`);
        const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
        assert.equal(result.status, expected.length ? 1 : 0);
        assert.equal(result.stderr, '');
        assert.equal(result.stdout, expected.map((problem) => `${path}: ${problem}\n`).join(''));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }

  test(`${collection}: duplicated keys in a subfolder retain only existing problems`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
    try {
      mkdirSync(join(dir, collection, 'archive'), { recursive: true });
      const paths = ['entry.md', 'invalid-date.mdx'].map((name) => join(dir, collection, 'archive', name));
      for (const [index, path] of paths.entries()) {
        writeFileSync(path, `---\ntitle: Title\ntitle: Again\nsummary: Summary\nauthor: A\nupdatedAt: 2026-11-02\nupdatedAt: ${index ? 'tomorrow' : '2026-11-03'}\n---\n`);
      }
      const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.equal(result.stderr, '');
      assert.equal(result.stdout, `${paths[0]}: article files must sit directly in the collection folder\n${paths[1]}: article files must sit directly in the collection folder\n${paths[1]}: updatedAt "tomorrow" is not a valid date\n`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

for (const collection of ['notes', 'announcements']) {
  for (const field of ['title', 'summary', 'author']) {
    for (const flagged of [true, false]) {
      test(`${collection}: ${field} plain non-strings ${flagged ? 'need quotes' : 'have accepted string look-alikes'}`, () => {
        const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
        try {
          mkdirSync(join(dir, collection));
          const nonStrings = [
            '~', 'null', 'Null', 'NULL', 'true', 'True', 'TRUE', 'false', 'False', 'FALSE',
            '2026', '-7', '+7', '1.5', '.5', '1.', '1e3', '-1.5E+3', '+.5e-2',
            '0xA0f', '0o17', '.inf', '.Inf', '.INF', '-.inf', '+.Inf', '-.INF',
            '.nan', '.NaN', '.NAN', '[Draft] intro', '{draft}',
          ];
          const values = flagged
            ? nonStrings.flatMap((value) => [value, `${value} # comment: ignored`])
            : [
              ...nonStrings.flatMap((value) => [`"${value}"`, `'${value}'`]),
              'Version 2', '2026 roadmap', 'true story', '1.2.3', '2026-10-31', 'yes', 'no',
              '|\n  true', '>\n  null', '|-\n  2026', '>+\n  1.5',
            ];
          const expected = [];
          for (const [index, value] of values.entries()) {
            const path = join(dir, collection, `entry-${String(index).padStart(3, '0')}.md`);
            const fields = { title: 'Title', summary: 'Summary', author: 'A' };
            fields[field] = value;
            writeFileSync(path, `---\n${Object.entries(fields).map(([key, text]) => `${key}: ${text}`).join('\n')}\nstatus: draft\n---\n`);
            if (flagged) expected.push(`${path}: ${field} is a plain value that YAML does not read as a string and needs quotes\n`);
          }
          const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
          assert.equal(result.status, flagged ? 1 : 0);
          assert.equal(result.stderr, '');
          assert.equal(result.stdout, expected.join(''));
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      });
    }
  }

  test(`${collection}: non-string, required and colon problems all report with existing precedence`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'check-content-'));
    try {
      mkdirSync(join(dir, collection, 'archive'), { recursive: true });
      const first = join(dir, collection, 'a.md');
      const second = join(dir, collection, 'b.mdx');
      const nested = join(dir, collection, 'archive', 'nested.md');
      writeFileSync(first, '---\ntitle: 2026\nsummary:\nauthor: {name: A}\n---\n');
      writeFileSync(second, '---\ntitle: [Draft] intro\nsummary: true\nauthor: null\n---\n');
      writeFileSync(nested, '---\ntitle: 2026\nsummary: true\nauthor: null\n---\n');
      const result = spawnSync(process.execPath, ['scripts/check-content.mjs', dir], { encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.equal(result.stderr, '');
      const nonString = 'is a plain value that YAML does not read as a string and needs quotes';
      assert.equal(result.stdout, [
        `${first}: title ${nonString}`,
        `${first}: summary is required`,
        `${first}: author is a plain value containing ": " and needs quotes`,
        `${nested}: article files must sit directly in the collection folder`,
        `${second}: title ${nonString}`,
        `${second}: summary ${nonString}`,
        `${second}: author ${nonString}`,
      ].join('\n') + '\n');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
