// main.js — the game's state machine and bootstrap.
// One job: build a fresh run from a seed, wire keyboard input to the
// renderer, and offer the ?shot= states the screenshots are taken from.
// The game logic lives in world.js, quest.js, encounter.js, input.js;
// the drawing lives in render.js.

import { makeRng } from './rng.js';
import { buildWorld, regionOf, REGION_NAMES } from './world.js';
import { pickQuest } from './quest.js';
import { render } from './render.js';
import { handleKey } from './input.js';

const params = new URLSearchParams(location.search);
const SEED = params.get('seed') || '20261210';

function newState() {
  const rng = makeRng(SEED);
  const quest = pickQuest(rng);
  const world = buildWorld(rng, quest);
  const state = {
    seed: SEED,
    rng,
    quest,
    world,
    player: { x: world.start.x, y: world.start.y, hp: 30, stamina: 20, gear: [], rations: 0 },
    region: 1,
    regionName: REGION_NAMES[0],
    visited: new Set([1]),
    turns: 0,
    log: [
      `Seed ${SEED}. The mountain called. You answered.`,
      `Quest: ${quest.title}.`,
      'Find gear in the pass — it opens the dangerous regions.',
    ],
    mode: 'play',
    encounter: null,
    encounterOptions: [],
    questDone: false,
    outcome: null,
    encountersFaced: 0,
    restart() {
      const fresh = newState();
      Object.assign(state, fresh, { restart: state.restart });
      setupShot(state);
      draw();
    },
  };
  return state;
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = newState();

function draw() {
  state.regionName = REGION_NAMES[state.region - 1];
  render(ctx, state);
}

// ---- ?shot= setups: deterministic states for screenshots, built by
// driving the game's own functions (move, use, encounter) — never by
// drawing a picture of a state the game cannot reach.
function setupShot(s) {
  const shot = params.get('shot');
  if (!shot || shot === 'start') return;
  // Give the hero the gear a real run would have found by then.
  const giveGear = (id) => {
    const g = s.world.gear.find((item) => item.id === id);
    if (g && !g.taken) {
      g.taken = true;
      s.world.grid[g.y][g.x] = s.world.floors[g.region];
      s.player.gear.push(id);
      if (id === 'rations') s.player.rations = 3;
    }
  };
  if (shot === 'encounter') {
    giveGear('rations');
    const goat = s.world.encounters[0];
    s.player.x = goat.x - 1;
    s.player.y = goat.y;
    s.region = regionOf(goat.x, goat.y);
    s.visited.add(s.region);
    s.turns = 14;
    handleKey(s, 'd'); // step into the goat: the encounter opens
    return;
  }
  if (shot === 'return' || shot === 'end') {
    giveGear('lantern');
    giveGear('crampons');
    giveGear('rope');
    giveGear('rations');
    s.player.hp = 24;
    s.player.stamina = 14;
    s.turns = 87;
    // The run met the goat on the way up and lured it off with a ration.
    const goat = s.world.encounters[0];
    s.player.x = goat.x - 1;
    s.player.y = goat.y;
    handleKey(s, 'd');
    handleKey(s, '2');
    // Finish the quest the honest way: stand on its object, press E.
    s.player.x = s.world.relicSpot.x;
    s.player.y = s.world.relicSpot.y;
    s.region = s.quest.targetRegion;
    s.visited = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    handleKey(s, 'e');
    if (shot === 'return') {
      // Mid-way home through the changed pass: region 8, past the flood.
      const r8 = s.world.rects[7];
      s.player.x = r8.cx - 2;
      s.player.y = r8.cy;
      s.region = 8;
      s.turns = 104;
      s.log.push('The way back is not the way in. The pass has changed.');
      return;
    }
    // shot=end: walk home onto the exit and the run ends in victory.
    s.player.x = s.world.exit.x + 1;
    s.player.y = s.world.exit.y;
    s.region = 1;
    handleKey(s, 'a');
  }
}

setupShot(state);
draw();

window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
    event.preventDefault();
  }
  handleKey(state, event.key);
  draw();
});

// Exposed for automated play-testing only: the live state, never a cheat.
window.__game = state;
window.__shot = params.get('shot') || 'start';
