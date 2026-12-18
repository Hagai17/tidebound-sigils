// Turn engine for Tidebound Sigils: seeded RNG, deck/hand/discard piles,
// energy, shield, burn & poison ticks, allies and minions trading blows,
// floor progression with relic drafts, and win/loss detection.
// Pure logic — render.js draws it, main.js feeds it input.

import { CARD_CATALOGUE, STARTING_DECK, WARDENS, RELICS, cardById } from './cards.js';
import { ResonanceTracker, ScoreKeeper } from './combos.js';
import { chooseIntent, executeIntent } from './enemy-ai.js';

// Small deterministic PRNG (mulberry32): same seed, same shuffle, same duel.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

let uidCounter = 1;
const instance = (cardId) => ({ uid: uidCounter++, card: cardById(cardId) });

export class Duel {
  constructor(seed = 20261218) {
    this.rng = makeRng(seed);
    this.screen = 'title'; // title | battle | reward | victory | defeat
    this.floor = 0;
    this.playerMaxHp = 44;
    this.playerHp = this.playerMaxHp;
    this.deckList = STARTING_DECK.slice();
    this.relics = [];
    this.resonance = new ResonanceTracker();
    this.score = new ScoreKeeper();
    this.log = [];
    this.events = []; // fx events drained by main.js each frame
    this.rewardChoices = [];
    this.resetBattleFields();
  }

  resetBattleFields() {
    this.turn = 1;
    this.energy = 3;
    this.maxEnergy = 3;
    this.playerShield = 0;
    this.wardenShield = 0;
    this.playerPoison = 0;
    this.wardenBurn = 0;
    this.wardenPoison = 0;
    this.hand = [];
    this.drawPile = [];
    this.discardPile = [];
    this.allies = [];
    this.minions = [];
    this.intent = null;
    this.wardenCharged = false;
    this.wardenFortified = false;
    this.warden = null;
    this.busy = false;
  }

  hasRelic(id) { return this.relics.includes(id); }

  say(line) {
    this.log.push(line);
    if (this.log.length > 40) this.log.shift();
  }

  startRun() {
    this.floor = 0;
    this.playerHp = this.playerMaxHp;
    this.deckList = STARTING_DECK.slice();
    this.relics = [];
    this.resonance = new ResonanceTracker();
    this.score = new ScoreKeeper();
    this.log = [];
    this.startFloor(0);
  }

  startFloor(floor) {
    this.floor = floor;
    const base = WARDENS[floor];
    this.resetBattleFields();
    this.warden = { ...base, hp: base.maxHp };
    this.maxEnergy = 3 + (this.hasRelic('starcompass') ? 1 : 0);
    this.energy = this.maxEnergy;
    if (this.hasRelic('thorncrown')) this.playerShield = 12;
    this.drawPile = shuffled(this.deckList, this.rng).map(instance);
    this.screen = 'battle';
    this.say(`${base.title}: ${base.name} bars the way (${base.maxHp} life).`);
    this.say(base.flavour);
    this.drawCards(5);
    this.intent = chooseIntent(this, this.rng);
  }

