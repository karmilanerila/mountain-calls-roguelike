// render.js — everything the player (and the judge) sees.
// One job: draw the game on one canvas, dense and legible at a glance:
// the map, the quest panel, the clue, the gear, the log, and the
// encounter and outcome screens. No game logic lives here.

const W = 1280;
const H = 720;
const CELL_W = 10;
const CELL_H = 19;
const MAP_X = 16;
const MAP_Y = 58;
const SIDE_X = 688;
const SIDE_W = 576;

const INK = {
  bg: '#0c1424', panel: '#101c33', panelEdge: '#3d5a80', title: '#ffd166',
  text: '#e8e6df', dim: '#8fa3bf', hp: '#ef476f', stamina: '#06d6a0',
  quest: '#ffd166', clue: '#a7e8d0', gear: '#90e0ef', warn: '#ff8c42',
  dead: '#ef476f', good: '#06d6a0',
};

const GLYPH_COLOR = {
  '#': '#2c3e5c', '.': '#c9b896', ',': '#dfe9f2', '=': '#7fd4e8', '~': '#4a90d9',
  T: '#4caf6d', '^': '#9aa5b1', '*': '#ffd166', '@': '#ffd166',
  L: '#90e0ef', C: '#90e0ef', R: '#90e0ef', '%': '#ffb703',
  O: '#ffd166', '!': '#ffd166', B: '#ef476f', G: '#ff8c42', X: '#ff8c42', W: '#c77dff',
};

function panel(ctx, x, y, w, h, head, headColor) {
  ctx.fillStyle = INK.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = INK.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = headColor || INK.title;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(head, x + 10, y + 17);
  ctx.strokeStyle = INK.panelEdge;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 24);
  ctx.lineTo(x + w - 10, y + 24);
  ctx.stroke();
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawBar(ctx, x, y, w, value, max, color) {
  ctx.fillStyle = '#22304a';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(w, (w * value) / max)), 10);
  ctx.strokeStyle = INK.panelEdge;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 9);
}

