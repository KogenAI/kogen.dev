// Usage: node scripts/check-mdx-imports.mjs [content-directory]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';

const contentDir = process.argv[2] ?? 'src/content';
const problems = [];

function contentFiles(dir) {
  let entries;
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

// Blank examples and comments without moving the remaining text between lines.
function importText(text) {
  let fence;
  let commentEnd;
  return text.split('\n').map((line) => {
    if (!commentEnd) {
      const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (fence) {
        if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
        return '';
      }
      if (marker) {
        fence = marker[1];
        return '';
      }
    }
    let result = '';
    for (let i = 0; i < line.length;) {
      if (commentEnd) {
        const end = line.indexOf(commentEnd, i);
        if (end === -1) return result;
        result += ' '.repeat(end + commentEnd.length - i);
        i = end + commentEnd.length;
        commentEnd = undefined;
      } else if (line.startsWith('<!--', i) || line.startsWith('{/*', i)) {
        commentEnd = line.startsWith('<!--', i) ? '-->' : '*/}';
        const length = commentEnd === '-->' ? 4 : 3;
        result += ' '.repeat(length);
        i += length;
      } else if ((line[i] === '"' || line[i] === "'") && /^import\b/.test(line) && line.indexOf(line[i], i + 1) !== -1) {
        const quote = line[i];
        result += line[i++];
        while (i < line.length) {
          const char = line[i++];
          result += char;
          if (char === '\\' && i < line.length) result += line[i++];
          else if (char === quote) break;
        }
      } else {
        result += line[i++];
      }
    }
    return result;
  }).join('\n');
}

const identifier = String.raw`[$\p{ID_Start}][$\p{ID_Continue}]*`;
const bindings = String.raw`(?:\*\s+as\s+${identifier}|\{[^}]*\})`;
const clause = String.raw`(?:${identifier}(?:\s*,\s*${bindings})?|${bindings})`;
const importPattern = new RegExp(String.raw`^import\b\s*(?:${clause}\s+from\s*)?(?:"([^"\r\n]+)"|'([^'\r\n]+)')`, 'gmu');

for (const collection of ['notes', 'announcements']) {
  for (const file of contentFiles(join(contentDir, collection)).sort()) {
    const text = importText(readFileSync(file, 'utf8'));
    for (const match of text.matchAll(importPattern)) {
      const source = match[1] ?? match[2];
      if (!source.startsWith('./') && !source.startsWith('../')) continue;
      let exists;
      try {
        exists = statSync(resolve(dirname(file), source)).isFile();
      } catch (error) {
        if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
        exists = false;
      }
      if (!exists) problems.push(`${file}: import ${source} does not point to an existing file`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  process.exit(1);
}
