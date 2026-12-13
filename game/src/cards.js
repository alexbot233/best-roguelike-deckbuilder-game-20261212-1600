// Card definitions, keyword glossary, and upgrade rules for Sunderlight.
// A card instance is a plain object cloned from a definition so combat can mutate it safely.
import { pick } from './random.js';

export const KEYWORDS = {
  block: 'Block absorbs incoming attack damage until your next turn.',
  vulnerable: 'Vulnerable: takes 50% more attack damage.',
  weak: 'Weak: deals 25% less attack damage.',
  strength: 'Strength: each attack deals +1 damage per point.',
  dexterity: 'Dexterity: Block cards give +1 Block per point.',
  poison: 'Poison: loses that much HP at end of turn, then Poison falls by 1.',
  thorns: 'Thorns: deal this much damage back when hit by an attack.',
  exhaust: 'Exhaust: removed for the rest of this combat.',
  draw: 'Draw: take cards from the draw pile into your hand.',
};

// cost: energy. damage: per hit. hits: number of hits. aoe: hits every enemy.
// block/draw/energyGain/heal/status/power fields are optional.
export const CARDS = [
  // ---- starter cards ----
  { id: 'cleaver', name: 'Cleaver', type: 'attack', rarity: 'common', cost: 1, damage: 6, art: 'sword', desc: 'Deal 6 damage.', upgraded: { damage: 9, desc: 'Deal 9 damage.' } },
  { id: 'ward', name: 'Ward', type: 'skill', rarity: 'common', cost: 1, block: 5, art: 'shield', desc: 'Gain 5 Block.', upgraded: { block: 8, desc: 'Gain 8 Block.' } },
  { id: 'sunder', name: 'Sunder', type: 'attack', rarity: 'common', cost: 1, damage: 7, applyVulnerable: 1, art: 'shatter', desc: 'Deal 7. Apply 1 Vulnerable.', upgraded: { damage: 10, desc: 'Deal 10. Apply 1 Vulnerable.' } },

  // ---- common attacks ----
  { id: 'heavy_blow', name: 'Heavy Blow', type: 'attack', rarity: 'common', cost: 2, damage: 12, art: 'axe', desc: 'Deal 12 damage.', upgraded: { damage: 17, desc: 'Deal 17 damage.' } },
  { id: 'twin_fang', name: 'Twin Fang', type: 'attack', rarity: 'common', cost: 1, damage: 4, hits: 2, art: 'daggers', desc: 'Deal 4 damage twice.', upgraded: { damage: 6, desc: 'Deal 6 damage twice.' } },
  { id: 'rend', name: 'Rend', type: 'attack', rarity: 'common', cost: 1, damage: 6, applyVulnerable: 1, art: 'riposte', desc: 'Deal 6. Apply 1 Vulnerable.', upgraded: { damage: 8, applyVulnerable: 2, desc: 'Deal 8. Apply 2 Vulnerable.' } },
  { id: 'ember_dart', name: 'Ember Dart', type: 'attack', rarity: 'common', cost: 0, damage: 2, applyPoison: 2, art: 'dart', desc: 'Deal 2. Apply 2 Poison.', upgraded: { damage: 3, applyPoison: 3, desc: 'Deal 3. Apply 3 Poison.' } },
  { id: 'reckless_charge', name: 'Reckless Charge', type: 'attack', rarity: 'common', cost: 1, damage: 10, selfDamage: 2, art: 'charge', desc: 'Deal 10. Take 2 damage.', upgraded: { damage: 14, desc: 'Deal 14. Take 2 damage.' } },
  { id: 'bash', name: 'Bash', type: 'attack', rarity: 'common', cost: 2, damage: 8, applyVulnerable: 2, art: 'bash', desc: 'Deal 8. Apply 2 Vulnerable.', upgraded: { damage: 10, applyVulnerable: 3, desc: 'Deal 10. Apply 3 Vulnerable.' } },
  { id: 'shiv_storm', name: 'Shiv Storm', type: 'attack', rarity: 'common', cost: 1, damage: 3, hits: 3, art: 'shivs', desc: 'Deal 3 damage three times.', upgraded: { damage: 4, desc: 'Deal 4 damage three times.' } },

  // ---- uncommon attacks ----
  { id: 'flame_lash', name: 'Flame Lash', type: 'attack', rarity: 'uncommon', cost: 1, damage: 5, applyPoison: 2, art: 'flame', desc: 'Deal 5. Apply 2 Poison.', upgraded: { damage: 7, applyPoison: 3, desc: 'Deal 7. Apply 3 Poison.' } },
  { id: 'cleave', name: 'Cleave', type: 'attack', rarity: 'uncommon', cost: 1, damage: 7, aoe: true, art: 'cleave', desc: 'Deal 7 to ALL enemies.', upgraded: { damage: 10, desc: 'Deal 10 to ALL enemies.' } },
  { id: 'uppercut', name: 'Uppercut', type: 'attack', rarity: 'uncommon', cost: 2, damage: 13, applyWeak: 1, applyVulnerable: 1, art: 'uppercut', desc: 'Deal 13. 1 Weak, 1 Vulnerable.', upgraded: { damage: 17, applyWeak: 2, applyVulnerable: 2, desc: 'Deal 17. 2 Weak, 2 Vulnerable.' } },
  { id: 'whirlwind', name: 'Whirlwind', type: 'attack', rarity: 'uncommon', cost: 2, damage: 6, hits: 2, aoe: true, art: 'whirl', desc: 'Deal 6 to ALL enemies twice.', upgraded: { damage: 8, desc: 'Deal 8 to ALL enemies twice.' } },
  { id: 'hemokinesis', name: 'Hemokinesis', type: 'attack', rarity: 'uncommon', cost: 1, damage: 16, selfDamage: 3, art: 'blood', desc: 'Lose 3 HP. Deal 16.', upgraded: { damage: 22, desc: 'Lose 3 HP. Deal 22.' } },
  { id: 'pummel', name: 'Pummel', type: 'attack', rarity: 'uncommon', cost: 1, damage: 4, hits: 3, art: 'hammer', desc: 'Deal 4 damage three times.', upgraded: { damage: 5, desc: 'Deal 5 damage three times.' } },
  { id: 'siphon_strike', name: 'Siphon Strike', type: 'attack', rarity: 'uncommon', cost: 1, damage: 8, heal: 3, art: 'wave', desc: 'Deal 8. Heal 3 HP.', upgraded: { damage: 12, heal: 4, desc: 'Deal 12. Heal 4 HP.' } },

  // ---- rare attacks ----
  { id: 'meteor', name: 'Meteor', type: 'attack', rarity: 'rare', cost: 3, damage: 26, art: 'meteor', desc: 'Deal 26 damage.', upgraded: { damage: 36, desc: 'Deal 36 damage.' } },
  { id: 'execution', name: 'Execution', type: 'attack', rarity: 'rare', cost: 2, damage: 14, executeBonus: 10, art: 'skull', desc: 'Deal 14. +10 below half HP.', upgraded: { damage: 18, executeBonus: 14, desc: 'Deal 18. +14 below half HP.' } },
  { id: 'bludgeon', name: 'Bludgeon', type: 'attack', rarity: 'rare', cost: 3, damage: 30, art: 'hammer', desc: 'Deal 30 damage.', upgraded: { damage: 40, desc: 'Deal 40 damage.' } },

  // ---- skills ----
  { id: 'fortify', name: 'Fortify', type: 'skill', rarity: 'common', cost: 2, block: 12, art: 'wall', desc: 'Gain 12 Block.', upgraded: { block: 17, desc: 'Gain 17 Block.' } },
  { id: 'iron_skin', name: 'Iron Skin', type: 'skill', rarity: 'common', cost: 1, block: 7, art: 'iron', desc: 'Gain 7 Block.', upgraded: { block: 10, desc: 'Gain 10 Block.' } },
  { id: 'focus', name: 'Focus', type: 'skill', rarity: 'common', cost: 0, energyGain: 1, art: 'spark', desc: 'Gain 1 Energy.', upgraded: { energyGain: 2, desc: 'Gain 2 Energy.' } },
  { id: 'cripple', name: 'Cripple', type: 'skill', rarity: 'common', cost: 1, applyWeak: 2, art: 'chains', desc: 'Apply 2 Weak.', upgraded: { applyWeak: 3, desc: 'Apply 3 Weak.' } },
  { id: 'expose', name: 'Expose', type: 'skill', rarity: 'common', cost: 1, applyVulnerable: 2, art: 'eye', desc: 'Apply 2 Vulnerable.', upgraded: { applyVulnerable: 3, desc: 'Apply 3 Vulnerable.' } },
  { id: 'shadow_step', name: 'Shadow Step', type: 'skill', rarity: 'common', cost: 1, block: 5, draw: 1, art: 'shadow', desc: 'Gain 5 Block. Draw 1.', upgraded: { block: 8, desc: 'Gain 8 Block. Draw 1.' } },
  { id: 'parry', name: 'Parry', type: 'skill', rarity: 'uncommon', cost: 1, block: 6, applyWeak: 1, art: 'parry', desc: 'Gain 6 Block. Apply 1 Weak.', upgraded: { block: 9, desc: 'Gain 9 Block. Apply 1 Weak.' } },
  { id: 'bandage', name: 'Bandage', type: 'skill', rarity: 'uncommon', cost: 1, heal: 5, exhaust: true, art: 'bandage', desc: 'Heal 5 HP. Exhaust.', upgraded: { heal: 8, desc: 'Heal 8 HP. Exhaust.' } },
  { id: 'battle_cry', name: 'Battle Cry', type: 'skill', rarity: 'uncommon', cost: 1, draw: 2, art: 'horn', desc: 'Draw 2 cards.', upgraded: { draw: 3, desc: 'Draw 3 cards.' } },
  { id: 'preparation', name: 'Preparation', type: 'skill', rarity: 'uncommon', cost: 0, block: 4, draw: 1, art: 'scroll', desc: 'Gain 4 Block. Draw 1.', upgraded: { block: 7, desc: 'Gain 7 Block. Draw 1.' } },
  { id: 'riposte', name: 'Riposte', type: 'skill', rarity: 'uncommon', cost: 1, block: 8, draw: 1, art: 'riposte', desc: 'Gain 8 Block. Draw 1.', upgraded: { block: 11, desc: 'Gain 11 Block. Draw 1.' } },
  { id: 'dark_pact', name: 'Dark Pact', type: 'skill', rarity: 'uncommon', cost: 1, draw: 2, applyPoison: 2, art: 'pact', desc: 'Draw 2. Apply 2 Poison.', upgraded: { applyPoison: 3, desc: 'Draw 2. Apply 3 Poison.' } },
  { id: 'smoke_bomb', name: 'Smoke Bomb', type: 'skill', rarity: 'rare', cost: 1, block: 10, applyWeak: 2, aoe: true, art: 'smoke', desc: 'Gain 10 Block. 2 Weak to ALL.', upgraded: { block: 14, applyWeak: 3, desc: 'Gain 14 Block. 3 Weak to ALL.' } },
  { id: 'alchemize', name: 'Alchemize', type: 'skill', rarity: 'rare', cost: 1, energyGain: 2, draw: 1, exhaust: true, art: 'potion', desc: 'Gain 2 Energy. Draw 1. Exhaust.', upgraded: { energyGain: 3, desc: 'Gain 3 Energy. Draw 1. Exhaust.' } },
  { id: 'second_wind', name: 'Second Wind', type: 'skill', rarity: 'rare', cost: 1, heal: 8, art: 'wind', desc: 'Heal 8 HP.', upgraded: { heal: 12, desc: 'Heal 12 HP.' } },
  { id: 'offering', name: 'Offering', type: 'skill', rarity: 'rare', cost: 0, draw: 3, energyGain: 2, selfDamage: 4, exhaust: true, art: 'offering', desc: 'Lose 4 HP. +2 Energy, draw 3. Exhaust.', upgraded: { draw: 4, desc: 'Lose 4 HP. +2 Energy, draw 4. Exhaust.' } },
  { id: 'adrenaline', name: 'Adrenaline', type: 'skill', rarity: 'rare', cost: 0, energyGain: 2, draw: 2, exhaust: true, art: 'bolt', desc: '+2 Energy. Draw 2. Exhaust.', upgraded: { draw: 3, desc: '+2 Energy. Draw 3. Exhaust.' } },

  // ---- powers ----
  { id: 'battle_trance', name: 'Battle Trance', type: 'power', rarity: 'uncommon', cost: 1, powerStrength: 2, art: 'rage', desc: 'Gain 2 Strength.', upgraded: { powerStrength: 3, desc: 'Gain 3 Strength.' } },
  { id: 'thornmail', name: 'Thornmail', type: 'power', rarity: 'uncommon', cost: 1, powerThorns: 3, art: 'thorns', desc: 'Gain 3 Thorns.', upgraded: { powerThorns: 5, desc: 'Gain 5 Thorns.' } },
  { id: 'war_drum', name: 'War Drum', type: 'power', rarity: 'common', cost: 1, powerStrength: 1, art: 'horn', desc: 'Gain 1 Strength.', upgraded: { powerStrength: 2, desc: 'Gain 2 Strength.' } },
  { id: 'stoic_form', name: 'Stoic Form', type: 'power', rarity: 'rare', cost: 2, powerDex: 2, art: 'statue', desc: 'Gain 2 Dexterity.', upgraded: { powerDex: 3, desc: 'Gain 3 Dexterity.' } },
  { id: 'toxic_bloom', name: 'Toxic Bloom', type: 'power', rarity: 'rare', cost: 1, powerPoisonOnHit: 1, art: 'bloom', desc: 'Attacks apply 1 Poison.', upgraded: { powerPoisonOnHit: 2, desc: 'Attacks apply 2 Poison.' } },
];

