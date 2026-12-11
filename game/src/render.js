// Everything the player sees: the ASCII map on a canvas, the side panel with
// seed, region, quest, clue and gear, the encounter box, and the title and
// ending screens. All art is drawn ASCII — no external assets.

import { VIEW, MAP, PANEL, FONT, FONT_SMALL, FONT_BIG, PALETTE, REGIONS } from './config.js';
import { GEAR, GEAR_ORDER, ENEMIES } from './entities.js';
import { tileAt, sightRadius, adjacentEnemy, clueText } from './game.js';
import { regionOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE_COLORS = {
  '#': PALETTE.wall,
  '.': PALETTE.floor,
  ',': PALETTE.muted,
  T: PALETTE.tree,
  '~': PALETTE.chasm,
  '=': PALETTE.ice,
  X: PALETTE.rockfall,
  '*': PALETTE.shrine,
  C: PALETTE.camp,
  i: PALETTE.inscription,
};

const ITEM_COLORS = {
  gear: PALETTE.gear,
  ration: PALETTE.food,
  bandage: PALETTE.bandage,
  flask: PALETTE.flask,
};

const ENEMY_COLORS = {
  goat: '#d8b26a',
  wolf: '#c98a6b',
  troll: '#b08968',
  wraith: PALETTE.wraith,
  harpy: '#e5989b',
  beast: PALETTE.beast,
};

function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = '#222a38';
  ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.round(w * frac)), 12);
  ctx.fillStyle = PALETTE.text;
  ctx.font = FONT_SMALL;
  ctx.fillText(label, x + w + 8, y + 11);
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function drawMap(game) {
    const r = sightRadius(game);
    ctx.font = FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const key = `${x},${y}`;
        const px = MAP.ox + x * MAP.cellW + MAP.cellW / 2;
        const py = MAP.oy + y * MAP.cellH + MAP.cellH / 2;
        const dist = Math.max(Math.abs(x - game.px), Math.abs(y - game.py));
        const t = tileAt(game, x, y);
        if (dist > r && !game.seen.has(key)) continue;
        const lit = dist <= r;
        let glyph = t;
        let color = TILE_COLORS[t] ?? PALETTE.floor;
        const region = regionOf(x, y);
        if ((t === '.' || t === ',') && (region >= 6)) color = lit ? PALETTE.snow : PALETTE.floorDim;
        if (t === '.' && region === 4) color = lit ? '#a8c8d8' : PALETTE.floorDim;
        const item = game.world.items.find((i) => !i.taken && i.x === x && i.y === y);
        if (item) {
          glyph = item.kind === 'gear' ? '!' : item.kind === 'ration' ? '%' : item.kind === 'bandage' ? '&' : '?';
          color = ITEM_COLORS[item.kind];
        }
        const foe = game.world.enemies.find((e) => e.alive && e.x === x && e.y === y);
        if (foe) {
          glyph = foe.glyph;
          color = ENEMY_COLORS[foe.kind];
        }
        if (x === game.px && y === game.py) {
          glyph = '@';
          color = PALETTE.player;
        }
        if (!lit) {
          color = PALETTE.floorDim;
          if (foe || item || x === game.px) continue;
        }
        ctx.fillStyle = color;
        ctx.fillText(glyph, px - 4, py);
      }
    }
    // Region border ticks: faint corners so the nine regions read at a glance.
    ctx.strokeStyle = 'rgba(139,147,163,0.25)';
    ctx.lineWidth = 1;
    for (let rx = 1; rx < 3; rx += 1) {
      const x = MAP.ox + rx * 20 * MAP.cellW;
      ctx.beginPath();
      ctx.moveTo(x, MAP.oy);
      ctx.lineTo(x, MAP.oy + MAP.rows * MAP.cellH);
      ctx.stroke();
    }
    for (let ry = 1; ry < 3; ry += 1) {
      const y = MAP.oy + ry * 8 * MAP.cellH;
      ctx.beginPath();
      ctx.moveTo(MAP.ox, y);
      ctx.lineTo(MAP.ox + MAP.cols * MAP.cellW, y);
      ctx.stroke();
    }
  }

  function drawPanel(game, screen) {
    const x = PANEL.x;
    const w = PANEL.width;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let y = MAP.oy + 4;

    const section = (title) => {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 13px "DejaVu Sans Mono", "Courier New", monospace';
      ctx.fillText(title, x, y);
      y += 18;
      ctx.fillStyle = PALETTE.text;
      ctx.font = FONT_SMALL;
    };
    const text = (line, color) => {
      ctx.fillStyle = color ?? PALETTE.text;
      ctx.fillText(line, x, y);
      y += 16;
    };
    const wrapped = (line, color) => {
      for (const l of wrap(ctx, line, w - 4)) text(l, color);
    };

    const region = regionOf(game.px, game.py);
    section(`REGION ${region + 1} / 9 — ${REGIONS[region].name.toUpperCase()}`);
    wrapped(REGIONS[region].blurb, PALETTE.muted);
    y += 6;

    section('QUEST');
    text(`${game.quest.title}`, PALETTE.gold);
    wrapped(game.quest.goal, PALETTE.text);
    text(game.questDone ? 'STATUS: DONE — GET HOME!' : `STATUS: ${game.stage === 'return' ? 'RETURNING' : 'CLIMBING'}`, game.questDone ? PALETTE.green : PALETTE.cyan);
    y += 4;
    section('CLUE');
    if (game.clueRead) wrapped(clueText(game.questKey), PALETTE.inscription);
    else wrapped('Not found yet — read the carved stone (i) in Region 2.', PALETTE.muted);
    y += 6;

    section('GEAR');
    for (const key of GEAR_ORDER) {
      const got = game.gear.has(key);
      text(`${got ? '[x]' : '[ ]'} ${GEAR[key].name}`, got ? PALETTE.green : PALETTE.muted);
    }
    text(`Torches ${game.torches}   Rations ${game.rations}   Bandages ${game.bandages}${game.hasFlask ? '   Flask ✓' : ''}`, PALETTE.text);
    y += 6;

    section('VITALS');
    bar(ctx, x, y, 180, game.hp / game.maxHp, '#e5534b', `HP ${game.hp}/${game.maxHp}`);
    y += 22;
    bar(ctx, x, y, 180, game.st / game.maxSt, '#58a6ff', `ST ${game.st}/${game.maxSt}`);
    y += 26;

    const foe = adjacentEnemy(game);
    const showEncounter = foe && screen === 'play';
    if (showEncounter) {
      section('ENCOUNTER — CHOOSE!');
      text(`${foe.name}  HP ${foe.hp}/${foe.maxHp}  DMG ${foe.dmg}`, PALETTE.enemy);
      wrapped(ENEMIES[foe.kind].tactic, PALETTE.text);
      text('[bump] Fight   [T] Torch   [.] Wait   [R] Rest', PALETTE.gold);
      y += 6;
    }

    section('LOG');
    for (const line of game.log.slice(showEncounter ? -3 : -4)) wrapped(line, PALETTE.muted);
  }

  function drawTopBar(game) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('WHEN THE MOUNTAIN CALLS', 16, 26);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = FONT_SMALL;
    ctx.textAlign = 'right';
    const region = regionOf(game.px, game.py);
    ctx.fillText(`SEED ${game.seed}   REGION ${region + 1}/9   TURN ${game.turn}   KILLS ${game.kills}`, 1264, 26);
    ctx.textAlign = 'left';
  }

  function drawBottomBar() {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = FONT_SMALL;
    ctx.fillText('Move: WASD / arrows    Wait: .    Rest: R    Torch: T    Eat: E    Bandage: B    Pickaxe: U    New run: N', 16, 642);
    ctx.font = '11px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText('Legend: @ you   g goat   w wolf   O troll   W wraith   H harpy   B BEAST   ! gear   % food   & aid   # wall   T pine   ~ chasm   = ice   X rockfall   C camp   * shrine   i clue   ? flask', 16, 662);
    ctx.font = FONT_SMALL;
    ctx.fillText('Original ASCII art — no external assets. A love letter to classic roguelikes. Credit: built by Maren for make.fun.', 16, 682);
    ctx.fillText('Nine regions. One quest. One way down. Death ends the run.', 16, 702);
  }

  function drawBanner(game) {
    if (!game.banner) return;
    // Over the map's bottom band only, never over the side panel or the
    // player's ground: the descent plays out in the upper rows.
    ctx.fillStyle = 'rgba(14,18,24,0.85)';
    ctx.fillRect(100, 536, 680, 64);
    ctx.strokeStyle = PALETTE.banner;
    ctx.strokeRect(100, 536, 680, 64);
    ctx.fillStyle = PALETTE.banner;
    ctx.font = FONT_BIG;
    ctx.textAlign = 'center';
    ctx.fillText(game.banner.text, 440, 578);
    ctx.textAlign = 'left';
  }

  function drawTitle(game) {
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.snow;
    ctx.font = '20px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.textAlign = 'left';
    const mountain = [
      '                 /\\',
      '                /  \\',
      '               /    \\',
      '              /      \\',
      '             /        \\',
      '            /          \\        /\\',
      '           /            \\      /  \\',
      '          /              \\    /    \\',
      '         /________________\\  /______\\',
    ];
    // One block, left-aligned, so the peaks line up instead of zig-zagging.
    const charW = ctx.measureText('M').width;
    const widest = Math.max(...mountain.map((line) => line.length));
    const artX = 640 - (widest * charW) / 2;
    mountain.forEach((line, i) => ctx.fillText(line, artX, 96 + i * 24));
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 44px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText('WHEN THE MOUNTAIN CALLS', 640, 340);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText('— The ASCII Roguelike —', 640, 378);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = FONT_SMALL;
    ctx.fillText(`Seed ${game.seed}  •  Quest: ${game.quest.title}  •  Nine regions, one @ adventurer`, 640, 420);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Climb to the summit. Settle the quest. Come home alive.', 640, 452);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText('Press ENTER to climb', 640, 510);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = FONT_SMALL;
    ctx.fillText('WASD / arrows move   . wait   R rest   T torch   E eat   B bandage   U pickaxe', 640, 556);
    ctx.fillText('Original ASCII art — no external assets. Built with plain canvas + monospace type.', 640, 588);
    ctx.fillText('A love letter to classic roguelikes. Credit: built by Maren for make.fun.', 640, 612);
    ctx.textAlign = 'left';
  }

  function drawOver(game) {
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const o = game.outcome;
    const won = o.result === 'victory';
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? PALETTE.green : PALETTE.red;
    ctx.font = 'bold 44px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText(won ? 'THE QUEST IS HOME' : 'THE MOUNTAIN KEEPS YOU', 640, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText(won ? 'You stood on the summit — and you came back down.' : o.cause, 640, 200);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = FONT_SMALL;
    const lines = [
      `Quest: ${o.quest}`,
      `Seed ${o.seed}   •   Turns ${o.turns}   •   Foes slain ${o.kills}   •   Regions reached ${o.regions} / 9`,
      `Outcome: ${won ? 'VICTORY — the relic, the curse or the beast is settled, and you lived.' : 'DEATH — the run ends here. A new mountain waits.'}`,
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 260 + i * 26));
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillText('Press ENTER for a new mountain (new seed)', 640, 380);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = FONT_SMALL;
    ctx.fillText('Original ASCII art — no external assets. Credit: built by Maren for make.fun.', 640, 430);
    ctx.textAlign = 'left';
  }

  function draw(game, screen) {
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) { drawTitle(game); return; }
    if (screen === SCREEN_OVER) { drawOver(game); return; }
    drawTopBar(game);
    drawMap(game);
    drawPanel(game, screen);
    drawBottomBar();
    drawBanner(game);
  }

  return { draw };
}
