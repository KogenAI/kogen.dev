// Usage: node scripts/check-content.mjs [content-directory]
// Mirrors src/content.config.ts: reports invalid article front matter and
// nested articles and .md/.mdx files sharing one base name in a collection.
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, extname, join, relative } from 'node:path';

const contentDir = process.argv[2] ?? 'src/content';
const problems = [];

function contentFiles(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true, recursive: true })
      .filter((entry) => entry.isFile() && ['.md', '.mdx'].includes(extname(entry.name)))
      .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
      .sort();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function frontmatter(text) {
  const match = text.match(/^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  const fields = {};
  const plainColon = new Set();
  const nonString = new Set();
  const seen = new Set();
  const duplicates = new Set();
  if (!match) return { fields, plainColon, nonString, duplicates };
  for (const line of match[1].split(/\r?\n/)) {
    const key = line.match(/^([A-Za-z_][\w-]*)[ \t]*:/)?.[1]
      ?? line.match(/^([^\s#:'"\[\]{}][^:]*?)[ \t]*:(?:[ \t]|$)/)?.[1];
    if (key) {
      if (seen.has(key)) duplicates.add(key);
      seen.add(key);
    }
    const pair = line.match(/^([A-Za-z_][\w-]*)[ \t]*:(.*)$/);
    if (!pair) continue;
    let value = pair[2].trim();
    if (!/^["']/.test(value)) value = value.split(' #', 1)[0].trimEnd();
    const quoted = value.match(/^(["'])([\s\S]*)\1$/);
    plainColon.delete(pair[1]);
    nonString.delete(pair[1]);
    if (!/^["'|>]/.test(value) && (
      /^(?:~|null|Null|NULL|true|True|TRUE|false|False|FALSE)$/.test(value)
      || /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/.test(value)
      || /^(?:0x[0-9a-fA-F]+|0o[0-7]+)$/.test(value)
      || /^(?:[+-]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/.test(value)
      || /^[\[{]/.test(value)
    )) nonString.add(pair[1]);
    if (quoted) value = quoted[2];
    else if (!/^["'|>]/.test(value) && value.includes(': ')) plainColon.add(pair[1]);
    fields[pair[1]] = value;
  }
  return { fields, plainColon, nonString, duplicates };
}

for (const collection of ['notes', 'announcements']) {
  const dir = join(contentDir, collection);
  const files = contentFiles(dir);
  const bySlug = new Map();

  for (const name of files) {
    const path = join(dir, name);
    const { fields, plainColon, nonString, duplicates } = frontmatter(readFileSync(path, 'utf8'));
    const updated = fields.updatedAt ? new Date(fields.updatedAt) : undefined;
    if (dirname(name) !== '.') {
      problems.push(`${path}: article files must sit directly in the collection folder`);
      if (updated && Number.isNaN(updated.getTime())) {
        problems.push(`${path}: updatedAt "${fields.updatedAt}" is not a valid date`);
      }
      continue;
    }
    for (const key of duplicates) {
      problems.push(`${path}: ${key} is duplicated in the front matter`);
    }
    const slug = basename(name, extname(name));
    bySlug.set(slug, [...(bySlug.get(slug) ?? []), name]);

    for (const field of ['title', 'summary', 'author']) {
      if (!fields[field]?.trim()) problems.push(`${path}: ${field} is required`);
      else if (plainColon.has(field)) problems.push(`${path}: ${field} is a plain value containing ": " and needs quotes`);
      else if (nonString.has(field)) problems.push(`${path}: ${field} is a plain value that YAML does not read as a string and needs quotes`);
    }
    const status = fields.status ?? 'draft';
    if (status !== 'draft' && status !== 'published') {
      problems.push(`${path}: status "${status}" must be draft or published`);
    }

    const published = fields.publishedAt !== undefined ? new Date(fields.publishedAt) : undefined;
    if (!fields.publishedAt) {
      if (status === 'published') problems.push(`${path}: published entry has no publishedAt`);
    }
    if (fields.publishedAt !== undefined && (fields.publishedAt !== '' || status !== 'published') && Number.isNaN(published.getTime())) {
      problems.push(`${path}: publishedAt "${fields.publishedAt}" is not a valid date`);
    }

    if (updated) {
      if (Number.isNaN(updated.getTime())) {
        problems.push(`${path}: updatedAt "${fields.updatedAt}" is not a valid date`);
      } else if (published && !Number.isNaN(published.getTime()) && updated < published) {
        problems.push(`${path}: updatedAt ${fields.updatedAt} precedes publishedAt ${fields.publishedAt}`);
      }
    }
  }

  for (const [slug, names] of bySlug) {
    if (names.length > 1) {
      problems.push(`${join(dir, slug)}: slug "${slug}" in ${collection} is used by both ${names.join(' and ')}`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