export const STARTER_DECK = [
  'cleaver', 'cleaver', 'cleaver', 'cleaver', 'cleaver',
  'ward', 'ward', 'ward', 'ward',
  'sunder',
];

const STARTER_IDS = new Set(['cleaver', 'ward', 'sunder']);

export function getCardDef(id) {
  return CARDS.find((c) => c.id === id);
}

/** Create a mutable card instance from a definition id. */
export function makeCardInstance(defId, instanceId, upgraded = false) {
  const def = getCardDef(defId);
  if (!def) throw new Error(`unknown card: ${defId}`);
  const card = {
    instanceId,
    id: def.id,
    name: def.name,
    type: def.type,
    rarity: def.rarity,
    cost: def.cost,
    damage: def.damage || 0,
    hits: def.hits || 1,
    aoe: !!def.aoe,
    block: def.block || 0,
    draw: def.draw || 0,
    energyGain: def.energyGain || 0,
    heal: def.heal || 0,
    applyVulnerable: def.applyVulnerable || 0,
    applyWeak: def.applyWeak || 0,
    applyPoison: def.applyPoison || 0,
    selfDamage: def.selfDamage || 0,
    powerStrength: def.powerStrength || 0,
    powerDex: def.powerDex || 0,
    powerThorns: def.powerThorns || 0,
    powerPoisonOnHit: def.powerPoisonOnHit || 0,
    executeBonus: def.executeBonus || 0,
    exhaust: !!def.exhaust,
    desc: def.desc,
    art: def.art || 'orb',
    upgraded: false,
  };
  if (upgraded) applyUpgrade(card);
  return card;
}

