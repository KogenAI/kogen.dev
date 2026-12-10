import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const checks = [
  'check-redirects', 'check-providers', 'check-agent-site', 'check-images',
  'check-tweets', 'check-mdx-imports', 'check-internal-links',
  'check-social-titles', 'check-content',
];

function fixture(t, failures = []) {
  const dir = mkdtempSync(join(tmpdir(), 'run-checks-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const scripts = join(dir, 'scripts');
  const cwd = join(dir, 'caller');
  mkdirSync(scripts);
  mkdirSync(cwd);
  copyFileSync(new URL('./run-checks.mjs', import.meta.url), join(scripts, 'run-checks.mjs'));
  for (const name of checks) {
    writeFileSync(join(scripts, `${name}.mjs`), `
import assert from 'node:assert/strict';
import { writeFileSync, readdirSync, realpathSync } from 'node:fs';
import { setTimeout } from 'node:timers/promises';
assert.equal(realpathSync(process.cwd()), realpathSync(${JSON.stringify(cwd)}));
assert.equal(process.argv.length, 2);
writeFileSync(${JSON.stringify(`${name}.started`)}, '');
const deadline = Date.now() + 5000;
while (readdirSync('.').length !== 9) {
  if (Date.now() > deadline) throw new Error('Not all checks started concurrently');
  await setTimeout(10);
}
process.stdout.write(${JSON.stringify(`${name} stdout\n`)});
process.stderr.write(${JSON.stringify(`${name} stderr\n`)});
process.exitCode = ${failures.includes(name) ? 2 : 0};
`);
  }
  return {
    run: () => spawnSync(process.execPath, [join(scripts, 'run-checks.mjs')], {
      cwd, encoding: 'utf8', timeout: 10000,
    }),
    started: () => readdirSync(cwd).sort(),
  };
}

for (const failures of [[], ['check-redirects', 'check-content'], ['check-content']]) {
  test(`concurrent checks report ${failures.join(' and ') || 'no failures'}`, (t) => {
    const f = fixture(t, failures);
    const result = f.run();
    assert.equal(result.error, undefined);
    assert.equal(result.status, failures.length ? 1 : 0, result.stdout + result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(f.started(), checks.map((name) => `${name}.started`).sort());
    const blocks = result.stdout.split(/(?=scripts\/check-)/).filter(Boolean);
    assert.equal(blocks.length, failures.length);
    for (const [index, name] of failures.entries()) {
      const lines = blocks[index].trimEnd().split('\n');
      assert.equal(lines.shift(), `scripts/${name}.mjs`);
      assert.deepEqual(lines.sort(), [`${name} stdout`, `${name} stderr`].sort());
    }
  });
}
