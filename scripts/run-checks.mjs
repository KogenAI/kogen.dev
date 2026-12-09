import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const checks = [
  'check-redirects',
  'check-providers',
  'check-agent-site',
  'check-images',
  'check-tweets',
  'check-mdx-imports',
  'check-internal-links',
  'check-social-titles',
  'check-content',
];

const results = await Promise.all(checks.map((name) => new Promise((resolve) => {
  const child = spawn(process.execPath, [fileURLToPath(new URL(`./${name}.mjs`, import.meta.url))], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const output = [];
  child.stdout.on('data', (chunk) => output.push(chunk));
  child.stderr.on('data', (chunk) => output.push(chunk));
  child.on('close', (code) => resolve({ name, code, output: Buffer.concat(output) }));
})));

for (const { name, code, output } of results) {
  if (code === 0) continue;
  process.stdout.write(`scripts/${name}.mjs\n`);
  process.stdout.write(output);
  if (output.length && output.at(-1) !== 10) process.stdout.write('\n');
  process.exitCode = 1;
}
