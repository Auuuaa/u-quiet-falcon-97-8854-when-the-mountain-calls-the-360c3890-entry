// The rules of the climb: keyboard turns, stamina, combat, gear, the one quest,
// and the mountain changing behind you on the way back down.

import { PLAYER, QUESTS, STAMINA, START_TORCHES, START_RATIONS, START_BANDAGES, REGIONS } from './config.js';
import { GEAR, makeEnemy } from './entities.js';
import { createRandom } from './random.js';
import { createWorld, regionOf, regionBounds } from './world.js';

export function clueText(questKey) {
  if (questKey === 'relic') return 'THE SUN RELIC SLEEPS IN THE SUMMIT SHRINE — REGION 9. BRING A ROPE FOR THE CHASM IN REGION 3.';
  if (questKey === 'curse') return 'THE CURSED IDOL STANDS AT THE SUMMIT — REGION 9. MOONWATER IN THE DARK CAVES (REGION 6) BREAKS IT.';
  return 'THE BEAST DENS AT THE SUMMIT — REGION 9. FIRE DRIVES IT OFF. CARRY A TORCH.';
}

export function createGame(seed) {
  const rng = createRandom((seed ^ 0x9e3779b9) >>> 0);
  const world = createWorld(createRandom(seed));
  const quest = QUESTS[world.questKey];
  const [sx, sy] = world.playerStart;

  const game = {
    seed,
    world,
    rng,
    screen: 'title',
    px: sx, py: sy,
    hp: PLAYER.maxHp, maxHp: PLAYER.maxHp,
    st: PLAYER.maxSt, maxSt: PLAYER.maxSt,
    gear: new Set(),
    torches: START_TORCHES,
    rations: START_RATIONS,
    bandages: START_BANDAGES,
    hasFlask: false,
    questKey: world.questKey,
    quest,
    questDone: false,
    stage: 'go',
    clueRead: false,
    turn: 0,
    kills: 0,
    regionsVisited: new Set([0]),
    log: [],
    banner: null,
    snowstorm: false,
    outcome: null,
    seen: new Set(),
    campNagged: false,
  };

  game.log.push(`Seed ${seed} — ${quest.title}.`);
  game.log.push('Read the carved stone in Region 2. It tells the truth.');
  updateSeen(game);
  return game;
}

// ---- the map ----

export function tileAt(game, x, y) {
  if (x < 0 || y < 0 || x >= 60 || y >= 24) return '#';
  return game.world.grid[y][x];
}

function enemyAt(game, x, y) {
  return game.world.enemies.find((e) => e.alive && e.x === x && e.y === y) ?? null;
}

function itemAt(game, x, y) {
  return game.world.items.find((i) => !i.taken && i.x === x && i.y === y) ?? null;
}

function walkableForPlayer(game, x, y) {
  const t = tileAt(game, x, y);
  if (t === '#' || t === 'T' || t === 'X') return false;
  if (t === '~' && !game.gear.has('rope')) return false;
  return true;
}

function walkableForEnemy(game, x, y) {
  const t = tileAt(game, x, y);
  if (t === '#' || t === 'T' || t === 'X' || t === '~') return false;
  return true;
}

export function sightRadius(game) {
  let r = PLAYER.sight;
  const region = regionOf(game.px, game.py);
  if (REGIONS[region].dark && !game.gear.has('lantern')) r = 4;
  else if (game.gear.has('lantern')) r = 9;
  if (game.snowstorm) r -= 1;
  return r;
}

function updateSeen(game) {
  const r = sightRadius(game);
  for (let y = 0; y < 24; y += 1) {
    for (let x = 0; x < 60; x += 1) {
      if (Math.max(Math.abs(x - game.px), Math.abs(y - game.py)) <= r) game.seen.add(`${x},${y}`);
    }
  }
}

function say(game, line) {
  game.log.push(line);
  if (game.log.length > 7) game.log.shift();
}

// ---- the return journey ----