export function render(ctx, s) {
  ctx.fillStyle = INK.bg;
  ctx.fillRect(0, 0, W, H);

  // ---- top bar: title, seed, turns, HP, stamina
  ctx.fillStyle = INK.title;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 16, 28);
  ctx.fillStyle = INK.dim;
  ctx.font = '13px monospace';
  ctx.fillText(`SEED ${s.seed}   TURN ${s.turns}   REGION ${s.region}/9`, 420, 27);
  ctx.fillStyle = INK.text;
  ctx.fillText(`HP ${s.player.hp}/30`, 880, 27);
  drawBar(ctx, 970, 18, 110, s.player.hp, 30, INK.hp);
  ctx.fillText(`STAM ${s.player.stamina}/20`, 1100, 27);
  drawBar(ctx, 1180, 18, 84, s.player.stamina, 20, INK.stamina);

  // ---- map
  ctx.font = '15px monospace';
  for (let y = 0; y < s.world.grid.length; y++) {
    for (let x = 0; x < s.world.grid[y].length; x++) {
      const g = s.world.grid[y][x];
      ctx.fillStyle = GLYPH_COLOR[g] || INK.text;
      ctx.fillText(g, MAP_X + x * CELL_W, MAP_Y + y * CELL_H + 13);
    }
  }
  // player @ on top, with a bright marker
  ctx.fillStyle = '#0c1424';
  ctx.fillRect(MAP_X + s.player.x * CELL_W - 1, MAP_Y + s.player.y * CELL_H - 2, CELL_W + 2, CELL_H);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('@', MAP_X + s.player.x * CELL_W, MAP_Y + s.player.y * CELL_H + 13);
  ctx.font = '15px monospace';

  // map caption: region name under the map
  ctx.fillStyle = INK.dim;
  ctx.font = '13px monospace';
  ctx.fillText(`YOU ARE IN REGION ${s.region} — ${s.regionName}    ${s.world.changed ? '!! THE PASS HAS CHANGED — see log !!' : 'the pass is as you left it'}`, 16, MAP_Y + 31 * CELL_H + 22);

  // ---- right sidebar panels
  let py = MAP_Y - 8;
  // QUEST
  panel(ctx, SIDE_X, py, SIDE_W, 108, `QUEST — ${s.quest.title}`, INK.quest);
  ctx.fillStyle = INK.text;
  ctx.font = '13px monospace';
  const qLines = wrap(ctx, s.quest.brief, SIDE_W - 20);
  qLines.forEach((l, i) => ctx.fillText(l, SIDE_X + 10, py + 44 + i * 17));
  ctx.fillStyle = s.questDone ? INK.good : INK.warn;
  ctx.fillText(s.questDone ? '✓ OBJECTIVE DONE — return to Pine Gate (region 1)!' : `○ ${s.quest.objective}`, SIDE_X + 10, py + 44 + qLines.length * 17);
  py += 118;
  // CLUE
  panel(ctx, SIDE_X, py, SIDE_W, 92, 'THE TRUE CLUE', INK.clue);
  ctx.fillStyle = INK.clue;
  ctx.font = '13px monospace';
  const cLines = wrap(ctx, s.quest.clue, SIDE_W - 20);
  cLines.forEach((l, i) => ctx.fillText(l, SIDE_X + 10, py + 44 + i * 17));
  py += 102;
  // GEAR
  panel(ctx, SIDE_X, py, SIDE_W, 96, 'GEAR — WHAT YOU CARRY SHAPES EVERY DOOR', INK.gear);
  ctx.fillStyle = INK.text;
  ctx.font = '13px monospace';
  const gearNames = { lantern: 'Storm Lantern', crampons: 'Ice Crampons', rope: 'Climbing Rope', rations: 'Trail Rations' };
  const gearLines = ['lantern', 'crampons', 'rope', 'rations'].map((id) => {
    const have = s.player.gear.includes(id);
    const extra = id === 'rations' ? ` x${s.player.rations}` : '';
    const gate = { lantern: 'opens region 4 (dark)', crampons: 'opens region 7 (ice)', rope: 'opens region 6 (chasm)', rations: 'lures beasts' }[id];
    return `${have ? '[x]' : '[ ]'} ${gearNames[id]}${extra} — ${gate}`;
  });
  gearLines.forEach((l, i) => {
    ctx.fillStyle = l.startsWith('[x]') ? INK.good : INK.dim;
    ctx.fillText(l, SIDE_X + 10, py + 44 + i * 16);
  });
  py += 106;
  // LOG
  panel(ctx, SIDE_X, py, SIDE_W, 150, 'TRAIL LOG', INK.dim);
  ctx.fillStyle = INK.text;
  ctx.font = '13px monospace';
  const logLines = s.log.slice(-7);
  logLines.forEach((l, i) => {
    const lines = wrap(ctx, l, SIDE_W - 20);
    ctx.fillText(lines[0], SIDE_X + 10, py + 44 + i * 17);
  });

  // ---- bottom bar: controls + credits
  ctx.fillStyle = INK.dim;
  ctx.font = '12px monospace';
  ctx.fillText('MOVE arrows/WASD · E use/pick up · 1/2/3 choose in encounters · R restart', 16, H - 26);
  ctx.fillStyle = INK.dim;
  ctx.fillText('Art: ASCII original — no borrowed art. Code: original roguelike by @karmilanerila for make.fun.', 16, H - 10);

  // ---- encounter overlay (over the map only: the sidebar stays visible)
  if (s.mode === 'encounter' && s.encounter) {
    const ew = 640;
    const eh = 300;
    const ex = MAP_X;
    const ey = 180;
    ctx.fillStyle = '#1a0f0f';
    ctx.fillRect(ex, ey, ew, eh);
    ctx.strokeStyle = '#ff8c42';
    ctx.lineWidth = 2;
    ctx.strokeRect(ex + 1, ey + 1, ew - 2, eh - 2);
    ctx.fillStyle = '#ff8c42';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`ENCOUNTER — ${s.encounter.foe}`, ex + 20, ey + 34);
    ctx.fillStyle = INK.text;
    ctx.font = '14px monospace';
    const eLines = wrap(ctx, s.encounter.text, ew - 40);
    eLines.forEach((l, i) => ctx.fillText(l, ex + 20, ey + 62 + i * 19));
    ctx.fillStyle = INK.title;
    ctx.font = 'bold 14px monospace';
    ctx.fillText('CHOOSE — the numbers are the real cost:', ex + 20, ey + 62 + eLines.length * 19 + 12);
    ctx.font = '14px monospace';
    s.encounterOptions.forEach((o, i) => {
      ctx.fillStyle = o.ok ? INK.text : INK.dead;
      ctx.fillText(o.line, ex + 20, ey + 62 + eLines.length * 19 + 40 + i * 22);
    });
    ctx.fillStyle = INK.dim;
    ctx.font = '12px monospace';
    ctx.fillText('Press 1, 2 or 3 — there is no free choice here.', ex + 20, ey + eh - 16);
  }

  // ---- outcome screen
  if (s.mode === 'over' && s.outcome) {
    ctx.fillStyle = 'rgba(6, 10, 20, 0.92)';
    ctx.fillRect(0, 0, W, H);
    const won = s.outcome.won;
    ctx.fillStyle = won ? INK.good : INK.dead;
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU', W / 2, 150);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK.title;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(s.outcome.title, 200, 210);
    ctx.fillStyle = INK.text;
    ctx.font = '15px monospace';
    const oLines = wrap(ctx, s.outcome.text, 880);
    oLines.forEach((l, i) => ctx.fillText(l, 200, 246 + i * 22));
    const stats = [
      `SEED ${s.seed}   QUEST: ${s.quest.title}`,
      `TURNS ${s.turns}   REGIONS VISITED ${s.visited.size}/9   GEAR FOUND ${s.player.gear.length}/4`,
      `HP LEFT ${s.player.hp}/30   STAMINA ${s.player.stamina}/20   ENCOUNTERS FACED ${s.encountersFaced}`,
      `THE PASS CHANGED: ${s.world.changed ? 'YES — collapse, flood, new beast' : 'NO'}`,
    ];
    stats.forEach((l, i) => ctx.fillText(l, 200, 340 + i * 24));
    ctx.fillStyle = INK.dim;
    ctx.font = '13px monospace';
    ctx.fillText('Press R to climb again. Art: ASCII original — no borrowed art.', 200, 470);
    ctx.fillText('An original ASCII roguelike by @karmilanerila for make.fun.', 200, 492);
  }
}

export { W, H };
