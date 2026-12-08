// Usage: node scripts/check-social-titles.mjs [content-directory]
// Mirrors wrapTitle in src/lib/social-card.ts: fails on titles needing a fourth line.
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';

const contentDir = process.argv[2] ?? 'src/content';
const target = 21;
const maxLines = 3;
const problems = [];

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

function frontmatterTitle(text) {
  const match = text.match(/^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match) return undefined;
  const line = match[1].split(/\r?\n/).find((entry) => /^title[ \t]*:/.test(entry));
  if (line === undefined) return undefined;
  let value = line.replace(/^title[ \t]*:/, '').trim();
  const quoted = value.match(/^(["'])([\s\S]*)\1$/);
  if (quoted) value = quoted[2];
  return value;
}

function needsFourthLine(title) {
  const lines = [];
  for (const word of title.split(/\s+/).filter(Boolean)) {
    const current = lines.at(-1);
    if (current === undefined || current.length + word.length + 1 > target) {
      if (lines.length >= maxLines) return true;
      lines.push(word);
    } else {
      lines[lines.length - 1] = `${current} ${word}`;
    }
  }
  return false;
}

for (const collection of ['notes', 'announcements']) {
  for (const file of contentFiles(join(contentDir, collection)).sort()) {
    const title = frontmatterTitle(readFileSync(file, 'utf8'));
    if (title && needsFourthLine(title)) {
      problems.push(`${file}: title needs more than ${maxLines} social card lines at ${target} characters: ${title}`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
