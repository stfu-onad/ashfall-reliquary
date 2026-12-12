// cards.js — every card, relic and enemy in Ashfall Reliquary, as data.
// fx keys the engine understands: dmg, hits, block, draw, energy, ember
// (burning stacks), weak, vuln, str, dex, heal, gold, exhaustSelf,
// retain, momentum (bonus dmg per card already played this turn),
// ignite (detonate all Ember), ward (block that survives the turn),
// purge (remove a debuff), copyDraw (draw then gain energy per attack).
// `up` overrides fields when the card is upgraded at a rest site.
export const CARDS = [
  // --- starter deck ---
  { id: 'strike', name: 'Cinder Strike', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'sword', hue: 18,
    text: 'Deal 7 damage.', fx: { dmg: 7 }, up: { text: 'Deal 10 damage.', fx: { dmg: 10 } } },
  { id: 'guard', name: 'Ashen Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: 'shield', hue: 210,
    text: 'Gain 6 Block.', fx: { block: 6 }, up: { text: 'Gain 9 Block.', fx: { block: 9 } } },
  { id: 'kindle', name: 'Kindle', cost: 1, type: 'skill', rarity: 'starter', target: 'enemy', icon: 'flame', hue: 32,
    text: 'Apply 3 Ember. Draw 1.', fx: { ember: 3, draw: 1 }, up: { text: 'Apply 5 Ember. Draw 1.', fx: { ember: 5, draw: 1 } } },
  // --- common ---
  { id: 'twinfang', name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'fangs', hue: 350,
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, up: { text: 'Deal 5 damage twice.', fx: { dmg: 5, hits: 2 } } },
  { id: 'sweep', name: 'Hearth Sweep', cost: 1, type: 'attack', rarity: 'common', target: 'all', icon: 'arc', hue: 24,
    text: 'Deal 5 damage to ALL enemies.', fx: { dmg: 5 }, up: { text: 'Deal 7 damage to ALL enemies.', fx: { dmg: 7 } } },
  { id: 'brace', name: 'Brace', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'shield', hue: 200,
    text: 'Gain 4 Block.', fx: { block: 4 }, up: { text: 'Gain 6 Block.', fx: { block: 6 } } },
  { id: 'sift', name: 'Sift the Ashes', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'cards', hue: 45,
    text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaustSelf: true }, up: { text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaustSelf: true } } },
  { id: 'jab', name: 'Ember Jab', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: 'spark', hue: 36,
    text: 'Deal 3 damage. Apply 1 Ember.', fx: { dmg: 3, ember: 1 }, up: { text: 'Deal 4 damage. Apply 2 Ember.', fx: { dmg: 4, ember: 2 } } },
  { id: 'shove', name: 'Shove', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'hand', hue: 90,
    text: 'Deal 5 damage. Apply 1 Weak.', fx: { dmg: 5, weak: 1 }, up: { text: 'Deal 7 damage. Apply 2 Weak.', fx: { dmg: 7, weak: 2 } } },
  { id: 'expose', name: 'Expose', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: 'eye', hue: 280,
    text: 'Apply 2 Vulnerable.', fx: { vuln: 2 }, up: { text: 'Apply 3 Vulnerable.', fx: { vuln: 3 } } },
  { id: 'rally', name: 'Rally', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'banner', hue: 130,
    text: 'Gain 1 Strength this combat. Exhaust.', fx: { str: 1, exhaustSelf: true }, up: { text: 'Gain 2 Strength. Exhaust.', fx: { str: 2, exhaustSelf: true } } },
  { id: 'stoke', name: 'Stoke', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'flame', hue: 28,
    text: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaustSelf: true }, up: { text: 'Gain 2 Energy. Exhaust.', fx: { energy: 2, exhaustSelf: true } } },
  { id: 'wall', name: 'Reliquary Wall', cost: 2, type: 'skill', rarity: 'common', target: 'self', icon: 'wall', hue: 215,
    text: 'Gain 11 Block.', fx: { block: 11 }, up: { text: 'Gain 15 Block.', fx: { block: 15 } } },
  { id: 'cutpurse', name: 'Cutpurse', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'coin', hue: 48,
    text: 'Deal 6 damage. Gain 12 gold.', fx: { dmg: 6, gold: 12 }, up: { text: 'Deal 8 damage. Gain 18 gold.', fx: { dmg: 8, gold: 18 } } },
  // --- uncommon ---
  { id: 'momentum', name: 'Momentum', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'wave', hue: 190,
    text: 'Deal 4 damage, +3 for each card played this turn.', fx: { dmg: 4, momentum: 3 },
    up: { text: 'Deal 6 damage, +3 per card played this turn.', fx: { dmg: 6, momentum: 3 } } },
  { id: 'ignite', name: 'Ignite', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'burst', hue: 14,
    text: 'Detonate ALL Ember on the target for double damage.', fx: { ignite: 2 },
    up: { text: 'Detonate ALL Ember for triple damage.', fx: { ignite: 3 } } },
  { id: 'ward', name: 'Standing Ward', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'rune', hue: 265,
    text: 'Power: gain 3 Ward (Block that never expires).', fx: { ward: 3 }, up: { text: 'Power: gain 5 Ward.', fx: { ward: 5 } } },
  { id: 'pyre', name: 'Pyre Litany', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', icon: 'pyre', hue: 20,
    text: 'Power: at turn start, apply 2 Ember to ALL enemies.', fx: { pyre: 2 }, up: { text: 'Power: 3 Ember to ALL each turn.', fx: { pyre: 3 } } },
  { id: 'flurry', name: 'Flurry of Coals', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', icon: 'coals', hue: 26,
    text: 'Deal 4 damage to ALL. Apply 2 Ember to ALL.', fx: { dmg: 4, ember: 2 },
    up: { text: 'Deal 6 to ALL. Apply 3 Ember to ALL.', fx: { dmg: 6, ember: 3 } } },
  { id: 'secondwind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'wind', hue: 150,
    text: 'Heal 6. Draw 1. Exhaust.', fx: { heal: 6, draw: 1, exhaustSelf: true },
    up: { text: 'Heal 9. Draw 1. Exhaust.', fx: { heal: 9, draw: 1, exhaustSelf: true } } },
  { id: 'riposte', name: 'Riposte', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'sword', hue: 175,
    text: 'Retain. Deal 7 damage. Gain 5 Block.', fx: { dmg: 7, block: 5, retain: true },
    up: { text: 'Retain. Deal 10. Gain 7 Block.', fx: { dmg: 10, block: 7, retain: true } } },
  { id: 'feint', name: 'Feint', cost: 0, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: 'eye', hue: 300,
    text: 'Apply 1 Weak and 1 Vulnerable. Draw 1.', fx: { weak: 1, vuln: 1, draw: 1 },
    up: { cost: 0, text: 'Apply 2 Weak and 2 Vulnerable. Draw 1.', fx: { weak: 2, vuln: 2, draw: 1 } } },
  { id: 'anvil', name: 'Anvil Drop', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'anvil', hue: 220,
    text: 'Deal 16 damage.', fx: { dmg: 16 }, up: { text: 'Deal 21 damage.', fx: { dmg: 21 } } },
  { id: 'footwork', name: 'Footwork', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'boot', hue: 110,
    text: 'Power: +1 Dexterity (Block cards give +1).', fx: { dex: 1 }, up: { text: 'Power: +2 Dexterity.', fx: { dex: 2 } } },
  { id: 'purge', name: 'Purge', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'drop', hue: 185,
    text: 'Remove Weak and Vulnerable from you. Draw 1.', fx: { purge: true, draw: 1 },
    up: { text: 'Purge debuffs. Heal 4. Draw 1.', fx: { purge: true, heal: 4, draw: 1 } } },
  // --- rare ---
  { id: 'cataclysm', name: 'Cataclysm', cost: 3, type: 'attack', rarity: 'rare', target: 'all', icon: 'burst', hue: 8,
    text: 'Deal 14 damage to ALL enemies. Apply 4 Ember to ALL.', fx: { dmg: 14, ember: 4 },
    up: { text: 'Deal 18 to ALL. Apply 6 Ember to ALL.', fx: { dmg: 18, ember: 6 } } },
  { id: 'heart', name: 'Heart of the Forge', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'heart', hue: 0,
    text: 'Power: +1 Energy each turn. Draw 1 extra each turn.', fx: { maxEnergy: 1, drawPerTurn: 1 },
    up: { cost: 1, text: 'Power: +1 Energy and +1 draw each turn.', fx: { maxEnergy: 1, drawPerTurn: 1 } } },
  { id: 'execution', name: 'Execution', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'axe', hue: 345,
    text: 'Deal 12 damage. Double if the target is below half HP.', fx: { dmg: 12, execute: 2 },
    up: { text: 'Deal 16. Double below half HP.', fx: { dmg: 16, execute: 2 } } },
  { id: 'phoenix', name: 'Phoenix Vow', cost: 1, type: 'power', rarity: 'rare', target: 'self', icon: 'phoenix', hue: 38,
    text: 'Power: the first time you would die, heal to 20 instead.', fx: { phoenix: true },
    up: { cost: 0, text: 'Power: cheat death once, heal to 20.', fx: { phoenix: true } } },
  { id: 'storm', name: 'Storm of Sparks', cost: 1, type: 'attack', rarity: 'rare', target: 'all', icon: 'spark', hue: 52,
    text: 'Deal 3 damage to ALL, 3 times.', fx: { dmg: 3, hits: 3 },
    up: { text: 'Deal 4 damage to ALL, 3 times.', fx: { dmg: 4, hits: 3 } } },
  { id: 'bargain', name: 'Ashen Bargain', cost: 0, type: 'skill', rarity: 'rare', target: 'self', icon: 'skull', hue: 270,
    text: 'Lose 3 HP. Gain 2 Energy. Draw 2. Exhaust.', fx: { selfDmg: 3, energy: 2, draw: 2, exhaustSelf: true },
    up: { text: 'Lose 2 HP. Gain 2 Energy. Draw 3. Exhaust.', fx: { selfDmg: 2, energy: 2, draw: 3, exhaustSelf: true } } },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle', 'kindle'];
