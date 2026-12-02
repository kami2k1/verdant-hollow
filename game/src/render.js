// Verdant Hollow — every pixel the player sees, drawn on one 2D canvas.
// The layout is computed from constants here and shared with input.js, so a
// click always lands on the plot or button the player sees.

import {
  CANVAS_W, CANVAS_H, BEDS, PLOTS_PER_BED, CROPS, SEASONS, DAYS_PER_SEASON,
  STAGE_NAMES, TOOLS,
} from './config.js';
import { cropById, seasonOf, seasonDayOf, plotStage, isReady } from './world.js';

// ---- layout ----

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: CANVAS_W, h: 60 },
  garden: { x: 16, y: 72, w: 928, h: 584 },
  sidebar: { x: 960, y: 72, w: 304, h: 584 },
  bottomBar: { x: 0, y: 664, w: CANVAS_W, h: 56 },
};

export function bedRect(bedIndex) {
  const g = LAYOUT.garden;
  const cols = 2;
  const gap = 20;
  const bw = (g.w - gap) / cols;
  const bh = (g.h - gap) / 2;
  const col = bedIndex % cols;
  const row = Math.floor(bedIndex / cols);
  return { x: g.x + col * (bw + gap), y: g.y + row * (bh + gap), w: bw, h: bh };
}

