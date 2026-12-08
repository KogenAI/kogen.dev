// Usage: node scripts/check-images.mjs [content-directory] [public-directory]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const contentDir = process.argv[2] ?? 'src/content';
const publicDir = process.argv[3] ?? 'public';
const problems = [];

const ext = '(?:png|gif|svg|jpe?g|webp)';
const patterns = [
  // Markdown image: ![alt](/path.ext) with an optional title after the path.
  new RegExp(String.raw`!\[[^\]]*\]\(\s*(\/[^\s)"'<>]*?\.${ext})(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)`, 'gi'),
  // img tag: <img ... src="/path.ext" ...> with double or single quotes.
  new RegExp(String.raw`<img\b[^>]*?\ssrc\s*=\s*(["'])(\/[^"'<>]*?\.${ext})\1`, 'gi'),
];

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
    else if (entry.isFile() && ['.md', '.mdx'].includes(extname(entry.name))) files.push(path);
  }
  return files;
}

for (const collection of ['notes', 'announcements']) {
  for (const file of contentFiles(join(contentDir, collection)).sort()) {
    const text = readFileSync(file, 'utf8');
    for (const [index, pattern] of patterns.entries()) {
      for (const match of text.matchAll(pattern)) {
        const path = match[index === 0 ? 1 : 2];
        if (!existsSync(join(publicDir, path))) {
          problems.push(`${file}: image ${path} is missing from ${publicDir}`);
        }
      }
    }
  }
}

// Public files the site code reads on every build (social-card.ts, Base.astro).
const fixedFiles = ['brand/kogen-kit-black.svg', 'brand/kogen-wordmark-black.svg', 'favicon.svg', 'og.png'];
for (const path of fixedFiles) {
  if (!existsSync(join(publicDir, path))) {
    problems.push(`fixed file ${path} is missing from ${publicDir}`);
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
