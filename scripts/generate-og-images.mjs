import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import sharp from 'sharp';
import { site } from '../src/site.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
const blogDirectory = path.join(root, 'src', 'content', 'blog');
const outputDirectory = path.join(root, 'public', 'og', 'blog');
const fontFamily = process.env.OG_FONT_FAMILY || 'Microsoft YaHei, Noto Sans CJK SC, PingFang SC, sans-serif';

const escapeXml = (value) => String(value).replace(/[<>&"']/g, (character) => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
})[character]);

function characterWidth(character) {
  return /[\u0000-\u00ff]/.test(character) ? 0.56 : 1;
}

function wrapTitle(title, maxWidth = 11.5, maxLines = 4) {
  const lines = [];
  let line = '';
  let width = 0;
  let truncated = false;
  for (const character of title.trim()) {
    const nextWidth = characterWidth(character);
    if (width + nextWidth > maxWidth) {
      if (lines.length === maxLines - 1) {
        truncated = true;
        break;
      }
      lines.push(line);
      line = character;
      width = nextWidth;
    } else {
      line += character;
      width += nextWidth;
    }
  }
  if (line && !truncated) lines.push(line);
  if (truncated && lines.length) lines[lines.length - 1] = `${lines[lines.length - 1].slice(0, -1)}…`;
  return lines.length ? lines : [site.name];
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' }).format(date);
}

function coverMime(filename) {
  const extension = path.extname(filename).toLowerCase();
  return ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[extension] || 'image/png';
}

function svgCard({ title, date, tags, cover }) {
  const lines = wrapTitle(title);
  const titleMarkup = lines.map((line, index) => (
    `<text x="70" y="${238 + index * 70}" class="title">${escapeXml(line)}</text>`
  )).join('');
  const coverMarkup = cover
    ? `<image href="data:${cover.mime};base64,${cover.data}" x="808" y="55" width="332" height="520" preserveAspectRatio="xMidYMid slice" clip-path="url(#cover-clip)"/>`
    : `<rect x="808" y="55" width="332" height="520" rx="28" fill="#7c4a2d"/>
       <circle cx="974" cy="255" r="102" fill="none" stroke="#d8c3a5" stroke-width="34"/>
       <circle cx="974" cy="255" r="34" fill="#c07a45"/>
       <path d="M850 500 1100 125" stroke="#ffffff" stroke-width="3"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f3ece2"/>
      </linearGradient>
      <clipPath id="cover-clip"><rect x="808" y="55" width="332" height="520" rx="28"/></clipPath>
      <style>
        .title { font-family: ${escapeXml(fontFamily)}; font-size: 54px; font-weight: 600; fill: #2a211a; }
        .sans { font-family: ${escapeXml(fontFamily)}; font-size: 25px; fill: #7c4a2d; }
        .small { font-family: ${escapeXml(fontFamily)}; font-size: 22px; fill: #6e6156; letter-spacing: 1px; }
      </style>
    </defs>
    <rect width="1200" height="630" fill="url(#paper)"/>
    <rect x="28" y="28" width="1144" height="574" rx="20" fill="none" stroke="#e9e0d5" stroke-width="2"/>
    <circle cx="1120" cy="26" r="104" fill="#a85b28" opacity=".14"/>
    <rect x="70" y="70" width="12" height="34" rx="6" fill="#a85b28"/>
    <text x="100" y="98" class="sans" font-weight="600">${escapeXml(site.name)}</text>
    <text x="70" y="158" class="small">${escapeXml(tags || 'WRITING · TECHNOLOGY · LIFE')}</text>
    ${titleMarkup}
    <line x1="70" y1="526" x2="730" y2="526" stroke="#e9e0d5" stroke-width="2"/>
    <text x="70" y="568" class="small">${escapeXml(date)}</text>
    ${coverMarkup}
  </svg>`;
}

async function renderCard(options, outputPath) {
  const svg = svgCard(options);
  await mkdir(path.dirname(outputPath), { recursive: true });
  const info = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(outputPath);
  if (info.width !== 1200 || info.height !== 630) {
    throw new Error(`Unexpected OG dimensions for ${outputPath}: ${info.width}×${info.height}`);
  }
}

const entries = await readdir(blogDirectory, { recursive: true, withFileTypes: true });
const articles = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.md'));
let generated = 0;

for (const entry of articles) {
  const filename = path.join(entry.parentPath, entry.name);
  const { data } = matter(await readFile(filename, 'utf8'));
  if (data.draft) continue;
  const relative = path.relative(blogDirectory, filename).replaceAll('\\', '/');
  const id = relative.replace(/\.md$/, '');
  let cover = null;
  if (data.cover) {
    const coverPath = path.resolve(path.dirname(filename), String(data.cover));
    cover = { data: (await readFile(coverPath)).toString('base64'), mime: coverMime(coverPath) };
  }
  await renderCard({
    title: data.title || id,
    date: formatDate(data.date),
    tags: Array.isArray(data.tags) ? data.tags.slice(0, 2).join(' / ') : '',
    cover,
  }, path.join(outputDirectory, `${id}.png`));
  generated += 1;
}

await renderCard({
  title: site.name,
  date: site.author,
  tags: 'WRITING · TECHNOLOGY · LIFE',
  cover: null,
}, path.join(root, 'public', 'og-default.png'));

console.log(`Generated ${generated} article Open Graph images and the default sharing card.`);
