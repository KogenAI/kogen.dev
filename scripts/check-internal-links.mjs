// Usage: node scripts/check-internal-links.mjs [content-directory]
import { readFileSync, readdirSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

const contentDir = process.argv[2] ?? 'src/content';
const articles = [];
const dates = new Map();

for (const collection of ['notes', 'announcements']) {
  const dir = join(contentDir, collection);
  const entries = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && ['.md', '.mdx'].includes(extname(entry.name)))
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const path = join(dir, entry.name);
    const text = readFileSync(path, 'utf8');
    articles.push({ path, text });
    const frontmatter = text.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
    const published = frontmatter?.[1].match(/^publishedAt[ \t]*:(.*)$/m);
    let value = published?.[1].trim().split(' #', 1)[0].trimEnd() ?? '';
    const quoted = value.match(/^(["'])([\s\S]*)\1$/);
    if (quoted) value = quoted[2];
    const key = `${collection}/${basename(entry.name, extname(entry.name))}`;
    if (!dates.has(key)) dates.set(key, new Set());
    if (value) dates.get(key).add(value.slice(0, 10));
  }
}

let broken = false;
for (const { path, text } of articles) {
  // Inline Markdown links only, not images, reference definitions or HTML hrefs.
  const links = /(?<!!)\[(?:\\.|[^\]\\])*\]\(\s*(<[^>\n]+>|[^\s)]+)(?:\s+["'][^\n]*?["'])?\s*\)/g;
  for (const match of text.matchAll(links)) {
    const target = match[1].startsWith('<') ? match[1].slice(1, -1) : match[1];
    const article = target.match(/^\/(notes|announcements)\/(\d{4}-\d{2}-\d{2})\/([^/?#]+)\/?(?:[?#].*)?$/);
    if (!article) continue;
    const [, collection, date, slug] = article;
    if (!dates.get(`${collection}/${slug}`)?.has(date)) {
      console.log(`${path}: broken internal link ${target}`);
      broken = true;
    }
  }
}
if (broken) process.exit(1);
