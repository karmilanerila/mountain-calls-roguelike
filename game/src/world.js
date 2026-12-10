// world.js — the seeded mountain pass: nine connected regions.
// One job: build the map grid, place gear and encounters, and describe
// how the pass changes on the return journey. No rendering, no input.

export const REGION_NAMES = [
  'Pine Gate', 'Goat Trail', 'Frozen Falls',
  'Lantern Deep', 'Collapsed Stair', 'Chasm Crossing',
  'Ice Shelf', "Beast's Den", 'Summit Shrine',
];

// Danger each region guards behind: the gear that opens it, and the
// price of entering without it.
export const REGION_GATES = {
  4: { gear: 'lantern', cost: 8, why: 'DARK: no lantern, you stumble blind' },
  6: { gear: 'rope', cost: 10, why: 'CHASM: no rope, the crossing bites' },
  7: { gear: 'crampons', cost: 8, why: 'ICE: no crampons, you slide and fall' },
};

const ROOM_W = 20;
const ROOM_H = 9;
const GAP = 2; // corridor width between neighbouring rooms

export const MAP_W = ROOM_W * 3 + GAP * 2; // 64
export const MAP_H = ROOM_H * 3 + GAP * 2; // 31

function regionRect(n) {
  const col = (n - 1) % 3;
  const row = Math.floor((n - 1) / 3);
  return {
    x: col * (ROOM_W + GAP),
    y: row * (ROOM_H + GAP),
    w: ROOM_W,
    h: ROOM_H,
    cx: col * (ROOM_W + GAP) + Math.floor(ROOM_W / 2),
    cy: row * (ROOM_H + GAP) + Math.floor(ROOM_H / 2),
  };
}

export function regionOf(x, y) {
  for (let n = 1; n <= 9; n++) {
    const r = regionRect(n);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return n;
  }
  return 0; // corridor
}

function carveRoom(grid, r, floorGlyph) {
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) {
      grid[y][x] = floorGlyph;
    }
  }
}

function carveH(grid, x0, x1, y) {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) grid[y][x] = '.';
}

function carveV(grid, y0, y1, x) {
  for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) grid[y][x] = '.';
}

// The pass is a chain 1-2-3-6-5-4-7-8-9 with two shortcuts, so every
// region is reachable and the route itself tells a story.
const LINKS = [
  [1, 2], [2, 3], [3, 6], [6, 5], [5, 4], [4, 7], [7, 8], [8, 9],
  [2, 5], [5, 8],
];