export function plotRect(plotIndex) {
  const bed = Math.floor(plotIndex / PLOTS_PER_BED);
  const within = plotIndex % PLOTS_PER_BED;
  const b = bedRect(bed);
  const pad = 16;
  const gap = 10;
  const cols = 3;
  const rows = 2;
  const pw = (b.w - pad * 2 - gap * (cols - 1)) / cols;
  const ph = (b.h - pad * 2 - gap * (rows - 1)) / rows;
  const col = within % cols;
  const row = Math.floor(within / cols);
  return {
    x: b.x + pad + col * (pw + gap),
    y: b.y + pad + row * (ph + gap),
    w: pw, h: ph,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

// Sidebar controls, in draw order; input.js reuses these rects.
export function uiRects(state) {
  const s = LAYOUT.sidebar;
  const rects = { tools: {}, seeds: {}, sell: null, endDay: null, mute: null };
  const tx = s.x + 12;
  // Tool buttons: three across the top of the sidebar.
  const tw = (s.w - 24 - 16) / 3;
  TOOLS.forEach((tool, i) => {
    rects.tools[tool.id] = { x: tx + i * (tw + 8), y: s.y + 34, w: tw, h: 52 };
  });
  // Seed rows: one per crop.
  let y = s.y + 112;
  for (const crop of CROPS) {
    rects.seeds[crop.id] = { x: tx, y, w: s.w - 24, h: 40 };
    y += 46;
  }
  // Basket + sell button.
  rects.sell = { x: tx, y: s.y + 112 + CROPS.length * 46 + 58, w: s.w - 24, h: 38 };
  // Top bar buttons.
  rects.endDay = { x: CANVAS_W - 218, y: 12, w: 120, h: 36 };
  rects.mute = { x: CANVAS_W - 86, y: 12, w: 62, h: 36 };
  return rects;
}

// ---- helpers ----

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the garden ----

function drawSoil(ctx, r, moisture) {
  const wet = moisture / 100;
  const base = Math.round(122 - wet * 52);
  const g = Math.round(86 - wet * 30);
  const b = Math.round(52 - wet * 14);
  ctx.fillStyle = `rgb(${base},${g},${b})`;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  // Moisture bar along the bottom.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, r.x + 8, r.y + r.h - 12, r.w - 16, 6, 3);
  ctx.fill();
  ctx.fillStyle = wet > 0.3 ? '#4aa3df' : '#c9a35a';
  roundRect(ctx, r.x + 8, r.y + r.h - 12, (r.w - 16) * wet, 6, 3);
  ctx.fill();
}

function drawCrop(ctx, r, crop, stage) {
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 20;
  const c = crop.colors;
  if (stage === 0) {
    // Seeds: three dots in a row.
    ctx.fillStyle = '#f5e6c8';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = c.sprout;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 14);
    ctx.stroke();
    leaf(ctx, cx, base - 14, 16, -0.7, c.sprout);
    leaf(ctx, cx, base - 14, 16, 0.7, c.sprout);
    return;
  }
  // Stages 2-4 share a plant body whose size and fruit grow with the stage.
  const tall = crop.id === 'sunflower' || crop.id === 'corn';
  const h = stage === 2 ? (tall ? 42 : 26) : stage === 3 ? (tall ? 62 : 40) : (tall ? 78 : 52);
  const stemColor = c.mid;
  ctx.strokeStyle = stemColor;
  ctx.lineWidth = stage === 4 ? 5 : 4;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.lineTo(cx, base - h);
  ctx.stroke();
  const leafCount = stage === 2 ? 2 : stage === 3 ? 4 : 5;
  for (let i = 0; i < leafCount; i++) {
    const a = (i % 2 === 0 ? -0.9 : 0.9) + (i > 1 ? (i % 2 === 0 ? -0.3 : 0.3) : 0);
    leaf(ctx, cx, base - (h * (0.35 + 0.15 * i)) / 1.2, 20 + stage * 3, a, c.mid);
  }
  if (stage >= 3) drawFruit(ctx, crop, cx, base - h, stage);
}

function drawFruit(ctx, crop, cx, topY, stage) {
  const ripe = stage === 4;
  const c = crop.colors;
  const s = ripe ? 1 : 0.6; // unripe fruit is smaller and paler
  if (crop.id === 'tomato') {
    for (const [dx, dy] of [[-14, 8], [12, 4], [0, 16]]) {
      ellipse(ctx, cx + dx, topY + dy, 9 * s, 8 * s, ripe ? c.fruit : '#9dbb6a');
    }
  } else if (crop.id === 'carrot') {
    // Orange shoulders peeking out of the soil.
    for (const dx of [-12, 0, 12]) {
      ctx.fillStyle = ripe ? c.fruit : '#d9a05a';
      ctx.beginPath();
      ctx.moveTo(cx + dx - 6, topY + 52);
      ctx.lineTo(cx + dx + 6, topY + 52);
      ctx.lineTo(cx + dx, topY + 66);
      ctx.closePath();
      ctx.fill();
    }
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-13, 10], [11, 6], [0, 18]]) {
      ellipse(ctx, cx + dx, topY + dy, 7 * s, 9 * s, ripe ? c.fruit : '#c98a8a');
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(cx + dx - 1, topY + dy - 2, 2, 2);
    }
  } else if (crop.id === 'sunflower') {
    ellipse(ctx, cx, topY + 10, 17 * s, 17 * s, ripe ? c.fruit : '#d8c26a');
    ellipse(ctx, cx, topY + 10, 8 * s, 8 * s, '#6b4423');
  } else if (crop.id === 'corn') {
    for (const dx of [-11, 11]) {
      ctx.fillStyle = ripe ? c.fruit : '#cbb96a';
      ctx.save();
      ctx.translate(cx + dx, topY + 22);
      ctx.rotate(dx < 0 ? -0.25 : 0.25);
      roundRect(ctx, -6, -16, 12, 32, 6);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, cx, topY + 46, 24 * s, 17 * s, ripe ? c.fruit : '#b98a4a');
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, topY + 32);
    ctx.lineTo(cx, topY + 60);
    ctx.stroke();
  }
}

function drawWeed(ctx, r) {
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 20;
  ctx.strokeStyle = '#8a9a2e';
  ctx.lineWidth = 3;
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx + Math.sin(a) * 22, base - 26 - Math.abs(a) * 4);
    ctx.stroke();
  }
  text(ctx, 'weed!', cx, r.y + 16, 12, '#5c6b1e', '700', 'center');
}

function drawWateringCan(ctx, x, y, scale, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body.
  ctx.fillStyle = '#3f8f5f';
  roundRect(ctx, -16, -10, 34, 26, 8);
  ctx.fill();
  // Spout.
  ctx.fillStyle = '#35794f';
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(34, -14);
  ctx.lineTo(36, -6);
  ctx.lineTo(18, 4);
  ctx.closePath();
  ctx.fill();
  // Rose (sprinkler head).
  ellipse(ctx, 37, -12, 5, 4, '#2c6b44');
  // Handle.
  ctx.strokeStyle = '#2c6b44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 3, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Water drops falling from the rose.
  ctx.fillStyle = '#5db7e8';
  for (const [dx, dy] of [[40, -2], [46, 4], [42, 12]]) {
    ellipse(ctx, dx, dy, 2.5, 3.5, '#5db7e8');
  }
  ctx.restore();
}

