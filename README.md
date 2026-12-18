# Tidebound Sigils

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Hagai17/tidebound-sigils/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Hagai17/tidebound-sigils/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A duelling card game in three floors, built for the make.fun
"Make the best card game" bounty. Pure static files, no build step,
no network: serve `game/` with any static server and open `index.html`.

## The duel

You are the Sigil-Bearer, climbing past three Wardens — Mirela, Keeper
of Reeds; Voss, the Ember Auditor; and the Hollow Cartographer — with a
20-card deck across four suits: **Ember ▲**, **Tide ≈**, **Thorn ❧**
and **Star ✦**.

- **Resonance** is the combo heart: play two cards of one suit in a
  turn for that suit's bonus (Ember burns for 4, Tide draws, Thorn
  shields, Star refunds energy); a third card of the suit triggers a
  **Grand Resonance** at double strength.
- Each Warden telegraphs its next move — attack, summon, fortify,
  curse, or a charged heavy blow — so every hand is a planning puzzle:
  shield the blow you can see coming, or race it down first.
- Summons hold the board: your Phoenix, Leviathan Pup, Grove Keeper and
  Comet Herald trade blows with the Warden's minions each turn, while
  burn and poison tick through shield.
- Clear a floor to draft a reward: a rare card for your deck, or a
  permanent relic (Tideglass Lens, Emberheart, Star Compass…) that
  bends the rest of the run.
- Energy grows as the duel deepens, shield halves each turn, and the
  score ledger rewards damage, Resonances and floors cleared.

## Controls

- Mouse: click a glowing card to play it; click END TURN when done.
- Keys `1`–`8`: play a card from hand. `Space`: end turn.
- `R`: restart the run. `M`: mute the synthesized sound.

## Layout

- `game/src/cards.js` — suits, the 20-card catalogue, wardens, relics
- `game/src/state.js` — seeded turn engine: piles, energy, ticks, floors
- `game/src/enemy-ai.js` — readable warden intent cycle
- `game/src/combos.js` — Resonance tracking and the score ledger
- `game/src/render.js` — table, card faces, HUD and screens
- `game/src/fx.js` — particles, floating numbers, screen shake
- `game/src/sound.js` — WebAudio synth effects, no audio files
- `game/src/main.js` — input wiring and deterministic screenshot scenes
- `main.ts` — hand-in program; writes `dossier.json` via the kit library

MIT licensed. All names, art (drawn with CSS and glyphs) and sounds
(synthesized) are original to this entry.
