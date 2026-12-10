// quest.js — one quest per seed, and the one true clue.
// One job: pick the seed's quest, write its clue, and say when the
// run's objective is met. The clue is always true: it names the real
// region where the quest object waits.

export const QUEST_KINDS = ['relic', 'curse', 'beast'];

const QUESTS = {
  relic: {
    title: 'RECOVER THE SUNKEN BELL',
    brief: 'The Sunken Bell lies under the ice. Bring it back to Pine Gate.',
    clue: 'TRUE CLUE — an old climber told you: the bell froze under the falls of REGION 3, where the water never ran. Trust it.',
    targetRegion: 3,
    objective: 'Take the Sunken Bell from region 3, then return to Pine Gate.',
  },
  curse: {
    title: 'BREAK THE WARDEN’S CURSE',
    brief: 'A curse holds the pass. Break it at the Summit Shrine, region 9.',
    clue: 'TRUE CLUE — the shrine bell in REGION 9 rings only for the cursed. The warden in region 8 guards the door — he will not move for the unprepared.',
    targetRegion: 9,
    objective: 'Ring the shrine bell in region 9, then return to Pine Gate.',
  },
  beast: {
    title: 'DRIVE OUT THE SUMMIT BEAST',
    brief: 'A beast nests at the summit. Drive it out, then come home.',
    clue: 'TRUE CLUE — the beast dens in REGION 9, past the Ice Shelf. It fears the lantern’s light and will not face a lit blade.',
    targetRegion: 9,
    objective: 'Drive the beast from region 9, then return to Pine Gate.',
  },
};

export function pickQuest(rng) {
  const kind = rng.pick(QUEST_KINDS);
  return { kind, ...QUESTS[kind] };
}

// The quest is done when the player stands on the quest object in the
// target region and uses it (key E). Returns what happened, or null.
export function questDone(state) {
  const { quest, world, player } = state;
  if (player.x !== world.relicSpot.x || player.y !== world.relicSpot.y) return null;
  if (quest.kind === 'relic') return 'You lift the Sunken Bell from the ice. It is cold, and it is yours.';
  if (quest.kind === 'curse') return 'You ring the shrine bell. The curse breaks like thin ice.';
  return 'The beast snarls, blinded by your lantern, and flees down the pass.';
}