export function buildWorld(rng, quest) {
  const grid = [];
  for (let y = 0; y < MAP_H; y++) grid.push(new Array(MAP_W).fill('#'));

  const floors = { 1: '.', 2: '.', 3: ',', 4: '.', 5: '.', 6: '.', 7: '=', 8: '.', 9: '.' };
  const rects = [];
  for (let n = 1; n <= 9; n++) {
    const r = regionRect(n);
    rects.push(r);
    carveRoom(grid, r, floors[n]);
  }
  for (const [a, b] of LINKS) {
    const ra = rects[a - 1];
    const rb = rects[b - 1];
    if (ra.cy === rb.cy) carveH(grid, ra.cx, rb.cx, ra.cy);
    else if (ra.cx === rb.cx) carveV(grid, ra.cy, rb.cy, ra.cx);
    else {
      carveH(grid, ra.cx, rb.cx, ra.cy);
      carveV(grid, ra.cy, rb.cy, rb.cx);
    }
  }

  // Decor: a few boulders and pines inside rooms, never on doors.
  for (let n = 1; n <= 9; n++) {
    const r = rects[n - 1];
    const count = rng.int(4, 8);
    for (let i = 0; i < count; i++) {
      const x = rng.int(r.x + 1, r.x + r.w - 2);
      const y = rng.int(r.y + 1, r.y + r.h - 2);
      if (grid[y][x] === floors[n]) grid[y][x] = rng.pick(['^', 'T', '*']);
    }
  }

  // Gear the pass hides: lantern, crampons, rope, rations.
  const gearSpots = [
    { id: 'lantern', name: 'Storm Lantern', region: 2, glyph: 'L', note: 'lights the dark deep' },
    { id: 'crampons', name: 'Ice Crampons', region: 3, glyph: 'C', note: 'grip the frozen shelf' },
    { id: 'rope', name: 'Climbing Rope', region: 5, glyph: 'R', note: 'crosses the chasm' },
    { id: 'rations', name: 'Trail Rations x3', region: 1, glyph: '%', note: 'lure a beast, or eat' },
  ];
  const gear = [];
  for (const g of gearSpots) {
    const r = rects[g.region - 1];
    let x;
    let y;
    do {
      x = rng.int(r.x + 2, r.x + r.w - 3);
      y = rng.int(r.y + 2, r.y + r.h - 3);
    } while (grid[y][x] !== floors[g.region]);
    gear.push({ ...g, x, y, taken: false });
  }

  // The quest object itself, placed where the quest's TRUE CLUE says:
  // region 3 for the relic, region 9 for the curse and the beast.
  const targetRect = rects[quest.targetRegion - 1];
  const relicSpot = { x: targetRect.cx + 3, y: targetRect.cy };
  if (quest.kind === 'relic') grid[relicSpot.y][relicSpot.x] = 'O';
  if (quest.kind === 'curse') grid[relicSpot.y][relicSpot.x] = '!';
  if (quest.kind === 'beast') grid[relicSpot.y][relicSpot.x] = 'B';

  // Ordinary encounters: fixed choke points on the chain.
  const encounters = [
    {
      id: 'goat', x: rects[1].cx + 4, y: rects[1].cy, done: false,
      foe: 'MOUNTAIN GOAT', glyph: 'G',
      text: 'A mountain goat blocks the narrow trail, horns lowered.',
    },
    {
      id: 'rockfall', x: rects[5].cx - 5, y: rects[5].cy, done: false,
      foe: 'FALLING ROCKS', glyph: 'X',
      text: 'Loose rocks rattle down the stair — the way ahead is a gauntlet.',
    },
    {
      id: 'warden', x: rects[7].cx - 4, y: rects[7].cy, done: false,
      foe: 'PASS WARDEN', glyph: 'W',
      text: 'A hooded warden bars the den door, staff raised.',
    },
  ];
  for (const e of encounters) grid[e.y][e.x] = e.glyph;

  const start = { x: rects[0].cx - 6, y: rects[0].cy };
  const exit = { x: rects[0].cx - 6, y: rects[0].cy };

  return {
    grid, gear, encounters, start, exit, relicSpot,
    rects, floors, changed: false, changes: [],
  };
}

// The return journey: the pass itself changes once the quest is done.
export function changePass(world, rng) {
  if (world.changed) return world.changes;
  world.changed = true;
  const changes = [];
  // 1. The stair collapses: the corridor between regions 5 and 6 is rubble.
  const r5 = world.rects[4];
  const r6 = world.rects[5];
  const cy = r5.cy;
  for (let x = r5.x + r5.w; x < r6.x; x++) world.grid[cy][x] = 'X';
  changes.push('COLLAPSE: the stair between regions 5 and 6 is rubble — find another way');
  // 2. The falls flood: region 3 floor turns to water.
  const r3 = world.rects[2];
  for (let y = r3.y; y < r3.y + r3.h; y++) {
    for (let x = r3.x; x < r3.x + r3.w; x++) {
      if (world.grid[y][x] === ',') world.grid[y][x] = '~';
    }
  }
  changes.push('FLOOD: the Frozen Falls thawed — region 3 is waist-deep water');
  // 3. A new beast moves into region 6.
  const bx = r6.cx - 3;
  const by = r6.cy + 2;
  world.grid[by][bx] = 'B';
  world.encounters.push({
    id: 'straggler', x: bx, y: by, done: false,
    foe: 'CAVE STRAGGLER', glyph: 'B',
    text: 'A cave straggler moved into the crossing while you were gone.',
  });
  changes.push('NEW BEAST: a cave straggler nests in region 6 now');
  world.changes = changes;
  return changes;
}