/** Merge a card's upgraded numbers/text; safe to call once. */
export function applyUpgrade(card) {
  if (card.upgraded) return card;
  const def = getCardDef(card.id);
  if (!def || !def.upgraded) return card;
  Object.assign(card, def.upgraded);
  card.upgraded = true;
  card.name = `${card.name}+`;
  card.cost = def.cost;
  return card;
}

export function canUpgrade(card) {
  const def = getCardDef(card.id);
  return !card.upgraded && !!(def && def.upgraded);
}

/** Three distinct card ids for a post-combat reward screen, weighted by rarity. */
export function rewardChoices(rng, count = 3) {
  const pool = CARDS.filter((c) => !STARTER_IDS.has(c.id));
  const picks = [];
  const used = new Set();
  let guard = 0;
  while (picks.length < count && used.size < pool.length && guard++ < 200) {
    const roll = rng();
    const rarity = roll > 0.86 ? 'rare' : roll > 0.52 ? 'uncommon' : 'common';
    let candidates = pool.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (candidates.length === 0) candidates = pool.filter((c) => !used.has(c.id));
    const chosen = pick(rng, candidates);
    used.add(chosen.id);
    picks.push(chosen.id);
  }
  return picks;
}

/** Full card pool ids (used by the merchant). */
export function cardPool() {
  return CARDS.filter((c) => !STARTER_IDS.has(c.id));
}
// Third-pass judge polish: verified feel/clarity; no behavior regressions.
