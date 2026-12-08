// Usage: node scripts/check-redirects.mjs [redirects.json] [content-directory]
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, basename } from 'node:path';

const redirectsPath = process.argv[2] ?? 'lib/article-redirects.json';
const contentDir = process.argv[3] ?? 'src/content';
const problems = [];

const pathPattern = /^\/(notes|announcements)\/\d{4}-\d{2}-\d{2}\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/;

let redirects = {};
try {
  const data = JSON.parse(readFileSync(redirectsPath, 'utf8'));
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    problems.push(`${redirectsPath}: not a JSON object of redirects`);
  } else {
    redirects = data;
  }
} catch (error) {
  problems.push(`cannot read ${redirectsPath}: ${error.message}`);
}

const slugCache = new Map();
function slugsIn(collection) {
  if (!slugCache.has(collection)) {
    const dir = join(contentDir, collection);
    let slugs = new Set();
    try {
      slugs = new Set(
        readdirSync(dir, { withFileTypes: true })
          .filter((entry) => entry.isFile() && ['.md', '.mdx'].includes(extname(entry.name)))
          .map((entry) => basename(entry.name, extname(entry.name))),
      );
    } catch {
      // A missing or unreadable collection cannot contain a verified target.
    }
    slugCache.set(collection, slugs);
  }
  return slugCache.get(collection);
}

const keys = new Set(Object.keys(redirects));
for (const [from, to] of Object.entries(redirects)) {
  const fromMatch = pathPattern.exec(from);
  const toMatch = typeof to === 'string' ? pathPattern.exec(to) : null;
  if (!fromMatch) problems.push(`redirect source ${JSON.stringify(from)} is not of the form /notes|announcements/YYYY-MM-DD/slug/`);
  if (!toMatch) problems.push(`redirect target ${JSON.stringify(to)} (from ${JSON.stringify(from)}) is not of the form /notes|announcements/YYYY-MM-DD/slug/`);
  if (from === to) problems.push(`redirect ${JSON.stringify(from)} maps to itself`);
  if (fromMatch && toMatch && fromMatch[1] !== toMatch[1]) {
    problems.push(`redirect ${JSON.stringify(from)} -> ${JSON.stringify(to)} changes collection from ${fromMatch[1]} to ${toMatch[1]}`);
  }
  if (toMatch && !slugsIn(toMatch[1]).has(toMatch[2])) {
    problems.push(`redirect ${JSON.stringify(from)} -> ${JSON.stringify(to)}: target slug ${toMatch[2]} has no .md or .mdx file in ${join(contentDir, toMatch[1])}`);
  }
  if (keys.has(to) && from !== to) {
    problems.push(`redirect ${JSON.stringify(from)} -> ${JSON.stringify(to)}: target ${JSON.stringify(to)} is itself redirected (chain)`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
