// Every tuning number, name and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. The mountain is nine regions, climbed 1 to 9.

export const VIEW = { width: 1280, height: 720 };

/** The map grid and where it sits on the canvas. */
export const MAP = { cols: 60, rows: 24, cellW: 14, cellH: 24, ox: 16, oy: 46 };

/** The side panel on the right of the map. */
export const PANEL = { x: 884, width: 376 };

export const FONT = '16px "DejaVu Sans Mono", "Courier New", monospace';
export const FONT_SMALL = '13px "DejaVu Sans Mono", "Courier New", monospace';
export const FONT_BIG = 'bold 30px "DejaVu Sans Mono", "Courier New", monospace';

export const PALETTE = {
  bg: '#0e1218',
  panel: '#161c26',
  panelEdge: '#2c3648',
  text: '#e8e4d8',
  muted: '#8b93a3',
  dim: '#4a5262',
  player: '#ffd94d',
  floor: '#9aa3ad',
  floorDim: '#3d4450',
  wall: '#7d8590',
  tree: '#4e9a51',
  chasm: '#3b6ea5',
  ice: '#8fd3e8',
  snow: '#dfe8f2',
  rockfall: '#ff9f43',
  shrine: '#ffd94d',
  camp: '#7ee787',
  inscription: '#e3b341',
  gear: '#58a6ff',
  food: '#f0883e',
  bandage: '#ff7b72',
  flask: '#bc8cff',
  enemy: '#ff7b72',
  beast: '#ff5555',
  wraith: '#a5d6ff',
  gold: '#e3b341',
  red: '#ff7b72',
  green: '#7ee787',
  cyan: '#79c0ff',
  banner: '#ffd94d',
};

/** The nine regions of the pass, in climbing order. Index 0 is region 1. */
export const REGIONS = [
  { name: 'Base Camp Meadows', short: 'Meadows', terrain: 'meadow', cold: false, dark: false, blurb: 'Grass, pine and the smell of woodsmoke.' },
  { name: 'Pinewood Trail', short: 'Pinewood', terrain: 'forest', cold: false, dark: false, blurb: 'Tall pines. Something moves between them.' },
  { name: 'Scree Chasm', short: 'Chasm', terrain: 'chasm', cold: false, dark: false, blurb: 'A torn gap in the trail. A rope carries you over.' },
  { name: 'Shrine Ruins', short: 'Ruins', terrain: 'ruins', cold: false, dark: false, blurb: 'Broken stones remember an older climb.' },
  { name: 'Icefield', short: 'Icefield', terrain: 'ice', cold: false, dark: false, blurb: 'Blue ice. Crampons bite; bare boots slip.' },
  { name: 'Dark Caves', short: 'Caves', terrain: 'cave', cold: false, dark: true, blurb: 'No light reaches here. A lantern opens the dark.' },
  { name: 'Snowfield', short: 'Snowfield', terrain: 'snow', cold: true, dark: false, blurb: 'White to the horizon. The cold eats stamina.' },
  { name: 'Storm Ridge', short: 'Storm Ridge', terrain: 'storm', cold: true, dark: false, blurb: 'Wind that shoves. Hold the ridge line.' },
  { name: 'The Summit', short: 'Summit', terrain: 'summit', cold: true, dark: false, blurb: 'The top of the world. The quest waits here.' },
];

/** The three quests a seed can set. Exactly one per run. */
export const QUESTS = {
  relic: {
    title: 'Recover the Sun Relic',
    short: 'RELIC',
    goal: 'Take the Sun Relic from the summit shrine, then return to Base Camp alive.',
    target: 'the summit shrine (Region 9)',
    needs: 'a rope for the chasm',
    doneLine: 'The Sun Relic is yours. Now get down the mountain alive.',
  },
  curse: {
    title: 'Break the Mountain Curse',
    short: 'CURSE',
    goal: 'Find the Moonwater Flask in the caves, pour it on the cursed idol at the summit, then return to Base Camp alive.',
    target: 'the cursed idol at the summit (Region 9)',
    needs: 'the Moonwater Flask, hidden in the Dark Caves (Region 6)',
    doneLine: 'The curse breaks like ice. Now get down the mountain alive.',
  },
  beast: {
    title: 'Drive Out the Beast',
    short: 'BEAST',
    goal: 'Drive the Beast from the summit — slay it or scare it off with a torch — then return to Base Camp alive.',
    target: 'the Beast at the summit (Region 9)',
    needs: 'a torch, and nerve',
    doneLine: 'The Beast is gone from the summit. Now get down the mountain alive.',
  },
};

export const PLAYER = { maxHp: 20, maxSt: 20, attack: 3, sight: 8 };

export const STAMINA = {
  move: 1,
  rubble: 2,
  iceNoCrampons: 2,
  attack: 1,
  rest: -4, // resting restores 4
  coldPerTurn: 1,
};

export const START_TORCHES = 3;
export const START_RATIONS = 2;
export const START_BANDAGES = 2;
