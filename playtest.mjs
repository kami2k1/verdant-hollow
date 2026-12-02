// Verdant Hollow play-test: load the live game (no ?shot), click through a
// real session — select seeds, plant, water, end the day, harvest — and fail
// loudly on any page error or console error.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const GAME = '/home/hatch/workspace/makefun/best-gardening-game-20261201-2200/game';
const PORT = 8323;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  try {
    res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' });
    res.end(readFileSync(join(GAME, path === '/' ? 'index.html' : path)));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({ args: ['--no-sandbox', '--force-device-scale-factor=1'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });

await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);
const canvas = page.locator('#garden');
const box = await canvas.boundingBox();
const toPage = (cx, cy) => ({ x: box.x + (cx / 1280) * box.width, y: box.y + (cy / 720) * box.height });

// Plot centers (canvas coords): bed 1 plots start near x=90..560, y=100..330.
const plot = (i) => {
  const bed = Math.floor(i / 6), within = i % 6;
  const bx = 16 + (bed % 2) * 474, by = 72 + Math.floor(bed / 2) * 302;
  const col = within % 3, row = Math.floor(within / 3);
  return { x: bx + 32 + col * 144 + 67, y: by + 32 + row * 131 + 60 };
};
async function clickAt(cx, cy) {
  const p = toPage(cx, cy);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(120);
}

// 1. Plant tomatoes in the first 3 plots of bed 1 (seed row 1 is selected by default? No —
//    default tool is can. Click the Tomato seed row first: sidebar row 1 center ~ (1112, 190).)
await clickAt(1112, 190); // select tomato seeds (tool -> hand)
await clickAt(plot(0).x, plot(0).y);
await clickAt(plot(1).x, plot(1).y);
await clickAt(plot(2).x, plot(2).y);
// 2. Water them: press 2, click the same plots.
await page.keyboard.press('2');
await clickAt(plot(0).x, plot(0).y);
await clickAt(plot(1).x, plot(1).y);
await clickAt(plot(2).x, plot(2).y);
// 3. End the day 3 times (watering again each morning so they grow).
for (let d = 0; d < 3; d++) {
  const endBtn = toPage(1122, 30); // End Day button center (1062..1182, 12..48)
  await page.mouse.click(endBtn.x, endBtn.y);
  await page.waitForTimeout(300);
  const hasReport = await page.evaluate(() => !!window.__verdant.state.dayReport);
  if (!hasReport) { console.error('no day report after End Day, day', await page.evaluate(() => window.__verdant.state.day)); process.exit(1); }
  // Dismiss the day report (Start the day button, canvas center ~ (640, 469)).
  await clickAt(640, 469);
  await page.keyboard.press('2');
  await clickAt(plot(0).x, plot(0).y);
  await clickAt(plot(1).x, plot(1).y);
  await clickAt(plot(2).x, plot(2).y);
}
// 4. Harvest with the hand (key 1).
await page.keyboard.press('1');
await clickAt(plot(0).x, plot(0).y);
await clickAt(plot(1).x, plot(1).y);
await clickAt(plot(2).x, plot(2).y);
// 5. Sell: click the Sell all button (sidebar, center ~ (1112, 537)).
await clickAt(1112, 537);

const state = await page.evaluate(() => {
  const s = window.__verdant.state;
  return { coins: s.coins, day: s.day, planted: s.stats.planted, watered: s.stats.watered, harvested: s.stats.harvested, earned: s.stats.earned, message: s.message };
});
console.log('final state:', JSON.stringify(state));
console.log('errors:', errors.length ? errors.join(' | ') : 'none');
await page.screenshot({ path: '/tmp/playtest.jpg', type: 'jpeg', quality: 85 });
await browser.close();
server.close();
if (errors.length) process.exit(1);
if (state.harvested < 3) { console.error('expected 3 harvested'); process.exit(1); }
if (state.earned <= 0) { console.error('expected coins earned from selling'); process.exit(1); }
console.log('PLAYTEST-OK');
