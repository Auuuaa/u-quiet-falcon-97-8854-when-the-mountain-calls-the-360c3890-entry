// The mountain itself: a seeded pass of nine connected regions. The grid is
// 60 by 24; regions are 20 by 8 blocks laid out as a climbing snake — region 1
// bottom-left, region 9 top-right — joined by corridors in climbing order.
// Terrain, gear, the clue and the quest target are placed by the same seed.

import { MAP, REGIONS } from './config.js';
import { GEAR_REGION, REGION_ENEMIES, REGION_ENEMY_COUNT, makeEnemy, makeItem } from './entities.js';

const W = MAP.cols;
const H = MAP.rows;

/** Region index for a cell: the snake — 1 2 3 along the bottom, 6 5 4 middle, 7 8 9 top. */
export function regionOf(x, y) {
  const rx = Math.min(2, Math.max(0, Math.floor(x / 20)));
  const ry = Math.min(2, Math.max(0, Math.floor(y / 8)));
  if (ry === 2) return rx;
  if (ry === 1) return 5 - rx;
  return 6 + rx;
}

export function regionBounds(idx) {
  const rx = idx <= 2 ? idx : idx <= 5 ? 5 - idx : idx - 6;
  const ry = idx <= 2 ? 2 : idx <= 5 ? 1 : 0;
  return { x0: rx * 20, y0: ry * 8, x1: rx * 20 + 19, y1: ry * 8 + 7 };
}

function carveRoom(grid, x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) grid[y][x] = '.';
  }
}

function carveCorridor(grid, x0, y0, x1, y1, pathTiles, guard) {
  let x = x0;
  let y = y0;
  const mark = () => {
    if (pathTiles) pathTiles.push([x, y]);
    if (guard) guard.add(`${x},${y}`);
  };
  while (x !== x1) {
    grid[y][x] = '.';
    mark();
    x += x1 > x ? 1 : -1;
  }
  while (y !== y1) {
    grid[y][x] = '.';
    mark();
    y += y1 > y ? 1 : -1;
  }
  grid[y][x] = '.';
  mark();
}

function randomFloor(rng, grid, idx, avoid, reachable) {
  const b = regionBounds(idx);
  const spots = [];
  for (let y = b.y0 + 1; y <= b.y1 - 1; y += 1) {
    for (let x = b.x0 + 1; x <= b.x1 - 1; x += 1) {
      if (grid[y][x] !== '.') continue;
      if (!reachable.has(`${x},${y}`)) continue;
      if (avoid && avoid.some(([ax, ay]) => Math.abs(ax - x) + Math.abs(ay - y) < 4)) continue;
      spots.push([x, y]);
    }
  }
  if (spots.length === 0) return null;
  return rng.pick(spots);
}

/** All floor tiles reachable from `start`, walking as the player would. */
function reachableSet(grid, start, withRope) {
  const seen = new Set([`${start[0]},${start[1]}`]);
  const q = [start];
  while (q.length > 0) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (seen.has(`${nx},${ny}`)) continue;
      const t = grid[ny][nx];
      if (t === '#' || t === 'T' || t === 'X') continue;
      if (t === '~' && !withRope) continue;
      seen.add(`${nx},${ny}`);
      q.push([nx, ny]);
    }
  }
  return seen;
}