  drawCards(n) {
    for (let i = 0; i < n; i += 1) {
      if (this.hand.length >= 8) { this.say('Hand full — a card burns away.'); return; }
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) return;
        this.drawPile = shuffled(this.discardPile.map((c) => c.card.id), this.rng).map(instance);
        this.discardPile = [];
        this.say('Discard reshuffled into the deck.');
      }
      this.hand.push(this.drawPile.pop());
    }
  }

  // --- damage helpers -------------------------------------------------
  damageWarden(amount, source) {
    let left = amount;
    const absorbed = Math.min(this.wardenShield, left);
    this.wardenShield -= absorbed;
    left -= absorbed;
    this.warden.hp -= left;
    this.score.damageDealt += amount;
    this.events.push({ type: 'hit-warden', amount, absorbed, source });
    return left;
  }

  damagePlayer(amount, source) {
    let left = amount;
    const absorbed = Math.min(this.playerShield, left);
    this.playerShield -= absorbed;
    left -= absorbed;
    this.playerHp -= left;
    this.events.push({ type: 'hit-player', amount, absorbed, source });
    return left;
  }

  // --- playing cards --------------------------------------------------
  canPlay(inst) {
    return this.screen === 'battle' && !this.busy && inst.card.cost <= this.energy;
  }

  playCard(uid) {
    const idx = this.hand.findIndex((c) => c.uid === uid);
    if (idx < 0) return false;
    const inst = this.hand[idx];
    if (!this.canPlay(inst)) return false;
    const card = inst.card;
    this.hand.splice(idx, 1);
    this.discardPile.push(inst);
    this.energy -= card.cost;
    this.score.cardsPlayed += 1;
    this.events.push({ type: 'play', card });
    this.say(`You play ${card.name}.`);

    if (card.damage) {
      const hits = card.hits || 1;
      for (let h = 0; h < hits; h += 1) this.damageWarden(card.damage, card.name);
    }
    if (card.shield) { this.playerShield += card.shield; this.score.shieldGained += card.shield; }
    if (card.heal) this.playerHp = Math.min(this.playerMaxHp, this.playerHp + card.heal);
    if (card.energy) this.energy += card.energy;
    if (card.burn) this.wardenBurn += card.burn;
    if (card.poison) this.wardenPoison += card.poison;
    if (card.kind === 'summon') {
      if (this.allies.length >= 3) {
        this.say('Your side is full — the summon fizzles into sparks.');
      } else {
        const bonus = this.hasRelic('phoenixdown') ? 2 : 0;
        this.allies.push({
          name: card.ally.name,
          attack: card.ally.attack + bonus,
          health: card.ally.health,
          maxHealth: card.ally.health,
          glyph: card.ally.glyph,
          mend: card.ally.mend || 0,
          suit: card.suit,
        });
        this.say(`${card.ally.name} takes the field (${card.ally.attack + bonus}/${card.ally.health}).`);
      }
    }
    if (card.draw) this.drawCards(card.draw);

    const combo = this.resonance.record(card.suit);
    if (combo.resonance) this.applyResonance(card.suit, 1);
    if (combo.grand) this.applyResonance(card.suit, 2);

    this.checkBattleEnd();
    return true;
  }

  applyResonance(suit, scale) {
    const label = scale === 2 ? 'GRAND RESONANCE' : 'Resonance';
    this.events.push({ type: 'resonance', suit, grand: scale === 2 });
    if (suit === 'ember') {
      const dmg = (4 + (this.hasRelic('emberheart') ? 3 : 0)) * scale;
      this.damageWarden(dmg, label);
      this.say(`${label} ▲ Ember: ${dmg} damage!`);
    } else if (suit === 'tide') {
      this.drawCards(scale);
      this.say(`${label} ≈ Tide: draw ${scale}.`);
    } else if (suit === 'thorn') {
      this.playerShield += 6 * scale;
      this.say(`${label} ❧ Thorn: +${6 * scale} shield.`);
    } else if (suit === 'star') {
      this.energy += scale;
      this.say(`${label} ✦ Star: +${scale} energy.`);
    }
  }

  // --- end of turn: allies strike, warden acts, ticks resolve ---------
  endTurn() {
    if (this.screen !== 'battle' || this.busy) return;
    this.score.turnsTaken += 1;

    // Allies attack the weakest minion first, else the warden.
    for (const ally of this.allies) {
      if (this.warden.hp <= 0) break;
      const target = this.minions.slice().sort((a, b) => a.health - b.health)[0];
      if (target) {
        target.health -= ally.attack;
        this.events.push({ type: 'ally-hit', ally: ally.name, amount: ally.attack, target: target.name });
        this.say(`${ally.name} hits ${target.name} for ${ally.attack}.`);
      } else {
        this.damageWarden(ally.attack, ally.name);
        this.say(`${ally.name} strikes the Warden for ${ally.attack}.`);
      }
      if (ally.mend) {
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + ally.mend);
        this.say(`${ally.name} mends you for ${ally.mend}.`);
      }
    }
    this.minions = this.minions.filter((m) => m.health > 0);
    if (this.checkBattleEnd()) return;

    // Burn and poison tick on the warden (through shield).
    if (this.wardenBurn > 0) {
      this.warden.hp -= this.wardenBurn;
      this.score.damageDealt += this.wardenBurn;
      this.events.push({ type: 'tick-warden', amount: this.wardenBurn, kind: 'burn' });
      this.say(`Burn sears the Warden for ${this.wardenBurn}.`);
    }
    if (this.wardenPoison > 0) {
      this.warden.hp -= this.wardenPoison;
      this.score.damageDealt += this.wardenPoison;
      this.events.push({ type: 'tick-warden', amount: this.wardenPoison, kind: 'poison' });
      this.say(`Poison bites the Warden for ${this.wardenPoison}.`);
      this.wardenPoison = Math.max(0, this.wardenPoison - 1);
    }
    if (this.checkBattleEnd()) return;

    // The warden executes its telegraphed intent; minions then attack.
    for (const line of executeIntent(this, this)) this.say(line);
    for (const minion of this.minions) {
      // Minions chew through allies first if any stand in the way.
      const guard = this.allies[0];
      if (guard) {
        guard.health -= minion.attack;
        this.events.push({ type: 'minion-hit', amount: minion.attack, target: guard.name });
        this.say(`${minion.name} mauls ${guard.name} for ${minion.attack}.`);
      } else {
        this.damagePlayer(minion.attack, minion.name);
        this.say(`${minion.name} hits you for ${minion.attack}.`);
      }
    }
    this.allies = this.allies.filter((a) => a.health > 0);
    if (this.playerPoison > 0) {
      this.playerHp -= this.playerPoison;
      this.events.push({ type: 'tick-player', amount: this.playerPoison, kind: 'poison' });
      this.say(`Curse poison drains ${this.playerPoison} life.`);
      this.playerPoison = Math.max(0, this.playerPoison - 1);
    }
    if (this.checkBattleEnd()) return;

    // New turn: shield decays, hand cycles, energy refills.
    this.turn += 1;
    this.playerShield = Math.floor(this.playerShield / 2);
    this.discardPile.push(...this.hand);
    this.hand = [];
    this.maxEnergy = Math.min(5, 3 + Math.floor((this.turn - 1) / 3) + (this.hasRelic('starcompass') ? 1 : 0));
    this.energy = this.maxEnergy;
    this.resonance.resetTurn();
    this.drawCards(5 + (this.hasRelic('tideglass') ? 1 : 0));
    this.intent = chooseIntent(this, this.rng);
    this.say(`— Turn ${this.turn}: ${this.warden.name} intends: ${this.intent.text}.`);
  }

  checkBattleEnd() {
    if (this.screen !== 'battle') return true;
    if (this.playerHp <= 0) {
      this.playerHp = 0;
      this.screen = 'defeat';
      this.events.push({ type: 'defeat' });
      this.say('The deep closes over your sigils…');
      return true;
    }
    if (this.warden && this.warden.hp <= 0) {
      this.warden.hp = 0;
      this.score.floorsCleared = this.floor + 1;
      this.events.push({ type: 'floor-clear', floor: this.floor });
      if (this.hasRelic('deepwell')) {
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 8);
      }
      if (this.floor >= WARDENS.length - 1) {
        this.screen = 'victory';
        this.say('The Unmapped Deep is charted. You win!');
      } else {
        this.screen = 'reward';
        this.rewardChoices = this.rollRewards();
        this.say(`${this.warden.name} yields. Choose a reward.`);
      }
      return true;
    }
    return false;
  }

  // Reward draft: two cards and a relic, or three cards once relics run out.
  rollRewards() {
    const rareCards = CARD_CATALOGUE.filter((c) => c.rarity === 'rare');
    const picks = shuffled(rareCards, this.rng).slice(0, 2)
      .map((card) => ({ type: 'card', card }));
    const freshRelics = RELICS.filter((r) => !this.relics.includes(r.id));
    if (freshRelics.length > 0) {
      const relic = shuffled(freshRelics, this.rng)[0];
      picks.splice(1, 0, { type: 'relic', relic });
    } else {
      picks.push({ type: 'card', card: shuffled(rareCards, this.rng)[2] });
    }
    return picks;
  }

  chooseReward(index) {
    const pick = this.rewardChoices[index];
    if (!pick || this.screen !== 'reward') return;
    if (pick.type === 'card') {
      this.deckList.push(pick.card.id);
      this.say(`${pick.card.name} joins your deck (${this.deckList.length} cards).`);
    } else {
      this.relics.push(pick.relic.id);
      this.say(`Relic claimed: ${pick.relic.name}.`);
    }
    this.rewardChoices = [];
    this.startFloor(this.floor + 1);
  }
}
