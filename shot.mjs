// Verdant Hollow's screenshots: four renders of the game's own code at
// 1280x720, saved as JPEG into the repo's screenshots/ (the first by name is
// the cover). Serves the built game/ directory on localhost, so the page
// loads exactly as the grader will serve it: no network, no file:// quirks.
// For the cover shot the mouse rests over a ripe tomato plot, so the
// watering can in hand is visible.
//
//   node shot.mjs
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const GAME = '/home/hatch/workspace/makefun/best-gardening-game-20261201-2200/game';
const SHOTS = '/home/hatch/workspace/makefun/best-gardening-game-20261201-2200/screenshots';
const PORT = 8322;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  const file = join(GAME, path === '/' ? 'index.html' : path);
  try {
    const body = readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const browser = await chromium.launch({ args: ['--no-sandbox', '--force-device-scale-factor=1'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (err) => console.error('page error:', String(err).slice(0, 300)));
page.on('console', (msg) => { if (msg.type() === 'error') console.error('console error:', msg.text().slice(0, 300)); });

const canvas = page.locator('#garden');

async function shot(query, file, quality, mouseCanvas) {
  await page.goto(`http://127.0.0.1:${PORT}/index.html${query}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas not found');
  if (mouseCanvas) {
    const scaleX = box.width / 1280;
    const scaleY = box.height / 720;
    await page.mouse.move(box.x + mouseCanvas.x * scaleX, box.y + mouseCanvas.y * scaleY);
    await page.waitForTimeout(300);
  }
  mkdirSync(SHOTS, { recursive: true });
  const target = join(SHOTS, file);
  await canvas.screenshot({ path: target, type: 'jpeg', quality });
  const bytes = statSync(target).size;
  console.log(`${file}: ${bytes} bytes (${(bytes / 1024).toFixed(0)} KiB)${bytes > 262144 ? '  *** OVER 256 KiB ***' : ''}`);
  return bytes;
}

// Plot 2 (a ripe tomato in the cover garden) sits in bed 1, third column,
// first row: canvas coords about x=830, y=190. Plot 13 (a ripe pumpkin in
// the harvest garden) is about x=560, y=470.
await shot('?shot=cover&seed=7', '1-cover.jpg', 88, { x: 830, y: 190 });
await shot('?shot=plant&seed=7', '2-planting.jpg', 88, { x: 300, y: 190 });
await shot('?shot=harvest&seed=7', '3-harvest.jpg', 88, { x: 560, y: 470 });
await shot('?shot=seasons&seed=7', '4-seasons.jpg', 88, null);

await browser.close();
server.close();
console.log('done');
