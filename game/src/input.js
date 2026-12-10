// input.js — keyboard turns for When the Mountain Calls.
// One job: turn a keypress into one game turn — move, pick up gear,
// trigger encounters, use the quest object, restart. It owns no
// rendering and no map building.

import { regionOf, REGION_GATES, changePass } from './world.js';
import { questDone } from './quest.js';
import { resolveEncounter, optionCosts } from './encounter.js';

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

function pickupGear(state) {
  const g = state.world.gear.find((item) => !item.taken && item.x === state.player.x && item.y === state.player.y);
  if (!g) return;
  g.taken = true;
  state.world.grid[g.y][g.x] = state.world.floors[g.region];
  state.player.gear.push(g.id);
  if (g.id === 'rations') state.player.rations = 3;
  log(state, `Picked up ${g.name} — ${g.note}.`);
}

function enterRegion(state, nx, ny) {
  const fromRegion = state.region;
  const toRegion = regionOf(nx, ny);
  if (toRegion === 0 || toRegion === fromRegion) return true;
  const gate = REGION_GATES[toRegion];
  if (gate && !state.player.gear.includes(gate.gear)) {
    state.player.hp = Math.max(0, state.player.hp - gate.cost);
    log(state, `${gate.why} (−${gate.cost} HP, now ${state.player.hp}/30). Find the ${gate.gear} first.`);
    if (state.player.hp <= 0) die(state, 'You died in the dark, cold and alone.');
    return false;
  }
  return true;
}

function move(state, dx, dy) {
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (nx < 0 || ny < 0 || nx >= state.world.grid[0].length || ny >= state.world.grid.length) return;
  const cell = state.world.grid[ny][nx];
  if (cell === '#' || cell === 'X') {
    log(state, cell === 'X' ? 'Rubble blocks the way — the pass has changed.' : 'Solid rock. No way through.');
    return;
  }
  // An unfinished encounter bars the cell until it is faced.
  const enc = state.world.encounters.find((e) => !e.done && e.x === nx && e.y === ny);
  if (enc) {
    state.mode = 'encounter';
    state.encounter = enc;
    state.encounterOptions = optionCosts(enc, state.player);
    log(state, `${enc.foe} blocks the trail! Choose: FIGHT, LURE or SNEAK.`);
    return;
  }
  if (!enterRegion(state, nx, ny)) return;
  state.player.x = nx;
  state.player.y = ny;
  state.turns += 1;
  const region = regionOf(nx, ny);
  if (region !== 0 && region !== state.region) {
    state.region = region;
    state.visited.add(region);
    log(state, `Region ${region}/9 — ${regionName(state, region)}.`);
  }
  if (cell === '~') {
    state.player.stamina = Math.max(0, state.player.stamina - 1);
    log(state, 'Waist-deep flood water — slow going (−1 STAMINA).');
  } else if (state.player.stamina < 20 && state.turns % 5 === 0) {
    state.player.stamina = Math.min(20, state.player.stamina + 1);
  }
  pickupGear(state);
  if (state.player.hp <= 0) die(state, 'Your strength gave out on the trail.');
}

function regionName(state, n) {
  return ['Pine Gate', 'Goat Trail', 'Frozen Falls', 'Lantern Deep', 'Collapsed Stair', 'Chasm Crossing', 'Ice Shelf', "Beast's Den", 'Summit Shrine'][n - 1];
}

function use(state) {
  const done = questDone(state);
  if (done) {
    state.questDone = true;
    log(state, done);
    const changes = changePass(state.world, state.rng);
    log(state, '!! THE PASS HAS CHANGED on your way back !!');
    for (const c of changes) log(state, c);
    return;
  }
  const g = state.world.gear.find((item) => !item.taken && item.x === state.player.x && item.y === state.player.y);
  if (g) {
    pickupGear(state);
    return;
  }
  log(state, 'Nothing to use here. The quest waits ahead.');
}

function die(state, text) {
  state.mode = 'over';
  state.outcome = { won: false, title: 'DEATH ENDS THE RUN', text };
}

function win(state) {
  state.mode = 'over';
  state.outcome = {
    won: true,
    title: 'QUEST COMPLETE — YOU CAME HOME',
    text: `You carried ${state.quest.kind === 'relic' ? 'the Sunken Bell' : state.quest.kind === 'curse' ? 'the broken curse' : 'the driven-out beast'} back through a changed pass and out of Pine Gate. The mountain called. You answered — and you came home.`,
  };
}

export function handleKey(state, key) {
  if (key === 'r' || key === 'R') {
    state.restart();
    return;
  }
  if (state.mode === 'over') return;
  if (state.mode === 'encounter') {
    if (key === '1' || key === '2' || key === '3') {
      const enc = state.encounter;
      const result = resolveEncounter(enc, key, state.player, state.rng);
      state.turns += 1;
      log(state, result.text);
      if (result.ok) {
        enc.done = true;
        state.world.grid[enc.y][enc.x] = '.';
        state.encountersFaced += 1;
      }
      state.mode = 'play';
      state.encounter = null;
      state.encounterOptions = [];
      if (state.player.hp <= 0) die(state, 'The encounter ended you.');
    }
    return;
  }
  if (key === 'e' || key === 'E') {
    use(state);
    state.turns += 1;
    return;
  }
  const step = MOVES[key];
  if (step) {
    move(state, step[0], step[1]);
    // Coming home with the quest done ends the run in victory.
    if (state.questDone && state.mode === 'play'
      && state.player.x === state.world.exit.x && state.player.y === state.world.exit.y) {
      win(state);
    }
  }
}
