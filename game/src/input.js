// Verdant Hollow — mouse and keyboard: tools, seeds, buttons, and the
// watering can that follows the cursor.

import { CROPS, TOOLS } from './config.js';
import { plotAt, uiRects } from './render.js';
import {
  plantSeed, waterPlot, harvestPlot, clearPlot, buySeed, sellHarvest,
  endDay, closeReport,
} from './world.js';
import { playSound } from './audio.js';

function inside(r, x, y) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, state, ui, onAction) {
  const rects = () => uiRects(state);

  function canvasPos(event) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - r.left) / r.width) * canvas.width,
      y: ((event.clientY - r.top) / r.height) * canvas.height,
    };
  }

  function act(result) {
    if (result && result.sound) playSound(result.sound, state.muted);
    if (onAction) onAction();
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    ui.mouse = pos;
    ui.hoverPlot = plotAt(pos.x, pos.y);
    if (onAction) onAction();
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mouse = null;
    ui.hoverPlot = -1;
    if (onAction) onAction();
  });

  canvas.addEventListener('click', (event) => {
    const pos = canvasPos(event);
    const r = rects();

    // Day report modal swallows clicks until dismissed.
    if (state.dayReport) {
      const btn = ui.reportButton;
      if (btn && inside(btn, pos.x, pos.y)) {
        closeReport(state);
        playSound('day', state.muted);
      }
      if (onAction) onAction();
      return;
    }

    if (inside(r.endDay, pos.x, pos.y)) {
      endDay(state);
      playSound('day', state.muted);
      if (onAction) onAction();
      return;
    }
    if (inside(r.mute, pos.x, pos.y)) {
      state.muted = !state.muted;
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
      if (onAction) onAction();
      return;
    }
    for (const tool of TOOLS) {
      if (inside(r.tools[tool.id], pos.x, pos.y)) {
        state.selectedTool = tool.id;
        state.message = `${tool.name} — ${tool.hint}.`;
        if (onAction) onAction();
        return;
      }
    }
    for (const crop of CROPS) {
      if (inside(r.seeds[crop.id], pos.x, pos.y)) {
        // Clicking a seed row selects it for planting; shift-click buys one.
        if (event.shiftKey) {
          act(buySeed(state, crop.id, 1));
        } else {
          state.selectedSeed = crop.id;
          state.selectedTool = 'hand';
          state.message = `${crop.name} seeds selected — click an empty plot to plant. Shift-click a row to buy more.`;
        }
        if (onAction) onAction();
        return;
      }
    }
    if (inside(r.sell, pos.x, pos.y)) {
      act(sellHarvest(state));
      if (onAction) onAction();
      return;
    }

    const plot = plotAt(pos.x, pos.y);
    if (plot >= 0) {
      if (state.selectedTool === 'can') act(waterPlot(state, plot));
      else if (state.selectedTool === 'shovel') act(clearPlot(state, plot));
      else if (state.plots[plot].crop || state.plots[plot].weed) act(harvestPlot(state, plot));
      else act(plantSeed(state, plot));
      if (onAction) onAction();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (state.dayReport && (event.key === 'Enter' || event.key === ' ')) {
      closeReport(state);
      playSound('day', state.muted);
      if (onAction) onAction();
      return;
    }
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      state.selectedTool = tool.id;
      state.message = `${tool.name} — ${tool.hint}.`;
      if (onAction) onAction();
      return;
    }
    const seedIndex = ['4', '5', '6', '7', '8', '9'].indexOf(event.key);
    if (seedIndex >= 0 && seedIndex < CROPS.length) {
      state.selectedSeed = CROPS[seedIndex].id;
      state.selectedTool = 'hand';
      state.message = `${CROPS[seedIndex].name} seeds selected — click an empty plot to plant.`;
      if (onAction) onAction();
      return;
    }
    if (event.key === 'Enter' || event.key.toLowerCase() === 'e') {
      endDay(state);
      playSound('day', state.muted);
      if (onAction) onAction();
    }
  });
}