function stirMountain(game) {
  game.stage = 'return';
  game.snowstorm = true;
  game.banner = { text: 'THE PASS HAS CHANGED', turns: 8 };
  say(game, 'The mountain stirs. Snow closes in behind you.');
  say(game, 'Rockfall blocks the old trail — find another way down.');
  // Rockfalls on the climbing path, in the middle regions — never on a tile
  // that holds an item or a foe, or the rockfall would hide under it.
  const candidates = game.world.pathTiles.filter(([x, y]) => {
    const r = regionOf(x, y);
    if (r < 3 || r > 6 || tileAt(game, x, y) !== '.') return false;
    if (game.world.items.some((i) => !i.taken && i.x === x && i.y === y)) return false;
    if (game.world.enemies.some((e) => e.alive && e.x === x && e.y === y)) return false;
    return true;
  });
  const picks = game.rng.shuffle(candidates).slice(0, 3);
  for (const [x, y] of picks) game.world.grid[y][x] = 'X';
  // New things move into the changed pass.
  const spawn = (kind, idx) => {
    const b = regionBounds(idx);
    for (let tries = 0; tries < 60; tries += 1) {
      const x = game.rng.int(b.x0 + 1, b.x1 - 1);
      const y = game.rng.int(b.y0 + 1, b.y1 - 1);
      if (tileAt(game, x, y) === '.' && !enemyAt(game, x, y) && Math.abs(x - game.px) + Math.abs(y - game.py) > 5) {
        game.world.enemies.push(makeEnemy(kind, x, y));
        return;
      }
    }
  };
  spawn('wraith', 5);
  spawn('wraith', 6);
  spawn('harpy', 7);
}


// ---- turns ----
export function finishQuest(game) {
  game.questDone = true;
  say(game, game.quest.doneLine);
  stirMountain(game);
}

// ---- turns ----

function endPlayerTurn(game) {
  game.turn += 1;
  const region = regionOf(game.px, game.py);
  game.regionsVisited.add(region);
  if (REGIONS[region].cold && !game.gear.has('cloak')) {
    game.st = Math.max(0, game.st - STAMINA.coldPerTurn);
    if (game.turn % 3 === 0) say(game, 'The cold bites. (-1 stamina)');
  }
  if (game.banner) {
    game.banner.turns -= 1;
    if (game.banner.turns <= 0) game.banner = null;
  }
  updateSeen(game);
  enemiesTurn(game);
  if (game.hp <= 0) die(game, 'Your strength gave out on the mountain.');
}

function die(game, cause) {
  if (game.screen === 'over') return;
  game.hp = 0;
  game.screen = 'over';
  game.outcome = {
    result: 'death', cause,
    turns: game.turn, kills: game.kills,
    regions: game.regionsVisited.size,
    quest: game.quest.title, seed: game.seed,
  };
}

function win(game) {
  game.screen = 'over';
  game.outcome = {
    result: 'victory', cause: 'You carried the quest home.',
    turns: game.turn, kills: game.kills,
    regions: game.regionsVisited.size,
    quest: game.quest.title, seed: game.seed,
  };
}

function attackEnemy(game, e) {
  game.st = Math.max(0, game.st - STAMINA.attack);
  e.hp -= PLAYER.attack;
  say(game, `You strike the ${e.name} (${PLAYER.attack} dmg).`);
  if (e.hp <= 0) {
    e.alive = false;
    game.kills += 1;
    say(game, `The ${e.name} falls.`);
    if (game.rng.chance(0.35)) {
      const kind = game.rng.chance(0.5) ? 'ration' : 'bandage';
      if (!itemAt(game, e.x, e.y)) game.world.items.push({ kind, x: e.x, y: e.y, gearKey: null, taken: false });
      say(game, `It dropped something (${kind === 'ration' ? 'ration' : 'bandage'}).`);
    }
    if (e.kind === 'beast' && game.questKey === 'beast' && !game.questDone) {
      say(game, 'The Beast is driven from the summit!');
      finishQuest(game);
    }
  }
}

