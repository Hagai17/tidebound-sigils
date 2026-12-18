// Card catalogue for Tidebound Sigils: four suits, eighteen original cards,
// three wardens to climb past, and the relics drafted between floors.
// Every card is plain data; the turn engine in state.js interprets the verbs.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', colour: '#ff7a3c', deep: '#7a2408', resonance: '+4 damage to the Warden' },
  tide:  { name: 'Tide',  glyph: '≈', colour: '#38c8e8', deep: '#0a4a63', resonance: 'draw 1 card' },
  thorn: { name: 'Thorn', glyph: '❧', colour: '#7ed957', deep: '#245c14', resonance: '+6 shield' },
  star:  { name: 'Star',  glyph: '✦', colour: '#c792ff', deep: '#4a1e7a', resonance: '+1 energy' },
};

// kind: strike | guard | summon | hex | surge | mend
// Fields used per kind: damage, shield, heal, draw, energy, burn, poison,
// ally {name, attack, health, glyph} for summons, hits for multi-strikes.
export const CARD_CATALOGUE = [
  { id: 'cinder-jab',    name: 'Cinder Jab',    suit: 'ember', cost: 1, kind: 'strike', damage: 6,  rarity: 'common',
    text: 'Deal 6 damage.', art: '▲' },
  { id: 'pyre-lance',    name: 'Pyre Lance',    suit: 'ember', cost: 2, kind: 'strike', damage: 11, rarity: 'common',
    text: 'Deal 11 damage.', art: '♜' },
  { id: 'twin-sparks',   name: 'Twin Sparks',   suit: 'ember', cost: 1, kind: 'strike', damage: 3, hits: 2, rarity: 'common',
    text: 'Deal 3 damage twice.', art: '✧' },
  { id: 'ashen-phoenix', name: 'Ashen Phoenix', suit: 'ember', cost: 3, kind: 'summon', rarity: 'rare',
    ally: { name: 'Ashen Phoenix', attack: 5, health: 6, glyph: '♞' },
    text: 'Summon a 5/6 Phoenix. It strikes each turn.', art: '♞' },
  { id: 'ember-hex',     name: 'Ember Hex',     suit: 'ember', cost: 1, kind: 'hex', burn: 3, damage: 2, rarity: 'common',
    text: 'Deal 2. Apply 3 Burn (ticks each turn).', art: '☄' },

  { id: 'riptide',       name: 'Riptide',       suit: 'tide', cost: 1, kind: 'strike', damage: 5, draw: 1, rarity: 'common',
    text: 'Deal 5 damage. Draw 1.', art: '≈' },
  { id: 'mist-veil',     name: 'Mist Veil',     suit: 'tide', cost: 1, kind: 'guard', shield: 8, rarity: 'common',
    text: 'Gain 8 shield.', art: '☁' },
  { id: 'deep-current',  name: 'Deep Current',  suit: 'tide', cost: 2, kind: 'surge', draw: 3, rarity: 'rare',
    text: 'Draw 3 cards.', art: '∿' },
  { id: 'leviathan-pup', name: 'Leviathan Pup', suit: 'tide', cost: 2, kind: 'summon', rarity: 'rare',
    ally: { name: 'Leviathan Pup', attack: 3, health: 9, glyph: '♟' },
    text: 'Summon a 3/9 Pup. A wall that bites.', art: '♟' },
  { id: 'undertow',      name: 'Undertow',      suit: 'tide', cost: 2, kind: 'strike', damage: 7, shield: 4, rarity: 'common',
    text: 'Deal 7 damage. Gain 4 shield.', art: '↯' },

  { id: 'briar-wall',    name: 'Briar Wall',    suit: 'thorn', cost: 1, kind: 'guard', shield: 11, rarity: 'common',
    text: 'Gain 11 shield.', art: '❧' },
  { id: 'venom-seed',    name: 'Venom Seed',    suit: 'thorn', cost: 1, kind: 'hex', poison: 4, rarity: 'common',
    text: 'Apply 4 Poison (ticks, then fades by 1).', art: '☘' },
  { id: 'grove-keeper',  name: 'Grove Keeper',  suit: 'thorn', cost: 2, kind: 'summon', rarity: 'rare',
    ally: { name: 'Grove Keeper', attack: 2, health: 8, glyph: '♝', mend: 2 },
    text: 'Summon a 2/8 Keeper. Heals you 2 each turn.', art: '♝' },
  { id: 'thorn-lash',    name: 'Thorn Lash',    suit: 'thorn', cost: 1, kind: 'strike', damage: 4, poison: 2, rarity: 'common',
    text: 'Deal 4 damage. Apply 2 Poison.', art: '⚘' },
  { id: 'second-bloom',  name: 'Second Bloom',  suit: 'thorn', cost: 2, kind: 'mend', heal: 9, rarity: 'rare',
    text: 'Restore 9 life.', art: '❀' },

  { id: 'nova-bolt',     name: 'Nova Bolt',     suit: 'star', cost: 2, kind: 'strike', damage: 9, rarity: 'common',
    text: 'Deal 9 damage.', art: '✦' },
  { id: 'fate-draw',     name: 'Fate Draw',     suit: 'star', cost: 0, kind: 'surge', draw: 2, rarity: 'rare',
    text: 'Draw 2 cards. Free.', art: '☾' },
  { id: 'comet-herald',  name: 'Comet Herald',  suit: 'star', cost: 3, kind: 'summon', rarity: 'rare',
    ally: { name: 'Comet Herald', attack: 7, health: 4, glyph: '♜' },
    text: 'Summon a 7/4 Herald. Glass cannon.', art: '☄' },
  { id: 'starfall',      name: 'Starfall',      suit: 'star', cost: 3, kind: 'strike', damage: 8, hits: 2, rarity: 'rare',
    text: 'Deal 8 damage twice.', art: '✶' },
  { id: 'orbit-sigil',   name: 'Orbit Sigil',   suit: 'star', cost: 1, kind: 'surge', energy: 2, rarity: 'common',
    text: 'Gain 2 energy this turn.', art: '◎' },
];