export function createWorld(seed) {
  const rng = (seed && seed.next) ? seed : null;
  if (!rng) throw new Error('createWorld needs a seeded RNG');
  const questKey = rng.pick(['relic', 'curse', 'beast']);

  const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => '#'));
  const rooms = [];
  const pathTiles = [];
  // Tiles no blocking terrain may ever land on: every corridor and room centre.
  const guard = new Set();

  // Two rooms per region, joined inside the region.
  for (let idx = 0; idx < 9; idx += 1) {
    const b = regionBounds(idx);
    const rs = [];
    for (let n = 0; n < 2; n += 1) {
      const w = rng.int(6, 11);
      const h = rng.int(3, 5);
      const x0 = rng.int(b.x0 + 1, b.x1 - w - 1);
      const y0 = rng.int(b.y0 + 1, b.y1 - h - 1);
      carveRoom(grid, x0, y0, x0 + w - 1, y0 + h - 1);
      const room = { x0, y0, x1: x0 + w - 1, y1: y0 + h - 1, cx: x0 + Math.floor(w / 2), cy: y0 + Math.floor(h / 2) };
      rs.push(room);
      rooms.push(room);
      guard.add(`${room.cx},${room.cy}`);
    }
    carveCorridor(grid, rs[0].cx, rs[0].cy, rs[1].cx, rs[1].cy, null, guard);
  }

  // The climbing path: corridors join the regions in order 1..9.
  const centres = rooms.filter((_, i) => i % 2 === 0).map((r) => [r.cx, r.cy]);
  for (let idx = 0; idx < 8; idx += 1) {
    carveCorridor(grid, centres[idx][0], centres[idx][1], centres[idx + 1][0], centres[idx + 1][1], pathTiles, guard);
  }

  // ---- terrain by region ----
  const scatter = (idx, glyph, count, blocking) => {
    const b = regionBounds(idx);
    let placed = 0;
    for (let tries = 0; tries < count * 12 && placed < count; tries += 1) {
      const x = rng.int(b.x0 + 1, b.x1 - 1);
      const y = rng.int(b.y0 + 1, b.y1 - 1);
      if (grid[y][x] !== '.') continue;
      if (guard.has(`${x},${y}`)) continue; // never block a corridor or room centre
      grid[y][x] = glyph;
      placed += 1;
    }
    return placed;
  };
  scatter(0, 'T', 3); // pines at base camp
  scatter(1, 'T', 9); // pinewood
  scatter(1, ',', 8);
  scatter(3, '#', 5); // ruined pillars
  scatter(4, '=', 16); // icefield
  scatter(5, '#', 6); // cave stalagmites
  scatter(6, ',', 10); // snow drifts
  scatter(7, ',', 8);
  scatter(8, ',', 4);

  // The chasm: a full-width torn band across region 3 (index 2). Only a rope
  // carries you over its '~' tiles; there is no way around it on the climb.
  const chasmRow = regionBounds(2).y0 + rng.int(3, 4);
  const cb = regionBounds(2);
  for (let x = cb.x0; x <= cb.x1; x += 1) {
    if (grid[chasmRow][x] === '.') grid[chasmRow][x] = '~';
  }

  // ---- fixed places ----
  const camp = [rooms[0].cx, rooms[0].cy];
  grid[camp[1]][camp[0]] = 'C';
  const playerStart = [camp[0] + 1, camp[1]];
  if (grid[playerStart[1]][playerStart[0]] !== '.') grid[playerStart[1]][playerStart[0]] = '.';
  const shrine = [rooms[16].cx, rooms[16].cy];
  grid[shrine[1]][shrine[0]] = '*';
  const inscription = [rooms[2].cx, rooms[2].cy];
  grid[inscription[1]][inscription[0]] = 'i';

  // Reachable floor, from Base Camp: without a rope (for the rope itself,
  // which must be findable before the chasm) and with one (for the rest).
  // Items and foes only ever spawn on reachable floor, so nothing the run
  // needs can hide in a pocket walled in by trees or rock.
  const reachNoRope = reachableSet(grid, playerStart, false);
  const reachRope = reachableSet(grid, playerStart, true);

  // ---- gear, hidden in order so each is found before it is needed ----
  const items = [];
  for (const key of Object.keys(GEAR_REGION)) {
    const idx = GEAR_REGION[key];
    const spot = randomFloor(rng, grid, idx, [playerStart], key === 'rope' ? reachNoRope : reachRope);
    if (spot) items.push(makeItem('gear', spot[0], spot[1], key));
  }
  // The Moonwater Flask, for the curse quest, waits in the Dark Caves.
  const flaskPos = randomFloor(rng, grid, 5, [playerStart], reachRope);
  if (flaskPos) items.push(makeItem('flask', flaskPos[0], flaskPos[1], null));
  // Rations and bandages scattered along the climb.
  for (let n = 0; n < 5; n += 1) {
    const idx = rng.int(0, 7);
    const spot = randomFloor(rng, grid, idx, [playerStart], reachRope);
    if (spot) items.push(makeItem('ration', spot[0], spot[1], null));
  }
  for (let n = 0; n < 4; n += 1) {
    const idx = rng.int(1, 8);
    const spot = randomFloor(rng, grid, idx, [playerStart], reachRope);
    if (spot) items.push(makeItem('bandage', spot[0], spot[1], null));
  }

  // ---- enemies ----
  const enemies = [];
  for (let idx = 0; idx < 9; idx += 1) {
    const kinds = REGION_ENEMIES[idx];
    for (let n = 0; n < REGION_ENEMY_COUNT[idx]; n += 1) {
      const spot = randomFloor(rng, grid, idx, [playerStart], reachRope);
      if (spot) enemies.push(makeEnemy(rng.pick(kinds), spot[0], spot[1]));
    }
  }
  if (questKey === 'beast') {
    const spot = randomFloor(rng, grid, 8, [playerStart], reachRope);
    if (spot) enemies.push(makeEnemy('beast', spot[0], spot[1]));
  }

  return {
    seed: rng.seed,
    questKey,
    grid,
    rooms,
    pathTiles,
    items,
    enemies,
    playerStart,
    camp,
    shrine,
    inscription,
    chasmRow,
    regionName: (idx) => REGIONS[idx].name,
  };
}
