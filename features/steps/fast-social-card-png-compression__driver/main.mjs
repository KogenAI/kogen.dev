// Driver for the fast-social-card-png-compression acceptance steps.
// Usage: node main.mjs <path of a social card module>; run it with the repository root as working directory.
// Reads one JSON object {title,label,date?} on stdin, calls the module's socialCard and prints one JSON object:
// {ok:true,png:<base64>,raw:{width,height,channels,sha256}} or {ok:false,message}.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import sharp from 'sharp';

const modulePath = process.argv[2];
const input = JSON.parse(readFileSync(0, 'utf8'));
const { socialCard } = await import(pathToFileURL(resolve(modulePath)).href);

let out;
try {
  const png = await socialCard(input);
  let raw = null;
  try {
    const decoded = await sharp(png).raw().toBuffer({ resolveWithObject: true });
    raw = {
      width: decoded.info.width,
      height: decoded.info.height,
      channels: decoded.info.channels,
      sha256: createHash('sha256').update(decoded.data).digest('hex'),
    };
  } catch (error) {
    raw = { error: String(error && error.message) };
  }
  out = { ok: true, png: Buffer.from(png).toString('base64'), raw };
} catch (error) {
  out = { ok: false, message: String(error && error.message) };
}
process.stdout.write(JSON.stringify(out));
