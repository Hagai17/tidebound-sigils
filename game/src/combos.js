// Resonance: the combo heart of Tidebound Sigils. Playing two cards of
// the same suit in one turn triggers that suit's Resonance bonus; a third
// card of the suit triggers Grand Resonance (double bonus, big score).
// This module is pure scoring logic — state.js applies the effects.

import { SUITS } from './cards.js';

export class ResonanceTracker {
  constructor() {
    this.playedThisTurn = [];   // suits in play order
    this.triggered = new Set(); // suits whose Resonance already fired
    this.grandTriggered = new Set();
    this.totalResonances = 0;
    this.totalGrands = 0;
    this.bestChain = 0;
  }

  resetTurn() {
    this.playedThisTurn = [];
    this.triggered = new Set();
    this.grandTriggered = new Set();
  }

  countOf(suit) {
    return this.playedThisTurn.filter((s) => s === suit).length;
  }

  // Record a played card; returns {resonance, grand, suit} for the engine.
  record(suit) {
    this.playedThisTurn.push(suit);
    const n = this.countOf(suit);
    this.bestChain = Math.max(this.bestChain, n);
    let resonance = false;
    let grand = false;
    if (n === 2 && !this.triggered.has(suit)) {
      resonance = true;
      this.triggered.add(suit);
      this.totalResonances += 1;
    }
    if (n === 3 && !this.grandTriggered.has(suit)) {
      grand = true;
      this.grandTriggered.add(suit);
      this.totalGrands += 1;
    }
    return { resonance, grand, suit, count: n };
  }

  // Human-readable meter state for the HUD: one pip row per suit in hand.
  meter(handSuits) {
    return Object.keys(SUITS).map((suit) => ({
      suit,
      glyph: SUITS[suit].glyph,
      colour: SUITS[suit].colour,
      played: this.countOf(suit),
      inHand: handSuits.filter((s) => s === suit).length,
      lit: this.triggered.has(suit),
      grand: this.grandTriggered.has(suit),
    }));
  }
}

// Score is the run's bragging number: damage dealt, combos, floors cleared.
export class ScoreKeeper {
  constructor() {
    this.damageDealt = 0;
    this.cardsPlayed = 0;
    this.floorsCleared = 0;
    this.turnsTaken = 0;
    this.shieldGained = 0;
  }

  total(resonance) {
    return this.damageDealt * 10
      + resonance.totalResonances * 150
      + resonance.totalGrands * 400
      + this.floorsCleared * 1000
      + this.cardsPlayed * 5;
  }

  breakdown(resonance) {
    return [
      ['Damage dealt', this.damageDealt, this.damageDealt * 10],
      ['Resonances', resonance.totalResonances, resonance.totalResonances * 150],
      ['Grand Resonances', resonance.totalGrands, resonance.totalGrands * 400],
      ['Floors cleared', this.floorsCleared, this.floorsCleared * 1000],
      ['Cards played', this.cardsPlayed, this.cardsPlayed * 5],
    ];
  }
}
