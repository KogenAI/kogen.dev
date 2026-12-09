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
    const slugs = new Map();
    try {
      const names = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && ['.md', '.mdx'].includes(extname(entry.name)))
        .map((entry) => entry.name)
        .sort();
      for (const name of names) {
        const slug = basename(name, extname(name));
        if (!slugs.has(slug)) slugs.set(slug, []);
        slugs.get(slug).push(join(dir, name));
      }
    } catch {
      // A missing or unreadable collection cannot contain a verified target.
    }
    slugCache.set(collection, slugs);
  }
  return slugCache.get(collection);
}

// Same front matter pattern as scripts/check-content.mjs; strip trailing comments before quotes.
function frontmatterValue(path, field) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return undefined;
  }
  const match = text.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match) return undefined;
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z_][\w-]*)[ \t]*:(.*)$/);
    if (!pair || pair[1] !== field) continue;
    let value = pair[2].trim();
    value = value.split(' #', 1)[0].trimEnd();
    const quoted = value.match(/^(["'])([\s\S]*)\1$/);
    if (quoted) value = quoted[2];
    return value === '' ? undefined : value;
  }
  return undefined;
}

function publishedDate(path) {
  return frontmatterValue(path, 'publishedAt')?.slice(0, 10);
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
  if (fromMatch) {
    for (const file of slugsIn(fromMatch[1]).get(fromMatch[2]) ?? []) {
      if (frontmatterValue(file, 'status') === 'published' && publishedDate(file) === from.split('/')[2]) {
        problems.push(`redirect source ${JSON.stringify(from)} is live in ${file}`);
      }
    }
  }
  if (toMatch) {
    const file = slugsIn(toMatch[1]).get(toMatch[2])?.[0];
    if (file === undefined) {
      problems.push(`redirect ${JSON.stringify(from)} -> ${JSON.stringify(to)}: target slug ${toMatch[2]} has no .md or .mdx file in ${join(contentDir, toMatch[1])}`);
    } else {
      const date = publishedDate(file);
      if (date === undefined) {
        problems.push(`redirect ${JSON.stringify(from)} | ${JSON.stringify(to)} | no publication date in ${file}`);
      } else if (date !== toMatch[0].split('/')[2]) {
        problems.push(`redirect ${JSON.stringify(from)} | ${JSON.stringify(to)} | date segment differs from publishedAt, expected ${date}`);
      }
    }
  }
  if (keys.has(to) && from !== to) {
    problems.push(`redirect ${JSON.stringify(from)} -> ${JSON.stringify(to)}: target ${JSON.stringify(to)} is itself redirected (chain)`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