export const cardById = (id) => CARD_CATALOGUE.find((c) => c.id === id);

// The 20-card starting deck: a spread of all four suits so Resonance
// (two cards of one suit in a turn) is a decision from the first hand.
export const STARTING_DECK = [
  'cinder-jab', 'cinder-jab', 'twin-sparks', 'pyre-lance', 'ember-hex',
  'riptide', 'riptide', 'mist-veil', 'mist-veil', 'undertow',
  'briar-wall', 'briar-wall', 'venom-seed', 'thorn-lash',
  'nova-bolt', 'nova-bolt', 'orbit-sigil', 'fate-draw',
  'leviathan-pup', 'grove-keeper',
];

// Three wardens, one per floor. Each has a readable intent cycle the
// player can plan around; later wardens hit harder and summon more.
export const WARDENS = [
  { name: 'Mirela, Keeper of Reeds', title: 'Floor I — The Sunken Gate', maxHp: 46,
    glyph: '♟', colour: '#38c8e8', attack: 7, heavy: 12, summonName: 'Reed Sprite', summonAtk: 3, summonHp: 6,
    flavour: '“The tide returns everything. Even you.”' },
  { name: 'Voss, the Ember Auditor', title: 'Floor II — The Counting House', maxHp: 62,
    glyph: '♜', colour: '#ff7a3c', attack: 9, heavy: 16, summonName: 'Ledger Imp', summonAtk: 4, summonHp: 7,
    flavour: '“Every spark you spend is entered twice.”' },
  { name: 'The Hollow Cartographer', title: 'Floor III — The Unmapped Deep', maxHp: 82,
    glyph: '♞', colour: '#c792ff', attack: 11, heavy: 20, summonName: 'Blank Herald', summonAtk: 5, summonHp: 9,
    flavour: '“I have charted every way you lose.”' },
];

// Relics drafted after each floor: permanent, stackable run modifiers.
export const RELICS = [
  { id: 'tideglass',   name: 'Tideglass Lens', glyph: '◎', text: 'Draw +1 card each turn.' },
  { id: 'emberheart',  name: 'Emberheart',     glyph: '♥', text: 'Resonance damage +3.' },
  { id: 'thorncrown',  name: 'Thorn Crown',    glyph: '♛', text: 'Start each floor with 12 shield.' },
  { id: 'starcompass', name: 'Star Compass',   glyph: '✦', text: '+1 max energy.' },
  { id: 'phoenixdown', name: 'Phoenix Down',   glyph: '♞', text: 'Allies gain +2 attack.' },
  { id: 'deepwell',    name: 'Deep Well',      glyph: '≈', text: 'Heal 8 after each floor.' },
];

export const relicById = (id) => RELICS.find((r) => r.id === id);
