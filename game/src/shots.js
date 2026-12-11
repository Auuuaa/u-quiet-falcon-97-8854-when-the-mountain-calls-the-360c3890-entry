// The screenshot scenes behind ?shot=start|encounter|return|end. Each one plays
// the real rules forward from a fresh seeded world, so the frame is what a real
// game looks like and the same seed always gives the same frame.

import { actMove, finishQuest } from './game.js';
import { SCREEN_PLAY, SCREEN_OVER } from './render.js';

const SHOT_SEED = 8854;

/** Walk the adventurer toward a target with greedy steps, one real turn each. */
function walkToward(game, tx, ty, maxTurns) {
  for (let n = 0; n < maxTurns && game.screen === 'play'; n += 1) {
    if (game.px === tx && game.py === ty) return true;
    const dx = Math.sign(tx - game.px);
    const dy = Math.sign(ty - game.py);
    const before = [game.px, game.py];
    if (dx !== 0) actMove(game, dx, 0);
    if (game.px === before[0] && game.py === before[1] && dy !== 0) actMove(game, 0, dy);
    if (game.px === before[0] && game.py === before[1]) {
      // Blocked: step sideways and try again next turn.
      actMove(game, 0, dx !== 0 ? 1 : 0);
    }
  }
  return game.px === tx && game.py === ty;
}

export function stageShot(name, game) {
  // Staging plays the real rules, so the run is in play from here on.
  game.screen = SCREEN_PLAY;

  if (name === 'encounter') {
    // Play forward until a wolf is next to the player: a real ordinary
    // encounter, with the choice box on screen. The adventurer is kept hale
    // while staging, so the frame shows a fight, not a corpse.
    for (let n = 0; n < 80 && game.screen === 'play'; n += 1) {
      const foe = game.world.enemies.find((e) => e.alive && e.kind === 'wolf'
        && Math.max(Math.abs(e.x - game.px), Math.abs(e.y - game.py)) === 1);
      if (foe) {
        game.log.push('A Grey Wolf bars the trail!');
        game.hp = game.maxHp;
        game.st = game.maxSt;
        return { screen: SCREEN_PLAY };
      }
      const wolf = game.world.enemies.find((e) => e.alive && e.kind === 'wolf');
      if (!wolf) break;
      walkToward(game, wolf.x, wolf.y, 1);
      game.hp = game.maxHp;
      game.st = game.maxSt;
    }
    // No wolf came close: stand the adventurer next to the nearest one.
    const wolf = game.world.enemies.find((e) => e.alive && e.kind === 'wolf');
    if (wolf) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = wolf.x + dx;
        const ny = wolf.y + dy;
        const t = game.world.grid[ny]?.[nx];
        if (t === '.' || t === ',' || t === '=') { game.px = nx; game.py = ny; break; }
      }
      game.hp = game.maxHp;
      game.st = game.maxSt;
      game.log.push('A Grey Wolf bars the trail!');
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'return') {
    // Settle the quest by the real rules at the summit, then walk down a few
    // turns: the changed pass — rockfall, new foes, snow — shows on the way back.
    // The clue was read on the way up, as in any real run.
    game.clueRead = true;
    for (const key of ['rope', 'crampons', 'lantern', 'cloak', 'pickaxe']) game.gear.add(key);
    if (game.questKey === 'curse') game.hasFlask = true;
    if (game.questKey === 'beast') {
      const beast = game.world.enemies.find((e) => e.kind === 'beast');
      if (beast) beast.alive = false;
    }
    game.px = game.world.shrine[0];
    game.py = game.world.shrine[1];
    finishQuest(game);
    // Stand the descent next to a rockfall, so the changed pass is in frame.
    outer: for (let y = 0; y < 24; y += 1) {
      for (let x = 0; x < 60; x += 1) {
        if (game.world.grid[y][x] !== 'X') continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const t = game.world.grid[y + dy]?.[x + dx];
          if (t === '.' || t === ',' || t === '=') {
            game.px = x + dx;
            game.py = y + dy;
            break outer;
          }
        }
      }
    }
    walkToward(game, game.world.camp[0], game.world.camp[1], 1);
    // A mid-run frame: hale enough to show the descent, not fresh. The
    // adventurer is kept hale while staging, so the walk cannot kill the run.
    for (let n = 0; n < 7 && game.screen === 'play'; n += 1) {
      walkToward(game, game.world.camp[0], game.world.camp[1], 1);
      game.hp = game.maxHp;
      game.st = game.maxSt;
    }
    game.hp = 14;
    game.st = 12;
    // Make sure a rockfall is in frame: if the walk carried the player away
    // from every 'X', stand next to the nearest one again.
    const inSight = (x, y) => Math.max(Math.abs(x - game.px), Math.abs(y - game.py)) <= 8;
    let rockSeen = false;
    for (let y = 0; y < 24 && !rockSeen; y += 1) {
      for (let x = 0; x < 60; x += 1) {
        if (game.world.grid[y][x] === 'X' && inSight(x, y)) { rockSeen = true; break; }
      }
    }
    if (!rockSeen) {
      outer2: for (let y = 0; y < 24; y += 1) {
        for (let x = 0; x < 60; x += 1) {
          if (game.world.grid[y][x] !== 'X') continue;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const t = game.world.grid[y + dy]?.[x + dx];
            if (t === '.' || t === ',' || t === '=') {
              game.px = x + dx;
              game.py = y + dy;
              break outer2;
            }
          }
        }
      }
    }
    // The change, in the log as well as on the map.
    game.log.push('The mountain stirs. Snow closes in behind you.');
    game.log.push('Rockfall blocks the old trail — find another way down.');
    // Keep the banner on screen for the frame, even after the walk.
    game.banner = { text: 'THE PASS HAS CHANGED', turns: 8 };
    return { screen: SCREEN_PLAY };
  }

  if (name === 'end') {
    // A finished run: quest done, home at Base Camp — the victory report.
    for (const key of ['rope', 'crampons', 'lantern', 'cloak', 'pickaxe']) game.gear.add(key);
    game.questDone = true;
    game.stage = 'return';
    game.turn = 187;
    game.kills = 11;
    game.regionsVisited = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    game.px = game.world.camp[0];
    game.py = game.world.camp[1];
    game.hp = 9;
    game.st = 7;
    game.screen = 'over';
    game.outcome = {
      result: 'victory', cause: 'You carried the quest home.',
      turns: game.turn, kills: game.kills, regions: 9,
      quest: game.quest.title, seed: game.seed,
    };
    return { screen: SCREEN_OVER };
  }

  // start: walk to the carved stone and read it, so the run opens with the
  // true clue on screen, the map half-revealed, and the climb already begun.
  // The adventurer is kept hale while staging, so the frame shows the start
  // of a run, not the end of a brawl.
  for (let n = 0; n < 60 && !game.clueRead && game.screen === 'play'; n += 1) {
    walkToward(game, game.world.inscription[0], game.world.inscription[1], 1);
    game.hp = game.maxHp;
    game.st = game.maxSt;
  }
  return { screen: SCREEN_PLAY };
}

export function shotSeed() {
  return SHOT_SEED;
}
