// Verdant Hollow — fixed demo gardens for the screenshots. Each preset sets
// the whole state directly (no randomness), so the same shot always shows the
// same garden: `?shot=cover|plant|harvest|seasons&seed=7`.

import { CROPS } from './config.js';
import { cropById } from './world.js';

function setPlot(state, index, cropId, growth, moisture) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.weed = false;
}

function scatter(state, plan) {
  // plan: [plotIndex, cropId, growth, moisture]
  for (const [index, cropId, growth, moisture] of plan) setPlot(state, index, cropId, growth, moisture);
}

export const SHOTS = {
  // The cover: a summer garden mid-season, crops at every stage of growth,
  // the watering can in hand, seeds and harvest on show.
  cover(state) {
    state.day = 9; // Summer, day 3
    state.coins = 86;
    state.weather = { id: 'sunny', label: 'Sunny', chance: 0.55, rain: false };
    state.selectedTool = 'can';
    state.selectedSeed = 'tomato';
    state.seeds = { tomato: 4, carrot: 2, strawberry: 3, sunflower: 1, corn: 2, pumpkin: 1 };
    state.harvest = { tomato: 2, carrot: 3, strawberry: 0, sunflower: 1, corn: 0, pumpkin: 0 };
    scatter(state, [
      [0, 'tomato', 0.05, 80], [1, 'tomato', 0.45, 65], [2, 'tomato', 1, 55],
      [3, 'carrot', 0.3, 70], [4, 'carrot', 1, 40], [5, 'carrot', 0.65, 60],
      [6, 'strawberry', 0.2, 85], [7, 'strawberry', 0.75, 50], [8, 'strawberry', 1, 45],
      [9, 'sunflower', 0.1, 75], [10, 'sunflower', 0.6, 55], [11, 'sunflower', 1, 35],
      [12, 'corn', 0.35, 70], [13, 'corn', 0.9, 48], [14, 'corn', 0.5, 62],
      [15, 'pumpkin', 0.15, 80], [16, 'pumpkin', 0.55, 58], [17, 'pumpkin', 0.8, 42],
    ]);
    state.plots[20].weed = true;
    state.message = 'Summer, day 3 — the tomatoes are ripe! Water the thirsty beds.';
    return state;
  },

  // Planting time: a fresh spring morning, empty beds, seeds in hand.
  plant(state) {
    state.day = 1; // Spring, day 2
    state.coins = 50;
    state.weather = { id: 'cloudy', label: 'Cloudy', chance: 0.2, rain: false };
    state.selectedTool = 'hand';
    state.selectedSeed = 'strawberry';
    state.seeds = { tomato: 3, carrot: 3, strawberry: 4, sunflower: 2, corn: 1, pumpkin: 0 };
    state.harvest = Object.fromEntries(CROPS.map((c) => [c.id, 0]));
    scatter(state, [
      [0, 'tomato', 0.05, 60], [1, 'carrot', 0.05, 60],
      [6, 'strawberry', 0.1, 65], [7, 'strawberry', 0.1, 65],
      [12, 'sunflower', 0.05, 60],
    ]);
    state.message = 'Spring, day 2 — plant strawberries now, they love the spring.';
    return state;
  },

  // Harvest time: autumn, pumpkins ripe, the basket full.
  harvest(state) {
    state.day = 17; // Autumn, day 4
    state.coins = 128;
    state.weather = { id: 'sunny', label: 'Sunny', chance: 0.55, rain: false };
    state.selectedTool = 'hand';
    state.selectedSeed = 'pumpkin';
    state.seeds = { tomato: 1, carrot: 2, strawberry: 0, sunflower: 0, corn: 1, pumpkin: 2 };
    state.harvest = { tomato: 4, carrot: 5, strawberry: 2, sunflower: 3, corn: 2, pumpkin: 1 };
    scatter(state, [
      [0, 'pumpkin', 1, 40], [1, 'pumpkin', 1, 35], [2, 'pumpkin', 0.85, 45],
      [3, 'tomato', 1, 30], [4, 'tomato', 0.9, 40], [5, 'carrot', 1, 30],
      [6, 'corn', 1, 35], [7, 'corn', 0.7, 50], [8, 'sunflower', 1, 30],
      [9, 'strawberry', 0.8, 55], [10, 'strawberry', 1, 30],
      [12, 'pumpkin', 1, 38], [13, 'pumpkin', 0.95, 42],
    ]);
    state.message = 'Autumn, day 4 — pumpkins love the autumn! Harvest them before winter.';
    return state;
  },

  // A day ends cleanly: the overnight report, with crops ripened and weeds.
  seasons(state) {
    state.day = 21; // Winter, day 1
    state.coins = 64;
    state.weather = { id: 'rainy', label: 'Rainy', chance: 0.25, rain: true };
    state.selectedTool = 'can';
    state.selectedSeed = 'carrot';
    state.seeds = { tomato: 0, carrot: 4, strawberry: 0, sunflower: 0, corn: 0, pumpkin: 1 };
    state.harvest = { tomato: 1, carrot: 2, strawberry: 0, sunflower: 0, corn: 1, pumpkin: 0 };
    scatter(state, [
      [0, 'carrot', 0.6, 100], [1, 'carrot', 1, 100], [2, 'carrot', 0.4, 100],
      [6, 'pumpkin', 0.9, 100], [7, 'tomato', 0.5, 100],
      [12, 'corn', 0.3, 100],
    ]);
    state.dayReport = {
      grew: 5, ripened: 2, thirsty: 0, weeds: 1,
      weather: { id: 'rainy', label: 'Rainy', chance: 0.25, rain: true },
      season: { id: 'winter', name: 'Winter' },
      dayInSeason: 1,
    };
    state.message = 'Winter, day 1 — the rain watered every bed overnight.';
    return state;
  },
};

export function applyShot(state, name) {
  const preset = SHOTS[name];
  if (!preset) return false;
  preset(state);
  return true;
}

export { cropById };
