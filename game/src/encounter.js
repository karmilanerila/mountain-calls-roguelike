// encounter.js — ordinary encounters with a real tactical choice.
// One job: given an encounter and the player's gear, offer three options
// with their costs printed on screen, and resolve the one chosen.
// Nothing here is a boss or a set piece: these are the ordinary
// meetings on the trail, and the choice changes how they end.

export const OPTIONS = [
  { key: '1', name: 'FIGHT', desc: 'Drive it off with your staff.' },
  { key: '2', name: 'LURE', desc: 'Spend 1 ration to draw it away.' },
  { key: '3', name: 'SNEAK', desc: 'Slip past in the dark.' },
];

// The numbers the player sees BEFORE choosing: cost, risk, reward.
export function optionCosts(enc, player) {
  const hasRations = player.gear.includes('rations') && player.rations > 0;
  const hasLantern = player.gear.includes('lantern');
  const fightLine = player.hp <= 6
    ? 'FIGHT  — lose 6 HP, gain 2 STAMINA — WARNING: this could kill you'
    : 'FIGHT  — lose 6 HP, gain 2 STAMINA (adrenaline)';
  return [
    { key: '1', name: 'FIGHT', line: fightLine, ok: true, hp: -6, stamina: 2 },
    {
      key: '2', name: 'LURE',
      line: hasRations
        ? 'LURE   — spend 1 RATION, lose 0 HP (safe, quiet)'
        : 'LURE   — NO RATIONS LEFT — cannot lure',
      ok: hasRations, hp: 0, stamina: 0,
    },
    {
      key: '3', name: 'SNEAK',
      line: hasLantern
        ? 'SNEAK  — lantern lit: 90% pass, fail costs 4 HP'
        : 'SNEAK  — no lantern: 55% pass, fail costs 8 HP',
      ok: true, hp: 0, stamina: -2,
    },
  ];
}

export function resolveEncounter(enc, choiceKey, player, rng) {
  const costs = optionCosts(enc, player);
  const picked = costs.find((c) => c.key === choiceKey);
  if (!picked || !picked.ok) return { ok: false, text: 'That choice is not open to you.' };

  if (choiceKey === '1') {
    player.hp = Math.max(0, player.hp - 6);
    player.stamina = Math.min(20, player.stamina + 2);
    return {
      ok: true,
      text: `${enc.foe} driven off! You took 6 damage (HP ${player.hp}/30) but the fight woke you up (+2 STAMINA).`,
    };
  }
  if (choiceKey === '2') {
    player.rations -= 1;
    return {
      ok: true,
      text: `You toss a ration down the trail. ${enc.foe} wanders after it. Rations left: ${player.rations}. No blood, no noise.`,
    };
  }
  const hasLantern = player.gear.includes('lantern');
  const odds = hasLantern ? 0.9 : 0.55;
  if (rng.next() < odds) {
    player.stamina = Math.max(0, player.stamina - 2);
    return {
      ok: true,
      text: `You slip past ${enc.foe} like a shadow (−2 STAMINA, now ${player.stamina}). It never knew you were there.`,
    };
  }
  const cost = hasLantern ? 4 : 8;
  player.hp = Math.max(0, player.hp - cost);
  return {
    ok: true,
    text: `Caught! ${enc.foe} turns on you — you escape with ${cost} damage (HP ${player.hp}/30).`,
  };
}
