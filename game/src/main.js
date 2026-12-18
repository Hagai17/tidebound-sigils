// Entry point: wires the duel engine to the DOM — mouse and keyboard
// input, stage scaling, fx/sound reactions to engine events, and the
// deterministic ?shot= scenes used to photograph the game for the entry.

import { Duel } from './state.js';
import { SUITS, cardById } from './cards.js';
import { renderBattle, renderTitle, renderReward, renderEnd } from './render.js';
import { ParticleField, floatText, shakeStage, flashElement } from './fx.js';
import { SoundSynth } from './sound.js';

const stage = document.getElementById('stage');
const root = document.getElementById('screen-root');
const floatLayer = document.getElementById('float-layer');
const toast = document.getElementById('toast');
const particles = new ParticleField(document.getElementById('fx-canvas'));
const sound = new SoundSynth();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;
const duel = new Duel(seed);
let toastTimer = null;

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 480);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function showToast(text) {
  toast.textContent = text;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 1600);
}

const TITLE_SAMPLE = ['ashen-phoenix', 'riptide', 'starfall', 'briar-wall', 'comet-herald']
  .map(cardById);

function render() {
  if (duel.screen === 'title') root.innerHTML = renderTitle(TITLE_SAMPLE);
  else if (duel.screen === 'battle') root.innerHTML = renderBattle(duel);
  else if (duel.screen === 'reward') root.innerHTML = renderReward(duel);
  else if (duel.screen === 'victory') root.innerHTML = renderEnd(duel, true);
  else if (duel.screen === 'defeat') root.innerHTML = renderEnd(duel, false);
}

// Translate engine events into particles, floating numbers and sound.
function drainEvents() {
  for (const ev of duel.events.splice(0)) {
    if (ev.type === 'play') {
      sound.cardPlay(ev.card.suit);
      particles.burst(640, 356, SUITS[ev.card.suit].colour, 16, 2.4);
    } else if (ev.type === 'hit-warden') {
      sound.hitWarden(ev.amount >= 10);
      flashElement(document.getElementById('warden-card'));
      floatText(floatLayer, 128, 118, `-${ev.amount}`, '');
      particles.burst(128, 118, '#ffd76a', ev.amount >= 10 ? 30 : 18, 3);
      if (ev.amount >= 14) shakeStage(stage, 5);
    } else if (ev.type === 'hit-player') {
      sound.hitPlayer(ev.amount >= 12);
      flashElement(document.getElementById('player-card'));
      floatText(floatLayer, 128, 330, `-${ev.amount}`, 'hurt');
      particles.burst(128, 330, '#ff6b6b', 20, 3);
      if (ev.amount >= 12) shakeStage(stage, 7);
    } else if (ev.type === 'resonance') {
      sound.resonance(ev.suit, ev.grand);
      const label = ev.grand ? 'GRAND RESONANCE!' : 'RESONANCE!';
      floatText(floatLayer, 640, 196, `${SUITS[ev.suit].glyph} ${label}`, 'res');
      showToast(`${SUITS[ev.suit].glyph} ${label} ${SUITS[ev.suit].name}: ${SUITS[ev.suit].resonance}`);
      particles.ring(640, 210, SUITS[ev.suit].colour);
      particles.burst(640, 210, SUITS[ev.suit].colour, ev.grand ? 46 : 26, 3.6);
    } else if (ev.type === 'tick-warden') {
      floatText(floatLayer, 128, 150, `${ev.kind === 'burn' ? '▲' : '☘'} -${ev.amount}`, ev.kind === 'burn' ? '' : 'good');
    } else if (ev.type === 'tick-player') {
      floatText(floatLayer, 128, 362, `☘ -${ev.amount}`, 'hurt');
    } else if (ev.type === 'ally-hit' || ev.type === 'minion-hit') {
      floatText(floatLayer, 640, ev.type === 'ally-hit' ? 96 : 196, `-${ev.amount}`, ev.type === 'ally-hit' ? '' : 'hurt');
      particles.burst(640, ev.type === 'ally-hit' ? 96 : 196, '#ffe9a8', 12, 2.2);
    } else if (ev.type === 'floor-clear') {
      sound.floorClear();
      particles.burst(640, 200, '#ffd76a', 60, 4.2);
    } else if (ev.type === 'victory') {
      sound.victory();
    } else if (ev.type === 'defeat') {
      sound.defeat();
      shakeStage(stage, 8);
    }
  }
  if (duel.screen === 'victory') sound.victory();
}

function act(fn) {
  fn();
  render();
  drainEvents();
}

root.addEventListener('click', (event) => {
  const cardEl = event.target.closest('.hand-fan .card');
  if (cardEl && cardEl.dataset.uid) {
    const uid = Number(cardEl.dataset.uid);
    const inst = duel.hand.find((c) => c.uid === uid);
    if (inst && !duel.canPlay(inst)) {
      showToast(`Not enough energy — ${inst.card.name} costs ${inst.card.cost}.`);
      sound.uiClick();
      return;
    }
    act(() => duel.playCard(uid));
    return;
  }
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'start') act(() => { sound.ensure(); duel.startRun(); });
  else if (action === 'end-turn') act(() => duel.endTurn());
  else if (action === 'reward') act(() => duel.chooseReward(Number(btn.dataset.index)));
  else if (action === 'restart') act(() => duel.startRun());
  else if (action === 'mute') {
    sound.muted = !sound.muted;
    showToast(sound.muted ? 'Sound off' : 'Sound on');
  }
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { sound.muted = !sound.muted; showToast(sound.muted ? 'Sound off' : 'Sound on'); return; }
  if (duel.screen === 'title' && (key === 'enter' || key === ' ')) {
    event.preventDefault(); act(() => { sound.ensure(); duel.startRun(); }); return;
  }
  if ((duel.screen === 'victory' || duel.screen === 'defeat') && (key === 'enter' || key === 'r')) {
    act(() => duel.startRun()); return;
  }
  if (key === 'r' && duel.screen === 'battle') { act(() => duel.startRun()); return; }
  if (duel.screen === 'reward' && ['1', '2', '3'].includes(key)) {
    act(() => duel.chooseReward(Number(key) - 1)); return;
  }
  if (duel.screen !== 'battle') return;
  if (key === ' ' || key === 'enter') { event.preventDefault(); act(() => duel.endTurn()); return; }
  const n = Number(key);
  if (n >= 1 && n <= duel.hand.length) {
    const inst = duel.hand[n - 1];
    if (!duel.canPlay(inst)) { showToast(`Not enough energy — ${inst.card.name} costs ${inst.card.cost}.`); return; }
    act(() => duel.playCard(inst.uid));
  }
});

