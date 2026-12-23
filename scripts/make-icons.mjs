// Renders Bell's app icons with Chromium and writes PNG files into public/icons/.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const outDir = fileURLToPath(new URL('../public/icons/', import.meta.url));
await mkdir(outDir, { recursive: true });

const bell = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" fill="#ffffff"/>
  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
  <circle cx="12" cy="11.2" r="2.1" fill="#1d4ed8" stroke="none"/>
</svg>`;

function page(iconSize, glyphPercent, rounded) {
  const glyph = Math.round(iconSize * (glyphPercent / 100));
  return `<!doctype html><html><head><style>
    html, body { margin: 0; width: ${iconSize}px; height: ${iconSize}px; background: transparent; }
    .icon { width: ${iconSize}px; height: ${iconSize}px; display: grid; place-items: center;
      background: linear-gradient(145deg, #2458e6 0%, #1d4ed8 45%, #3b2fb3 100%);
      border-radius: ${rounded ? Math.round(iconSize * 0.22) : 0}px; position: relative; overflow: hidden; }
    .icon::before { content: ""; position: absolute; width: ${Math.round(iconSize * 0.9)}px; height: ${Math.round(iconSize * 0.9)}px;
      border-radius: 50%; background: rgba(255, 196, 107, 0.22); top: ${-Math.round(iconSize * 0.35)}px; right: ${-Math.round(iconSize * 0.3)}px; }
    svg { width: ${glyph}px; height: ${glyph}px; position: relative; transform: rotate(-10deg); filter: drop-shadow(0 ${Math.round(iconSize * 0.02)}px ${Math.round(iconSize * 0.03)}px rgba(0,0,0,.28)); }
  </style></head><body><div class="icon">${bell}</div></body></html>`;
}

const browser = await chromium.launch();
const jobs = [
  { name: 'icon-192.png', size: 192, glyph: 60, rounded: true },
  { name: 'icon-512.png', size: 512, glyph: 60, rounded: true },
  { name: 'icon-maskable-512.png', size: 512, glyph: 52, rounded: false },
];
for (const job of jobs) {
  const context = await browser.newContext({ viewport: { width: job.size, height: job.size }, deviceScaleFactor: 1 });
  const p = await context.newPage();
  await p.setContent(page(job.size, job.glyph, job.rounded));
  await p.screenshot({ path: `${outDir}${job.name}`, omitBackground: false, clip: { x: 0, y: 0, width: job.size, height: job.size } });
  await context.close();
  console.log(`wrote public/icons/${job.name}`);
}
await browser.close();
