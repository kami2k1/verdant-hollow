// Verdant Hollow — the garden itself: plots, days, seasons, weather and the
// economy. No drawing here, only rules, so the day loop stays testable.

import {
  BEDS, PLOTS_PER_BED, PLOT_COUNT, DAYS_PER_SEASON, SEASONS, CROPS,
  START_COINS, START_SEEDS, WATER_PER_CAN, WATER_NEEDED, WATER_USED_PER_DAY,
  DRY_DAY_LOSS, WEATHER, WEED_CHANCE_PER_DAY, STAGE_NAMES,
} from './config.js';
import { mulberry32, weightedPick } from './random.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOf(day) {
  return SEASONS[Math.floor(day / DAYS_PER_SEASON) % SEASONS.length];
}

export function seasonDayOf(day) {
  return (day % DAYS_PER_SEASON) + 1;
}

export function newGame(seed = 20261202) {
  const rand = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    plots.push({ crop: null, growth: 0, moisture: 40, weed: false });
  }
  return {
    seed,
    day: 0, // 0-based day of the year; season = day / 7
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    weather: weightedPick(WEATHER, rand),
    selectedTool: 'can',
    selectedSeed: 'tomato',
    message: 'Welcome to Verdant Hollow! Plant seeds, water them, harvest at dusk.',
    log: [],
    dayReport: null, // filled when a day ends, shown as a summary
    muted: false,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, daysPlayed: 0 },
    _rand: rand,
  };
}

// Growth a crop gains in one night: 1 day, halved out of season, boosted in
// its favourite season, and nothing at all when the soil is dry.
export function nightlyGrowth(state, plot) {
  if (!plot.crop) return 0;
  if (plot.moisture < WATER_NEEDED) return 0;
  const crop = cropById(plot.crop);
  const season = seasonOf(state.day);
  let rate = 1;
  if (season.id === crop.loves) rate = 1.5;
  else if (season.id === crop.hates) rate = 0.5;
  return rate / crop.growDays;
}

// The stage a plot shows: 0 seed .. 4 ready. Ready when growth >= 1.
export function plotStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(3, Math.floor(plot.growth * 4));
}

export function isReady(plot) {
  return plot.crop !== null && plot.growth >= 1;
}

export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  const seedId = state.selectedSeed;
  if (plot.crop) return fail(state, 'That plot is already planted.');
  if (plot.weed) return fail(state, 'Pull the weed first (Hand or Shovel).');
  if ((state.seeds[seedId] ?? 0) <= 0) {
    return fail(state, `No ${cropById(seedId).name} seeds left — buy more in the shop.`);
  }
  state.seeds[seedId] -= 1;
  plot.crop = seedId;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 25);
  state.stats.planted += 1;
  return ok(state, `Planted ${cropById(seedId).name}. Keep it watered!`, 'plant');
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot.crop && !plot.weed) return fail(state, 'Nothing to water here — plant a seed first.');
  plot.moisture = Math.min(100, plot.moisture + WATER_PER_CAN);
  state.stats.watered += 1;
  return ok(state, plot.crop ? `Watered the ${cropById(plot.crop).name} (${Math.round(plot.moisture)}% moist).` : 'Watered the soil.', 'water');
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.weed) {
    plot.weed = false;
    return ok(state, 'Pulled the weed out. The bed breathes again.', 'weed');
  }
  if (!plot.crop) return fail(state, 'Nothing to harvest here.');
  if (!isReady(plot)) {
    return fail(state, `${cropById(plot.crop).name} is ${STAGE_NAMES[plotStage(plot)].toLowerCase()} — not ripe yet.`);
  }
  const crop = cropById(plot.crop);
  state.harvest[crop.id] += 1;
  state.stats.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  return ok(state, `Harvested a ${crop.name}! Worth ${crop.sellPrice} coins in the basket.`, 'harvest');
}

export function clearPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.weed) {
    plot.weed = false;
    return ok(state, 'Dug the weed out.', 'weed');
  }
  if (!plot.crop) return fail(state, 'This plot is already empty.');
  if (isReady(plot)) return fail(state, 'That crop is ripe — harvest it with the Hand instead!');
  const name = cropById(plot.crop).name;
  plot.crop = null;
  plot.growth = 0;
  return ok(state, `Cleared the young ${name}.`, 'clear');
}

export function buySeed(state, cropId, count = 1) {
  const crop = cropById(cropId);
  const cost = crop.seedPrice * count;
  if (state.coins < cost) return fail(state, `Not enough coins for ${crop.name} seeds (${cost} needed).`);
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + count;
  return ok(state, `Bought ${count} ${crop.name} seed${count > 1 ? 's' : ''} for ${cost} coins.`, 'coin');
}

export function sellHarvest(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] ?? 0;
    total += n * crop.sellPrice;
    count += n;
    state.harvest[crop.id] = 0;
  }
  if (count === 0) return fail(state, 'The basket is empty — harvest something first.');
  state.coins += total;
  state.stats.earned += total;
  return ok(state, `Sold ${count} crop${count > 1 ? 's' : ''} for ${total} coins!`, 'coin');
}

// End the day: crops drink and grow, weather rolls for tomorrow, weeds may
// sprout on empty plots. Returns the day report for the summary panel.
export function endDay(state) {
  const rand = state._rand;
  const report = { grew: 0, ripened: 0, thirsty: 0, weeds: 0, weather: null };
  for (const plot of state.plots) {
    if (!plot.crop) {
      if (!plot.weed && rand() < WEED_CHANCE_PER_DAY) {
        plot.weed = true;
        report.weeds += 1;
      }
      continue;
    }
    const wasReady = isReady(plot);
    const gain = nightlyGrowth(state, plot);
    if (gain === 0) report.thirsty += 1;
    plot.growth = Math.min(1, plot.growth + gain);
    plot.moisture = Math.max(0, plot.moisture - WATER_USED_PER_DAY);
    if (gain > 0) report.grew += 1;
    if (!wasReady && isReady(plot)) report.ripened += 1;
  }
  state.day += 1;
  state.stats.daysPlayed += 1;
  state.weather = weightedPick(WEATHER, rand);
  if (state.weather.rain) {
    for (const plot of state.plots) plot.moisture = 100;
  } else if (state.weather.id === 'sunny') {
    for (const plot of state.plots) plot.moisture = Math.max(0, plot.moisture - DRY_DAY_LOSS);
  }
  report.weather = state.weather;
  report.season = seasonOf(state.day);
  report.dayInSeason = seasonDayOf(state.day);
  state.dayReport = report;
  const season = seasonOf(state.day);
  state.message = `Day ${report.dayInSeason} of ${season.name} — ${state.weather.label.toLowerCase()}${state.weather.rain ? ', the rain waters everything' : ''}.`;
  state.log.unshift(state.message);
  state.log = state.log.slice(0, 6);
  return report;
}

export function closeReport(state) {
  state.dayReport = null;
}

function ok(state, message, sound) {
  state.message = message;
  return { ok: true, sound };
}

function fail(state, message) {
  state.message = message;
  return { ok: false, sound: 'error' };
}