// Ambient particle loop (visual only; game state never depends on it).
function frame() {
  particles.step();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// --- deterministic screenshot scenes (?shot=cover|title|victory|defeat) ---
// Each builds a real mid-game state through the engine, then photographs
// exactly what a player would see. Same seed, same scene, every run.
function handOf(ids) {
  return ids.map((id, i) => ({ uid: 9000 + i, card: cardById(id) }));
}

function sceneCover() {
  duel.startRun();
  duel.relics = ['tideglass', 'emberheart'];
  duel.deckList.push('ashen-phoenix', 'starfall');
  duel.startFloor(1); // Voss, the Ember Auditor
  duel.turn = 4;
  duel.warden.hp = 38;
  duel.wardenShield = 6;
  duel.wardenBurn = 3;
  duel.wardenPoison = 2;
  duel.playerHp = 31;
  duel.playerShield = 9;
  duel.maxEnergy = 4;
  duel.energy = 3;
  duel.minions = [
    { name: 'Ledger Imp', attack: 4, health: 5, maxHealth: 7, glyph: '♟' },
    { name: 'Ledger Imp', attack: 4, health: 7, maxHealth: 7, glyph: '♟' },
    { name: 'Ledger Imp', attack: 4, health: 3, maxHealth: 7, glyph: '♟' },
  ];
  duel.allies = [
    { name: 'Ashen Phoenix', attack: 5, health: 4, maxHealth: 6, glyph: '♞', mend: 0, suit: 'ember' },
    { name: 'Grove Keeper', attack: 2, health: 8, maxHealth: 8, glyph: '♝', mend: 2, suit: 'thorn' },
    { name: 'Leviathan Pup', attack: 3, health: 9, maxHealth: 9, glyph: '♟', mend: 0, suit: 'tide' },
  ];
  duel.hand = handOf(['pyre-lance', 'cinder-jab', 'mist-veil', 'nova-bolt', 'venom-seed', 'fate-draw']);
  duel.drawPile = handOf(['riptide', 'briar-wall', 'twin-sparks', 'orbit-sigil', 'undertow', 'thorn-lash', 'nova-bolt', 'mist-veil', 'cinder-jab']);
  duel.discardPile = handOf(['ember-hex', 'riptide', 'briar-wall', 'twin-sparks', 'orbit-sigil', 'cinder-jab', 'mist-veil']);
  duel.resonance.playedThisTurn = ['ember'];
  duel.resonance.totalResonances = 3;
  duel.resonance.totalGrands = 1;
  duel.resonance.bestChain = 3;
  duel.score.damageDealt = 86;
  duel.score.cardsPlayed = 17;
  duel.score.turnsTaken = 9;
  duel.score.floorsCleared = 1;
  duel.intent = { kind: 'charge', amount: 16, text: 'Charging a 16 blow…' };
  duel.log = [
    'Floor II — The Counting House: Voss bars the way (62 life).',
    'Ashen Phoenix strikes the Warden for 5.',
    'Burn sears the Warden for 3.',
    'Ledger Imp mauls Ashen Phoenix for 4.',
    'You play Cinder Jab.',
    'RESONANCE ▲ Ember: 7 damage!',
    '— Turn 4: Voss is charging a heavy blow!',
  ];
}

function sceneEnd(won) {
  duel.startRun();
  duel.relics = won ? ['tideglass', 'emberheart', 'starcompass'] : ['thorncrown'];
  duel.deckList.push('ashen-phoenix', 'starfall');
  duel.startFloor(won ? 2 : 1);
  duel.playerHp = won ? 17 : 0;
  duel.warden.hp = won ? 0 : 24;
  duel.score.damageDealt = won ? 212 : 118;
  duel.score.cardsPlayed = won ? 41 : 23;
  duel.score.turnsTaken = won ? 19 : 12;
  duel.score.shieldGained = won ? 96 : 58;
  duel.score.floorsCleared = won ? 3 : 1;
  duel.resonance.totalResonances = won ? 9 : 4;
  duel.resonance.totalGrands = won ? 3 : 1;
  duel.resonance.bestChain = 3;
  duel.screen = won ? 'victory' : 'defeat';
}

const shot = params.get('shot');
if (shot === 'cover') sceneCover();
else if (shot === 'victory') sceneEnd(true);
else if (shot === 'defeat') sceneEnd(false);
else if (shot === 'reward') {
  duel.startRun();
  duel.warden.hp = 0;
  duel.score.floorsCleared = 1;
  duel.screen = 'reward';
  duel.rewardChoices = duel.rollRewards();
}
render();