export const RARITY_COLOR = { starter: '#8a7a5f', common: '#c9b896', uncommon: '#5fb8c9', rare: '#e8b64c' };

export const RELICS = [
  { id: 'emberheart', name: 'Ember Heart', icon: 'heart', text: 'Start each combat: apply 3 Ember to ALL enemies.' },
  { id: 'ironbell', name: 'Iron Bell', icon: 'bell', text: 'Start each combat with 8 Block.' },
  { id: 'quill', name: 'Scribe\u2019s Quill', icon: 'quill', text: 'Draw 1 extra card on turn 1.' },
  { id: 'coinpurse', name: 'Coin Purse', icon: 'coin', text: 'Gain 25% more gold from battles.' },
  { id: 'whetstone', name: 'Whetstone', icon: 'sword', text: 'Start each combat with 1 Strength.' },
  { id: 'vial', name: 'Vial of Dew', icon: 'drop', text: 'Heal 4 HP after each battle.' },
  { id: 'lantern', name: 'Grave Lantern', icon: 'lantern', text: 'Shop prices are 20% lower.' },
  { id: 'anchor', name: 'Sky Anchor', icon: 'anchor', text: 'Gain 1 extra Energy on turn 1.' },
  { id: 'mirror', name: 'Cracked Mirror', icon: 'mirror', text: 'Your first card each combat costs 0.' },
  { id: 'thornmail', name: 'Thornmail', icon: 'thorn', text: 'Attackers take 3 damage when they hit you.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Enemy kinds: shape drives the painted silhouette, moves are weighted
// intents the engine rolls each turn. kind: attack/defend/buff/debuff/ember.
export const ENEMIES = {
  husk: { name: 'Ash Husk', hp: [22, 28], shape: 'husk', hue: 30, moves: [
    { kind: 'attack', dmg: 7, w: 3 }, { kind: 'attack', dmg: 5, hits: 2, w: 2 }, { kind: 'defend', block: 6, w: 1 }] },
  cultist: { name: 'Cinder Acolyte', hp: [24, 30], shape: 'cultist', hue: 8, moves: [
    { kind: 'buff', str: 2, w: 1 }, { kind: 'attack', dmg: 8, w: 3 }, { kind: 'ember', ember: 2, w: 1 }] },
  hound: { name: 'Slag Hound', hp: [19, 24], shape: 'hound', hue: 22, moves: [
    { kind: 'attack', dmg: 6, hits: 2, w: 3 }, { kind: 'attack', dmg: 10, w: 2 }] },
  warden: { name: 'Reliquary Warden', hp: [38, 46], shape: 'warden', hue: 215, moves: [
    { kind: 'attack', dmg: 11, w: 3 }, { kind: 'defend', block: 12, w: 2 }, { kind: 'debuff', weak: 1, w: 1 }] },
  moth: { name: 'Pyre Moth', hp: [22, 28], shape: 'moth', hue: 45, moves: [
    { kind: 'ember', ember: 3, w: 2 }, { kind: 'attack', dmg: 7, w: 2 }, { kind: 'debuff', vuln: 1, w: 1 }] },
  brute: { name: 'Furnace Brute', hp: [50, 58], shape: 'brute', hue: 14, moves: [
    { kind: 'attack', dmg: 14, w: 3 }, { kind: 'buff', str: 3, w: 1 }, { kind: 'attack', dmg: 8, hits: 2, w: 2 }] },
  wraith: { name: 'Choir Wraith', hp: [38, 46], shape: 'wraith', hue: 265, moves: [
    { kind: 'debuff', weak: 1, vuln: 1, w: 2 }, { kind: 'attack', dmg: 10, w: 3 }, { kind: 'defend', block: 9, w: 1 }] },
  knight: { name: 'Knight of Cinders', hp: [54, 64], shape: 'knight', hue: 200, moves: [
    { kind: 'attack', dmg: 13, w: 3 }, { kind: 'defend', block: 14, w: 2 }, { kind: 'buff', str: 2, w: 1 }] },
  boss: { name: 'THE ASHFALL SAINT', hp: [145, 145], shape: 'saint', hue: 42, moves: [
    { kind: 'attack', dmg: 13, w: 3 }, { kind: 'attack', dmg: 7, hits: 3, w: 2 },
    { kind: 'debuff', weak: 1, vuln: 1, w: 1 }, { kind: 'buff', str: 2, w: 1 }, { kind: 'defend', block: 18, w: 1 }] },
};
export const ENCOUNTERS = [
  ['husk'], ['husk', 'hound'], ['cultist'], ['hound', 'hound'], ['moth', 'husk'],
  ['warden'], ['cultist', 'moth'], ['brute'], ['wraith', 'husk'], ['knight'],
  ['wraith', 'cultist'], ['brute', 'moth'],
];
export const ELITES = [['knight', 'hound'], ['brute', 'cultist'], ['warden', 'wraith']];