function stepOnto(game, x, y) {
  game.px = x;
  game.py = y;
  const t = tileAt(game, x, y);
  const item = itemAt(game, x, y);
  if (item) {
    item.taken = true;
    if (item.kind === 'gear') {
      game.gear.add(item.gearKey);
      say(game, `Picked up: ${GEAR[item.gearKey].name} — ${GEAR[item.gearKey].blurb}`);
    } else if (item.kind === 'ration') {
      game.rations = Math.min(9, game.rations + 1);
      say(game, 'Picked up a ration. (E to eat, +6 stamina)');
    } else if (item.kind === 'bandage') {
      game.bandages = Math.min(9, game.bandages + 1);
      say(game, 'Picked up a bandage. (B to use, +6 HP)');
    } else if (item.kind === 'flask') {
      game.hasFlask = true;
      say(game, 'Picked up the Moonwater Flask. It glows faintly.');
    }
  }
  if (t === 'i' && !game.clueRead) {
    game.clueRead = true;
    say(game, `The carving reads: ${clueText(game.questKey)}`);
  }
  if (t === '*') {
    if (game.questKey === 'relic' && !game.questDone) {
      say(game, 'You lift the Sun Relic from the shrine.');
      finishQuest(game);
    } else if (game.questKey === 'curse' && !game.questDone) {
      if (game.hasFlask) {
        say(game, 'You pour the Moonwater over the idol. The curse shatters.');
        finishQuest(game);
      } else {
        say(game, 'The cursed idol stares. It wants Moonwater — the caves, Region 6.');
      }
    } else if (game.questKey === 'beast' && !game.questDone) {
      say(game, 'The shrine is empty. The Beast still holds the summit.');
    }
  }
  if (t === 'C') {
    if (game.questDone) {
      win(game);
      return;
    }
    if (!game.campNagged) {
      game.campNagged = true;
      say(game, 'Base Camp. The mountain waits above — climb, then come home.');
    }
  }
}

// ---- player actions (each costs a turn unless noted) ----

export function actMove(game, dx, dy) {
  if (game.screen !== 'play') return;
  if (game.st <= 0) {
    say(game, 'Exhausted! You must rest (R).');
    actRest(game);
    return;
  }
  const nx = game.px + dx;
  const ny = game.py + dy;
  const foe = enemyAt(game, nx, ny);
  if (foe) {
    attackEnemy(game, foe);
    endPlayerTurn(game);
    return;
  }
  if (!walkableForPlayer(game, nx, ny)) {
    const t = tileAt(game, nx, ny);
    if (t === '~') say(game, 'A chasm gapes. You need a rope to cross it.');
    else if (t === 'X') say(game, 'Rockfall blocks the trail. A pickaxe (U) can clear it.');
    else if (t === 'T') say(game, 'Pines block the way.');
    else say(game, 'The mountain wall does not move.');
    return; // bumping a wall costs no turn
  }
  let cost = STAMINA.move;
  const t = tileAt(game, nx, ny);
  if (t === '=' && !game.gear.has('crampons')) {
    cost = STAMINA.iceNoCrampons;
    if (game.rng.chance(0.25)) {
      game.st = Math.max(0, game.st - cost);
      say(game, 'You slip on the ice and lose your footing!');
      endPlayerTurn(game);
      return;
    }
  }
  game.st = Math.max(0, game.st - cost);
  stepOnto(game, nx, ny);
  if (game.screen === 'play') endPlayerTurn(game);
}

export function actWait(game) {
  if (game.screen !== 'play') return;
  say(game, 'You wait, listening to the mountain...');
  endPlayerTurn(game);
}

export function actRest(game) {
  if (game.screen !== 'play') return;
  game.st = Math.min(game.maxSt, game.st + 4);
  game.hp = Math.min(game.maxHp, game.hp + 2);
  say(game, 'You rest and catch your breath. (+4 stamina, +2 HP)');
  endPlayerTurn(game);
}

export function actTorch(game) {
  if (game.screen !== 'play') return;
  if (game.torches <= 0) {
    say(game, 'No torches left.');
    return;
  }
  game.torches -= 1;
  let scared = 0;
  for (const e of game.world.enemies) {
    if (!e.alive || e.fear !== 'torch') continue;
    if (Math.max(Math.abs(e.x - game.px), Math.abs(e.y - game.py)) <= 3) {
      e.fled = 3;
      scared += 1;
      if (e.kind === 'beast' && game.questKey === 'beast' && !game.questDone) {
        e.alive = false;
        say(game, 'The Beast flees the flame, howling down the far slope!');
        finishQuest(game);
      }
    }
  }
  say(game, scared > 0 ? `You wave the torch — ${scared} creature${scared > 1 ? 's flee' : ' flees'}!` : 'You wave the torch. Nothing near fears it.');
  if (game.screen === 'play') endPlayerTurn(game);
}

export function actEat(game) {
  if (game.screen !== 'play') return;
  if (game.rations <= 0) { say(game, 'No rations left.'); return; }
  game.rations -= 1;
  game.st = Math.min(game.maxSt, game.st + 6);
  say(game, 'You eat a ration. (+6 stamina)');
  endPlayerTurn(game);
}