// ---- panels ----

function drawTopBar(ctx, state) {
  const season = seasonOf(state.day);
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, 0, CANVAS_W, 60);
  text(ctx, '🌱 Verdant Hollow', 20, 31, 24, '#f5ecd7', '800');
  // Coins.
  ellipse(ctx, 268, 30, 13, 13, '#f2c14e');
  text(ctx, '🪙', 268, 31, 13, '#7a5b00', '700', 'center');
  text(ctx, `${state.coins}`, 288, 31, 20, '#ffe9a8', '800');
  text(ctx, 'coins', 288 + String(state.coins).length * 11 + 8, 32, 13, '#b9c9a8');
  // Season calendar: name, day, weather, year progress.
  const calX = 470;
  text(ctx, `${season.name} · Day ${seasonDayOf(state.day)} of ${DAYS_PER_SEASON}`, calX, 22, 16, '#f5ecd7', '700');
  const weatherIcon = state.weather.id === 'rainy' ? '🌧️' : state.weather.id === 'cloudy' ? '⛅' : '☀️';
  text(ctx, `${weatherIcon} ${state.weather.label}`, calX, 44, 13, '#cfe3c0');
  // Year bar: 4 season segments, marker at today.
  const barX = 700;
  const barW = 300;
  const barY = 22;
  SEASONS.forEach((s, i) => {
    ctx.fillStyle = s.color;
    ctx.fillRect(barX + (barW / 4) * i, barY, barW / 4 - 2, 10);
  });
  const markerX = barX + (state.day % (DAYS_PER_SEASON * 4)) / (DAYS_PER_SEASON * 4) * barW;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(markerX, barY - 4);
  ctx.lineTo(markerX + 6, barY - 12);
  ctx.lineTo(markerX - 6, barY - 12);
  ctx.closePath();
  ctx.fill();
  text(ctx, `Year day ${state.day + 1} / ${DAYS_PER_SEASON * 4}`, barX, 48, 12, '#cfe3c0');
  // Buttons.
  const rects = uiRects(state);
  ctx.fillStyle = '#e8a13c';
  roundRect(ctx, rects.endDay.x, rects.endDay.y, rects.endDay.w, rects.endDay.h, 8);
  ctx.fill();
  text(ctx, '🌙 End Day', rects.endDay.x + 60, rects.endDay.y + 19, 15, '#3a2a00', '800', 'center');
  ctx.fillStyle = '#4a6b4a';
  roundRect(ctx, rects.mute.x, rects.mute.y, rects.mute.w, rects.mute.h, 8);
  ctx.fill();
  text(ctx, state.muted ? '🔇' : '🔊', rects.mute.x + 31, rects.mute.y + 19, 16, '#fff', '700', 'center');
}

