import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
if (!existsSync(dist)) throw new Error('dist/ does not exist. Run npm run build first.');

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(target));
    else if (entry.name.endsWith('.html')) files.push(target);
  }
  return files;
}

const pages = await htmlFiles(dist);
const sources = new Map(await Promise.all(pages.map(async (file) => [file, await readFile(file, 'utf8')])));
const ids = new Map([...sources].map(([file, html]) => [file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]))]));
const errors = [];
let checked = 0;

function resolveReference(reference, currentFile) {
  if (!reference || /^(?:[a-z]+:|\/\/)/i.test(reference)) return null;
  const [withoutHash, hash = ''] = reference.split('#');
  const pathname = decodeURIComponent(new URL(withoutHash || '/', 'https://build.local').pathname);
  let target = reference.startsWith('#') ? currentFile : path.join(dist, pathname);
  if (pathname.endsWith('/') && !reference.startsWith('#')) target = path.join(target, 'index.html');
  return { target, hash };
}

function check(reference, currentFile) {
  const resolved = resolveReference(reference, currentFile);
  if (!resolved) return;
  checked += 1;
  if (!existsSync(resolved.target)) {
    errors.push(`${path.relative(dist, currentFile)} → missing ${reference}`);
    return;
  }
  if (resolved.hash && resolved.target.endsWith('.html') && !ids.get(resolved.target)?.has(resolved.hash)) {
    errors.push(`${path.relative(dist, currentFile)} → missing anchor ${reference}`);
  }
}

for (const [file, html] of sources) {
  for (const match of html.matchAll(/<(?:a|link|img|script)\b[^>]*>/g)) {
    const tag = match[0];
    const reference = tag.match(/\s(?:href|src)="([^"]+)"/)?.[1];
    if (reference) check(reference, file);
    const srcset = tag.match(/\ssrcset="([^"]+)"/)?.[1];
    if (srcset) {
      for (const candidate of srcset.split(',')) check(candidate.trim().split(/\s+/)[0], file);
    }
  }
  for (const match of html.matchAll(/<a\b[^>]*href="(#[^"]+)"/g)) check(match[1], file);
}

if (errors.length) {
  console.error(`Static validation failed with ${errors.length} broken reference(s):\n${errors.join('\n')}`);
  process.exit(1);
}
console.log(`Static validation passed: ${pages.length} HTML pages, ${checked} local references, no missing files or anchors.`);