export function actBandage(game) {
  if (game.screen !== 'play') return;
  if (game.bandages <= 0) { say(game, 'No bandages left.'); return; }
  if (game.hp >= game.maxHp) { say(game, 'You are already hale.'); return; }
  game.bandages -= 1;
  game.hp = Math.min(game.maxHp, game.hp + 6);
  say(game, 'You bind your wounds. (+6 HP)');
  endPlayerTurn(game);
}

export function actPickaxe(game) {
  if (game.screen !== 'play') return;
  if (!game.gear.has('pickaxe')) { say(game, 'You have no pickaxe.'); return; }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (tileAt(game, game.px + dx, game.py + dy) === 'X') {
      game.world.grid[game.py + dy][game.px + dx] = '.';
      say(game, 'You break the rockfall apart. The trail opens again.');
      endPlayerTurn(game);
      return;
    }
  }
  say(game, 'No rockfall in reach.');
}

export function adjacentEnemy(game) {
  for (const e of game.world.enemies) {
    if (!e.alive) continue;
    if (Math.max(Math.abs(e.x - game.px), Math.abs(e.y - game.py)) === 1) return e;
  }
  return null;
}

// ---- enemy turns ----

function enemyStep(game, e) {
  // Goats charge in a straight line; a wall stops them cold.
  if (e.kind === 'goat' && (e.x === game.px || e.y === game.py)) {
    const dist = Math.abs(e.x - game.px) + Math.abs(e.y - game.py);
    if (dist >= 2 && dist <= 4) {
      const dx = Math.sign(game.px - e.x);
      const dy = Math.sign(game.py - e.y);
      let moved = 0;
      for (let s = 0; s < 2; s += 1) {
        const nx = e.x + dx;
        const ny = e.y + dy;
        if (!walkableForEnemy(game, nx, ny) || enemyAt(game, nx, ny) || (nx === game.px && ny === game.py)) {
          if (moved === 0) { e.stunned = 1; say(game, 'The goat charges into the wall, stunned!'); }
          break;
        }
        e.x = nx; e.y = ny; moved += 1;
      }
      return;
    }
  }
  const steps = e.speed;
  for (let s = 0; s < steps; s += 1) {
    if (Math.max(Math.abs(e.x - game.px), Math.abs(e.y - game.py)) <= 1) break;
    let best = null;
    let bestD = Math.max(Math.abs(e.x - game.px), Math.abs(e.y - game.py));
    for (const [dx, dy] of game.rng.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]])) {
      const nx = e.x + dx;
      const ny = e.y + dy;
      if (!walkableForEnemy(game, nx, ny) || enemyAt(game, nx, ny)) continue;
      if (nx === game.px && ny === game.py) continue;
      if (e.fear === 'lantern' && game.gear.has('lantern') && Math.max(Math.abs(nx - game.px), Math.abs(ny - game.py)) <= 3) continue;
      const d = Math.max(Math.abs(nx - game.px), Math.abs(ny - game.py));
      if (d < bestD) { bestD = d; best = [nx, ny]; }
    }
    if (!best) break;
    e.x = best[0]; e.y = best[1];
  }
}

function enemiesTurn(game) {
  for (const e of game.world.enemies) {
    if (!e.alive || game.screen !== 'play') continue;
    if (e.stunned > 0) { e.stunned -= 1; continue; }
    const dist = Math.max(Math.abs(e.x - game.px), Math.abs(e.y - game.py));
    if (e.fled > 0) {
      e.fled -= 1;
      let best = null;
      let bestD = dist;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = e.x + dx;
        const ny = e.y + dy;
        if (!walkableForEnemy(game, nx, ny) || enemyAt(game, nx, ny)) continue;
        const d = Math.max(Math.abs(nx - game.px), Math.abs(ny - game.py));
        if (d > bestD) { bestD = d; best = [nx, ny]; }
      }
      if (best) { e.x = best[0]; e.y = best[1]; }
      continue;
    }
    if (dist <= 1) {
      game.hp -= e.dmg;
      say(game, `The ${e.name} hits you (${e.dmg} dmg).`);
      if (game.hp <= 0) { die(game, `Slain by ${e.name} in Region ${regionOf(game.px, game.py) + 1}.`); return; }
      continue;
    }
    if (dist <= 7) enemyStep(game, e);
    else if (game.rng.chance(0.3)) enemyStep(game, e); // distant wander
  }
}
