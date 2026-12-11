// The things that live in the pass: enemies, gear and pickups. Each enemy has a
// counter a player can learn — that counter is the tactical choice of an encounter.

export const GEAR = {
  rope: { name: 'Climbing Rope', glyph: '!', blurb: 'Cross the chasm in Region 3.' },
  crampons: { name: 'Crampons', glyph: '!', blurb: 'Walk the ice in Region 5 without slipping.' },
  lantern: { name: 'Storm Lantern', glyph: '!', blurb: 'Light the Dark Caves (Region 6); wraiths keep out of its light.' },
  cloak: { name: 'Warm Cloak', glyph: '!', blurb: 'The cold of Regions 7-9 no longer eats stamina.' },
  pickaxe: { name: 'Pickaxe', glyph: '!', blurb: 'Break rockfall (U) when the pass changes behind you.' },
};

export const GEAR_ORDER = ['rope', 'crampons', 'lantern', 'cloak', 'pickaxe'];

/** Where each piece of gear is hidden: region index, so it is found before it is needed. */
export const GEAR_REGION = { rope: 1, crampons: 3, lantern: 4, cloak: 5, pickaxe: 6 };

export const ENEMIES = {
  goat: {
    glyph: 'g', name: 'Mountain Goat', hp: 4, dmg: 1, speed: 1,
    tactic: 'It charges in a straight line — sidestep and it smashes into the wall, stunned.',
    fear: null,
  },
  wolf: {
    glyph: 'w', name: 'Grey Wolf', hp: 5, dmg: 2, speed: 1,
    tactic: 'Hungry and persistent — but it fears fire. Wave a torch (T) to send it fleeing.',
    fear: 'torch',
  },
  troll: {
    glyph: 'O', name: 'Rock Troll', hp: 10, dmg: 2, speed: 1,
    tactic: 'Slow and very strong. Kite it — fight in a doorway where it cannot swarm you.',
    fear: null,
  },
  wraith: {
    glyph: 'W', name: 'Snow Wraith', hp: 6, dmg: 2, speed: 1,
    tactic: 'It will not enter lantern light. Keep your lantern lit and strike from the glow.',
    fear: 'lantern',
  },
  harpy: {
    glyph: 'H', name: 'Ridge Harpy', hp: 6, dmg: 2, speed: 1,
    tactic: 'It swoops down the ridge. Wait (.) and let it come to you, then strike.',
    fear: null,
  },
  beast: {
    glyph: 'B', name: 'The Beast', hp: 16, dmg: 4, speed: 1,
    tactic: 'The summit\'s master. A torch (T) can drive it off — or stand and fight.',
    fear: 'torch',
  },
};

/** Which enemies can appear in each region (index 0 = region 1). */
export const REGION_ENEMIES = [
  ['goat'],
  ['goat', 'wolf'],
  ['wolf', 'goat'],
  ['wolf', 'troll'],
  ['wraith', 'wolf'],
  ['wraith', 'troll'],
  ['harpy', 'wraith'],
  ['harpy', 'troll'],
  ['harpy'],
];

export const REGION_ENEMY_COUNT = [2, 3, 3, 3, 3, 3, 3, 3, 1];

export function makeEnemy(kind, x, y) {
  const def = ENEMIES[kind];
  return {
    kind, glyph: def.glyph, name: def.name,
    x, y, hp: def.hp, maxHp: def.hp, dmg: def.dmg, speed: def.speed,
    fear: def.fear, stunned: 0, fled: 0, alive: true,
  };
}

export function makeItem(kind, x, y, gearKey) {
  return { kind, x, y, gearKey: gearKey ?? null, taken: false };
}
