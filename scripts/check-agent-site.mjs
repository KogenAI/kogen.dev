// Usage: node scripts/check-agent-site.mjs [agent-site.json]
import { readFileSync } from 'node:fs';

const path = process.argv[2] ?? 'agent-site.json';
const problems = [];

let config = null;
try {
  config = JSON.parse(readFileSync(path, 'utf8'));
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    config = null;
    problems.push(`${path}: must contain a JSON object`);
  }
} catch (error) {
  problems.push(`cannot read ${path}: ${error.message}`);
}

if (config) {
  const origin = config.origin;
  let validOrigin = typeof origin === 'string' && !origin.endsWith('/');
  if (validOrigin) {
    try {
      validOrigin = new URL(origin).protocol === 'https:';
    } catch {
      validOrigin = false;
    }
  }
  if (!validOrigin) problems.push(`${path}: "origin" must be an absolute https URL with no trailing slash`);
  for (const field of ['name', 'description', 'whenToUse']) {
    if (typeof config[field] !== 'string' || config[field].trim() === '') {
      problems.push(`${path}: "${field}" is missing or blank`);
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.log(problem.replace(/\s*\n\s*/g, ' '));
  process.exit(1);
}
