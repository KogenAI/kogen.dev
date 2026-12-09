// Usage: node scripts/check-tweets.mjs [content-directory]
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const contentDir = process.argv[2] ?? 'src/content';
const problems = [];

const importPattern = /^[ \t]*import\s+Tweet\s+from\s*(["'])astro-tweet\1/m;
// A <Tweet ...> opening tag; quoted values and {expressions} may contain ">".
const tagPattern = /<Tweet(?=[\s/>])((?:"[^"]*"|'[^']*'|\{[^}]*\}|[^>"'{])*)>/g;
const idPattern = /(?:^|\s)id\s*=\s*(?:"([^"]*)"|'([^']*)'|(\{[^}]*\}|[^\s>]+))|"[^"]*"|'[^']*'|\{[^}]*\}/g;

function contentFiles(dir) {
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...contentFiles(path));
    else if (entry.isFile() && extname(entry.name) === '.mdx') files.push(path);
  }
  return files;
}

for (const collection of ['notes', 'announcements']) {
  for (const file of contentFiles(join(contentDir, collection)).sort()) {
    const text = readFileSync(file, 'utf8');
    const tags = [...text.matchAll(tagPattern)];
    if (tags.length === 0) continue;
    if (!importPattern.test(text)) {
      problems.push(`${file}: Tweet import is missing (expected: import Tweet from 'astro-tweet')`);
    }
    for (const tag of tags) {
      const match = [...tag[1].matchAll(idPattern)].find((part) => part[1] !== undefined || part[2] !== undefined || part[3] !== undefined);
      if (!match) {
        problems.push(`${file}: Tweet element has no id attribute`);
        continue;
      }
      const quoted = match[1] ?? match[2];
      if (quoted === undefined) {
        problems.push(`${file}: Tweet id ${match[3]} must be a quoted string of digits`);
      } else if (!/^\d+$/.test(quoted)) {
        problems.push(`${file}: Tweet id "${quoted}" must be a quoted string of digits`);
      }
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
