// Verdant Hollow — boot: build the state, wire input, draw every frame.
// `?shot=cover|plant|harvest|seasons` loads a fixed demo garden for the
// screenshots; `?seed=<n>` seeds the weather and weeds.

import { CANVAS_W, CANVAS_H } from './config.js';
import { newGame } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '20261202', 10) || 20261202;
const shot = params.get('shot');

const state = newGame(seed);
if (shot) applyShot(state, shot);

const canvas = document.getElementById('garden');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const ui = { hoverPlot: -1, mouse: null, reportButton: null };

// For the screenshots: the shot name is also on the page, so a render of the
// game can be told apart from a live game at a glance.
if (shot) document.title = `Verdant Hollow — ${shot}`;

function draw() {
  ui.reportButton = render(ctx, state, ui) ?? null;
  requestAnimationFrame(draw);
}

attachInput(canvas, state, ui, () => {
  // Input mutates state; the frame loop redraws it.
});

// Save the garden between visits on this machine; a shot never saves.
if (!shot) {
  try {
    const saved = window.localStorage.getItem('verdant-hollow-save');
    if (saved) {
      const data = JSON.parse(saved);
      if (data && Array.isArray(data.plots) && data.plots.length === state.plots.length) {
        Object.assign(state, {
          day: data.day, coins: data.coins, seeds: data.seeds,
          harvest: data.harvest, plots: data.plots,
          stats: data.stats ?? state.stats,
        });
        state.message = 'Welcome back! Your garden waited for you.';
      }
    }
  } catch { /* a bad save never blocks the game */ }
  window.addEventListener('beforeunload', () => {
    try {
      const { _rand, dayReport, ...rest } = state;
      window.localStorage.setItem('verdant-hollow-save', JSON.stringify(rest));
    } catch { /* storage is best-effort */ }
  });
}

// Handy for play-testing from the console.
window.__verdant = { state, ui };

draw();
