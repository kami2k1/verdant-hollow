// Verdant Hollow — crops, seasons and the garden economy.
// Every number the game balances on lives here, so tuning never touches the
// drawing code or the day loop.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// One garden bed holds PLOTS_PER_BED plots; there are BEDS beds.
export const BEDS = 4;
export const PLOTS_PER_BED = 6; // 2 rows x 3 columns
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8', leaf: '#5da83a' },
  { id: 'summer', name: 'Summer', color: '#f2b234', sky: '#ffe9a8', leaf: '#3f9e4d' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#f6c98f', leaf: '#c25e1e' },
  { id: 'winter', name: 'Winter', color: '#7fb2d9', sky: '#d7e8f5', leaf: '#5b7d99' },
];

// A crop: how long it takes, what its seed costs, what a harvest sells for,
// which season it loves (grows half a day faster) and which it hates.
export const CROPS = [
  {
    id: 'tomato', name: 'Tomato', seedPrice: 6, sellPrice: 14, growDays: 3,
    loves: 'summer', hates: 'winter',
    colors: { sprout: '#6abe30', mid: '#3e8e2f', ripe: '#e23b2e', fruit: '#ff5a47' },
  },
  {
    id: 'carrot', name: 'Carrot', seedPrice: 4, sellPrice: 9, growDays: 2,
    loves: 'spring', hates: 'summer',
    colors: { sprout: '#6abe30', mid: '#4a9e3f', ripe: '#e8862e', fruit: '#ff8c2e' },
  },
  {
    id: 'strawberry', name: 'Strawberry', seedPrice: 10, sellPrice: 24, growDays: 4,
    loves: 'spring', hates: 'winter',
    colors: { sprout: '#6abe30', mid: '#2f7d32', ripe: '#e31b4d', fruit: '#ff2e63' },
  },
  {
    id: 'sunflower', name: 'Sunflower', seedPrice: 5, sellPrice: 12, growDays: 3,
    loves: 'summer', hates: 'autumn',
    colors: { sprout: '#6abe30', mid: '#558b2f', ripe: '#f7c948', fruit: '#ffd93b' },
  },
  {
    id: 'corn', name: 'Corn', seedPrice: 8, sellPrice: 19, growDays: 4,
    loves: 'summer', hates: 'winter',
    colors: { sprout: '#6abe30', mid: '#7cb342', ripe: '#f2d13d', fruit: '#ffe135' },
  },
  {
    id: 'pumpkin', name: 'Pumpkin', seedPrice: 12, sellPrice: 30, growDays: 5,
    loves: 'autumn', hates: 'spring',
    colors: { sprout: '#6abe30', mid: '#33691e', ripe: '#e8721c', fruit: '#ff7b1c' },
  },
];

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 ready to harvest.
export const STAGE_COUNT = 5;
export const STAGE_NAMES = ['Seeded', 'Sprouting', 'Growing', 'Ripening', 'Ready!'];

export const START_COINS = 50;
export const START_SEEDS = { tomato: 3, carrot: 3, strawberry: 1, sunflower: 2, corn: 1, pumpkin: 0 };

export const WATER_PER_CAN = 45; // moisture added by one watering
export const WATER_NEEDED = 30; // moisture a crop needs to grow overnight
export const WATER_USED_PER_DAY = 25; // moisture a growing crop drinks overnight
export const DRY_DAY_LOSS = 15; // moisture lost on a sunny day

// Weather: [id, label, chance, watersTheGarden]
export const WEATHER = [
  { id: 'sunny', label: 'Sunny', chance: 0.55, rain: false },
  { id: 'cloudy', label: 'Cloudy', chance: 0.2, rain: false },
  { id: 'rainy', label: 'Rainy', chance: 0.25, rain: true },
];

export const WEED_CHANCE_PER_DAY = 0.12; // per empty plot, per day

export const TOOLS = [
  { id: 'hand', name: 'Hand', key: '1', hint: 'Harvest ripe crops, pull weeds' },
  { id: 'can', name: 'Watering Can', key: '2', hint: 'Water a plot (+45 moisture)' },
  { id: 'shovel', name: 'Shovel', key: '3', hint: 'Clear a plot or dig out weeds' },
];