function drawGarden(ctx, state, hoverPlot, mouse) {
  const g = LAYOUT.garden;
  // Sky and grass behind the beds, tinted by the season.
  const season = seasonOf(state.day);
  ctx.fillStyle = season.sky;
  roundRect(ctx, g.x, g.y, g.w, g.h, 14);
  ctx.fill();
  ctx.fillStyle = '#8fbf6a';
  roundRect(ctx, g.x, g.y + g.h - 90, g.w, 90, 14);
  ctx.fill();
  // Fence along the back.
  ctx.fillStyle = '#a9805a';
  for (let x = g.x + 30; x < g.x + g.w - 20; x += 46) {
    ctx.fillRect(x, g.y + 8, 8, 26);
  }
  ctx.fillRect(g.x + 16, g.y + 14, g.w - 32, 5);
  ctx.fillRect(g.x + 16, g.y + 26, g.w - 32, 5);
  // A watering can resting by the fence, and a sun in the sky.
  drawWateringCan(ctx, g.x + g.w - 52, g.y + 42, 0.8, 0.15);
  ellipse(ctx, g.x + 52, g.y + 40, 20, 20, '#ffd93b');
  // Beds.
  for (let bed = 0; bed < BEDS; bed++) {
    const b = bedRect(bed);
    ctx.fillStyle = '#8a6b45';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.fillStyle = '#a08055';
    roundRect(ctx, b.x + 5, b.y + 5, b.w - 10, b.h - 10, 9);
    ctx.fill();
    text(ctx, `Bed ${bed + 1}`, b.x + 14, b.y + 14, 11, '#e8d9b8', '700');
  }
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i++) {
    const r = plotRect(i);
    const plot = state.plots[i];
    drawSoil(ctx, r, plot.moisture);
    if (plot.weed) drawWeed(ctx, r);
    else if (plot.crop) {
      const crop = cropById(plot.crop);
      drawCrop(ctx, r, crop, plotStage(plot));
      if (isReady(plot)) {
        ellipse(ctx, r.x + r.w - 16, r.y + 14, 12, 12, '#ffd93b');
        text(ctx, '!', r.x + r.w - 16, r.y + 15, 15, '#7a4d00', '800', 'center');
      }
      text(ctx, crop.name, r.x + r.w / 2, r.y + 14, 11, 'rgba(255,255,255,0.85)', '700', 'center');
    } else {
      text(ctx, '+ plant', r.x + r.w / 2, r.y + r.h / 2 - 4, 13, 'rgba(255,255,255,0.55)', '600', 'center');
    }
    if (hoverPlot === i) {
      ctx.strokeStyle = state.selectedTool === 'can' ? '#5db7e8' : '#ffd93b';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
      ctx.stroke();
    }
  }
  // The watering can in hand follows the mouse when it is the selected tool.
  if (state.selectedTool === 'can' && mouse) {
    drawWateringCan(ctx, mouse.x + 34, mouse.y - 12, 1.15);
  }
}

function drawSidebar(ctx, state) {
  const s = LAYOUT.sidebar;
  const rects = uiRects(state);
  ctx.fillStyle = '#f7f1de';
  roundRect(ctx, s.x, s.y, s.w, s.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d8cba6';
  ctx.lineWidth = 2;
  roundRect(ctx, s.x, s.y, s.w, s.h, 14);
  ctx.stroke();
  text(ctx, 'Tools  (keys 1–3)', s.x + 12, s.y + 18, 14, '#4a3f2a', '800');
  for (const tool of TOOLS) {
    const r = rects.tools[tool.id];
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#3f8f5f' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#2c6b44' : '#d8cba6';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    const icon = tool.id === 'hand' ? '✋' : tool.id === 'can' ? '🚰' : '⛏️';
    text(ctx, icon, r.x + r.w / 2, r.y + 18, 18, selected ? '#fff' : '#4a3f2a', '700', 'center');
    text(ctx, tool.name, r.x + r.w / 2, r.y + 38, 11, selected ? '#fff' : '#4a3f2a', '700', 'center');
  }
  // Seed shop.
  text(ctx, 'Seed shop  (click a row to plant it)', s.x + 12, s.y + 102, 14, '#4a3f2a', '800');
  for (const crop of CROPS) {
    const r = rects.seeds[crop.id];
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#e8f5d8' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#3f8f5f' : '#e0d6ba';
    ctx.lineWidth = selected ? 2.5 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    ellipse(ctx, r.x + 18, r.y + 20, 9, 9, crop.colors.ripe);
    text(ctx, crop.name, r.x + 34, r.y + 15, 14, '#3a3222', '700');
    const season = seasonOf(state.day);
    const tag = season.id === crop.loves ? '★ loves ' + season.name : season.id === crop.hates ? '✖ slow in ' + season.name : `${crop.growDays} days`;
    text(ctx, tag, r.x + 34, r.y + 31, 11, season.id === crop.loves ? '#2e7d32' : '#8a7d5a');
    text(ctx, `${crop.seedPrice}🪙`, r.x + r.w - 58, r.y + 20, 13, '#7a5b00', '700', 'center');
    text(ctx, `×${state.seeds[crop.id] ?? 0}`, r.x + r.w - 18, r.y + 20, 13, '#3a3222', '800', 'center');
  }
  // Harvest basket: wrap the items over two lines so long baskets fit.
  const basketY = s.y + 112 + CROPS.length * 46;
  text(ctx, 'Harvest basket', s.x + 12, basketY + 8, 14, '#4a3f2a', '800');
  const items = [];
  let totalValue = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] ?? 0;
    if (n > 0) {
      items.push(`${crop.name} ×${n}`);
      totalValue += n * crop.sellPrice;
    }
  }
  if (items.length === 0) {
    text(ctx, 'Empty — harvest ripe crops!', s.x + 12, basketY + 30, 13, '#6b5d3f');
  } else {
    // Greedy wrap at the sidebar's width.
    const lines = [''];
    for (const item of items) {
      const cur = lines[lines.length - 1];
      const next = cur ? `${cur}  ${item}` : item;
      if (ctx.measureText(next).width > s.w - 28 && cur) lines.push(item);
      else lines[lines.length - 1] = next;
    }
    lines.slice(0, 2).forEach((line, i) => text(ctx, line, s.x + 12, basketY + 30 + i * 18, 13, '#6b5d3f'));
  }
  const sell = rects.sell;
  ctx.fillStyle = totalValue > 0 ? '#e8a13c' : '#cfc4a4';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  text(ctx, totalValue > 0 ? `Sell all — ${totalValue} coins` : 'Sell all', sell.x + sell.w / 2, sell.y + 20, 15, totalValue > 0 ? '#3a2a00' : '#8a7d5a', '800', 'center');
  // How to play, small.
  text(ctx, 'Click a plot to use the tool. Keys 4–9 pick seeds.', s.x + 12, s.y + s.h - 26, 11, '#8a7d5a');
  text(ctx, 'Crops grow overnight if the soil is moist.', s.x + 12, s.y + s.h - 10, 11, '#8a7d5a');
}

