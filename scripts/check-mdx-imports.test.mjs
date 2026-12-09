import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'mdx-imports-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return {
    write(file, text) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), text);
    },
    run() {
      return spawnSync(process.execPath, ['scripts/check-mdx-imports.mjs', dir], { encoding: 'utf8' });
    },
    problem(file, source) {
      return `${join(dir, file)}: import ${source} does not point to an existing file\n`;
    },
  };
}

test('reports missing imports in collection, filename and statement order without probing extensions or directories', (t) => {
  const f = fixture(t);
  f.write('announcements/broken.mdx', `import data from '../shared/missing.json'
import './Panel'
import './folder'
`);
  f.write('announcements/Panel.astro', '<div />');
  f.write('announcements/folder/index.js', '');
  f.write('notes/z.mdx', `import * as chart from './missing.js'
import {
  rows,
} from "../missing-data.json"
import './missing.js'
import Tweet from 'astro-tweet'
`);
  f.write('notes/nested/a.mdx', `import Default, { named } from './missing.astro'`);
  f.write('notes/ignored.md', `import './ignored.js'`);
  const result = f.run();
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, [
    f.problem('notes/nested/a.mdx', './missing.astro'),
    f.problem('notes/z.mdx', './missing.js'),
    f.problem('notes/z.mdx', '../missing-data.json'),
    f.problem('notes/z.mdx', './missing.js'),
    f.problem('announcements/broken.mdx', '../shared/missing.json'),
    f.problem('announcements/broken.mdx', './Panel'),
    f.problem('announcements/broken.mdx', './folder'),
  ].join(''));
});

test('existing files, package imports and absent collections pass silently', (t) => {
  const f = fixture(t);
  let result = f.run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
  f.write('notes/Chart.astro', '<div />');
  f.write('shared/data.json', '{}');
  f.write('notes/good.mdx', `import Chart from './Chart.astro'
import data from '../shared/data.json'
import * as all from '../shared/data.json'
import ChartAgain, { named } from './Chart.astro'
import'./Chart.astro'
import Tweet from 'astro-tweet'
import 'some-package'
`);
  result = f.run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
});

test('fences, HTML and JSX comments and indented or unquoted imports are ignored, but following imports are checked', (t) => {
  const f = fixture(t);
  f.write('notes/examples.mdx', [
    '```mdx',
    "import Example from './fenced.astro'",
    '```',
    '~~~',
    "import Other from '../fenced.astro'",
    '~~~',
    '<!--',
    "import Old from './html.astro'",
    '-->',
    '{/*',
    "import Older from './jsx.astro'",
    '*/}',
    "<!-- import Hidden from './inline.astro' -->",
    "{/* import Hidden from './inline-jsx.astro' */}",
    " import Indented from './indented.astro'",
    'import Unquoted from ./unquoted.astro',
  ].join('\n'));
  const clean = f.run();
  assert.equal(clean.status, 0, clean.stderr);
  assert.equal(clean.stdout + clean.stderr, '');
  f.write('notes/after.mdx', [
    '````mdx',
    '```',
    "import StillFenced from './still-fenced.js'",
    '````',
    '<!-- comment -->',
    '{/* comment */}',
    "import Visible from './visible.js'",
  ].join('\n'));
  const broken = f.run();
  assert.equal(broken.status, 1, broken.stderr);
  assert.equal(broken.stderr, '');
  assert.equal(broken.stdout, f.problem('notes/after.mdx', './visible.js'));
});


test('comments after prose apostrophes are ignored and quoted paths may contain the other quote', (t) => {
  const f = fixture(t);
  f.write('notes/quotes.mdx', `Here's an example: <!-- the author's example
import Hidden from './hidden.js'
-->
import Missing from "./it's-missing.js"
`);
  const result = f.run();
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, f.problem('notes/quotes.mdx', "./it's-missing.js"));
});