function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  const tool = TOOLS.find((t) => t.id === state.selectedTool);
  const seed = state.selectedSeed ? cropById(state.selectedSeed) : null;
  const left = state.selectedTool === 'can'
    ? `Watering can in hand — ${tool.hint}`
    : state.selectedSeed && state.selectedTool === 'hand'
      ? `Hand — ${tool.hint}`
      : `${tool.name} — ${tool.hint}`;
  text(ctx, state.message, 20, b.y + 18, 14, '#f5ecd7', '600');
  text(ctx, left, 20, b.y + 40, 12, '#b9c9a8');
  const ready = state.plots.filter(isReady).length;
  const planted = state.plots.filter((p) => p.crop).length;
  text(ctx, `${planted} planted · ${ready} ready to harvest · Day ${state.day + 1}`, CANVAS_W - 20, b.y + 28, 13, '#cfe3c0', '700', 'right');
}

function drawDayReport(ctx, state) {
  const report = state.dayReport;
  if (!report) return;
  ctx.fillStyle = 'rgba(20,30,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 460;
  const h = 300;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = '#fbf7ea';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#d8cba6';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  text(ctx, `🌙 Day ${report.dayInSeason} of ${report.season.name} begins`, x + w / 2, y + 36, 20, '#2e4a2f', '800', 'center');
  text(ctx, `Weather: ${report.weather.label}${report.weather.rain ? ' — the rain watered every bed!' : ''}`, x + w / 2, y + 68, 14, '#5a6b4a', '600', 'center');
  const lines = [
    `${report.grew} crop${report.grew === 1 ? '' : 's'} grew overnight`,
    `${report.ripened} crop${report.ripened === 1 ? '' : 's'} ripened — ready to harvest!`,
    report.thirsty > 0 ? `${report.thirsty} crop${report.thirsty === 1 ? '' : 's'} stayed thirsty (dry soil)` : 'Every crop had enough water',
    report.weeds > 0 ? `${report.weeds} weed${report.weeds === 1 ? '' : 's'} sprouted — pull them out` : 'No new weeds',
  ];
  lines.forEach((line, i) => text(ctx, '•  ' + line, x + 40, y + 108 + i * 30, 15, '#3a3222', '600'));
  // Start-day button.
  const btn = { x: x + w / 2 - 90, y: y + h - 62, w: 180, h: 42 };
  ctx.fillStyle = '#3f8f5f';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  text(ctx, 'Start the day  →', btn.x + btn.w / 2, btn.y + 22, 16, '#fff', '800', 'center');
  return btn;
}

// ---- entry point ----

export function render(ctx, state, ui) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#e9f2df';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawTopBar(ctx, state);
  drawGarden(ctx, state, ui.hoverPlot, ui.mouse);
  drawSidebar(ctx, state);
  drawBottomBar(ctx, state);
  return drawDayReport(ctx, state);
}
