// Rendering: builds the table, card faces, HUD rails, log feed and the
// title / reward / victory / defeat screens as HTML. Pure view code —
// main.js owns input and re-renders after every state change.

import { SUITS, WARDENS, relicById } from './cards.js';
import { INTENTS } from './enemy-ai.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function hpBar(hp, max, colour) {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%;background:${colour}"></div>
    <span class="hptext">${hp} / ${max}</span></div>`;
}

export function cardFace(card, opts = {}) {
  const suit = SUITS[card.suit];
  const playable = opts.playable ? 'playable' : '';
  const dim = opts.dim ? 'dim' : '';
  const key = opts.keyHint ? `<span class="keyhint">${opts.keyHint}</span>` : '';
  return `<div class="card ${playable} ${dim}" data-uid="${opts.uid ?? ''}"
      style="--suit:${suit.colour};--deep:${suit.deep};--rot:${opts.rot || 0}deg;--lift:${opts.lift || 0}px;z-index:${opts.z || 1}"
      title="${esc(card.name)} — ${esc(card.text)}">
    <div class="card-cost">${card.cost}</div>
    <div class="card-suit" title="${suit.name}">${suit.glyph}</div>
    <div class="card-art"><span>${card.art}</span></div>
    <div class="card-name">${esc(card.name)}</div>
    <div class="card-kind">${card.kind} · ${suit.name}</div>
    <div class="card-text">${esc(card.text)}</div>
    <div class="card-rarity ${card.rarity}">${card.rarity === 'rare' ? '◆ rare' : '● common'}</div>
    ${key}
  </div>`;
}

function creatureChip(c, side) {
  const pct = Math.max(0, (c.health / c.maxHealth) * 100);
  return `<div class="creature ${side}">
    <div class="creature-glyph">${c.glyph}</div>
    <div class="creature-main">
      <div class="creature-name">${esc(c.name)}</div>
      <div class="creature-stats"><span class="atk">⚔ ${c.attack}</span>
        <span class="chp">♥ ${c.health}/${c.maxHealth}</span>${c.mend ? `<span class="mend">✚ ${c.mend}/turn</span>` : ''}</div>
      <div class="creature-bar"><div style="width:${pct}%"></div></div>
    </div></div>`;
}

function emptySlot(label) {
  return `<div class="creature empty"><div class="creature-glyph">·</div>
    <div class="creature-main"><div class="creature-name dim-text">${label}</div></div></div>`;
}

function statusPills(duel) {
  const pills = [];
  if (duel.wardenShield > 0) pills.push(`<span class="pill shield">⛨ ${duel.wardenShield} shield</span>`);
  if (duel.wardenBurn > 0) pills.push(`<span class="pill burn">▲ ${duel.wardenBurn} burn</span>`);
  if (duel.wardenPoison > 0) pills.push(`<span class="pill poison">☘ ${duel.wardenPoison} poison</span>`);
  if (duel.wardenCharged) pills.push('<span class="pill charge">◎ CHARGED</span>');
  return pills.join('') || '<span class="pill none">no effects</span>';
}

function resonanceMeter(duel) {
  const handSuits = duel.hand.map((c) => c.card.suit);
  const rows = duel.resonance.meter(handSuits).map((m) => {
    const pips = [0, 1, 2].map((i) =>
      `<span class="pip ${i < m.played ? 'on' : ''}" style="--suit:${m.colour}"></span>`).join('');
    const state = m.grand ? '<b class="grand-tag">GRAND!</b>' : m.lit ? '<b class="lit-tag">RESONANT</b>' : '';
    return `<div class="res-row"><span class="res-glyph" style="color:${m.colour}">${m.glyph}</span>
      <span class="res-name">${SUITS[m.suit].name}</span>${pips}
      <span class="res-hand">${m.inHand} in hand</span>${state}</div>`;
  }).join('');
  return `<div class="panel resonance-panel"><div class="panel-title">RESONANCE — 2 of a suit = bonus</div>${rows}</div>`;
}

// Counterplay readout under the telegraphed intent: how much of the
// incoming blow your current shield (and allies soaking minions) stops.
function intentOutlook(duel) {
  const intent = duel.intent;
  if (!intent || (intent.kind !== 'attack' && intent.kind !== 'heavy')) return '';
  const minionAtk = duel.allies.length ? 0
    : duel.minions.reduce((sum, m) => sum + m.attack, 0);
  const incoming = intent.amount + minionAtk;
  const through = Math.max(0, incoming - duel.playerShield);
  return through === 0
    ? ' <span class="outlook safe">— your shield covers it</span>'
    : ` <span class="outlook warn">— ${through} will get through</span>`;
}

export function renderBattle(duel) {
  const w = duel.warden;
  const intent = duel.intent ? INTENTS[duel.intent.kind] : null;
  const orbs = Array.from({ length: duel.maxEnergy }, (_, i) =>
    `<span class="orb ${i < duel.energy ? 'full' : ''}">✦</span>`).join('');
  const floorPips = WARDENS.map((_, i) =>
    `<span class="floor-pip ${i < duel.floor ? 'done' : i === duel.floor ? 'now' : ''}">${i + 1}</span>`).join('<span class="floor-link"></span>');
  const relics = duel.relics.length
    ? duel.relics.map((id) => { const r = relicById(id); return `<span class="relic-chip" title="${esc(r.name)}: ${esc(r.text)}">${r.glyph} ${esc(r.name)}</span>`; }).join('')
    : '<span class="dim-text">no relics yet — clear a floor</span>';
  const hand = duel.hand.map((inst, i) => {
    const n = duel.hand.length;
    const mid = (n - 1) / 2;
    return cardFace(inst.card, {
      uid: inst.uid,
      playable: duel.canPlay(inst),
      dim: !duel.canPlay(inst),
      rot: (i - mid) * 3.2,
      lift: Math.abs(i - mid) * 5,
      z: i + 1,
      keyHint: i + 1,
    });
  }).join('');
  const minions = [0, 1, 2].map((i) => duel.minions[i]
    ? creatureChip(duel.minions[i], 'foe') : emptySlot('minion slot')).join('');
  const allies = [0, 1, 2].map((i) => duel.allies[i]
    ? creatureChip(duel.allies[i], 'ally') : emptySlot('ally slot — summon!')).join('');
  const logLines = duel.log.slice(-6).map((l, i, arr) =>
    `<div class="log-line ${i === arr.length - 1 ? 'fresh' : ''}">${esc(l)}</div>`).join('');

  return `<div class="battle">
    <header class="topbar">
      <div class="brand">✦ TIDEBOUND SIGILS</div>
      <div class="floor-track">${floorPips}<span class="floor-name">${esc(w.title)}</span></div>
      <div class="top-stats">
        <span>Turn <b>${duel.turn}</b></span>
        <span>Score <b>${duel.score.total(duel.resonance).toLocaleString('en-US')}</b></span>
        <span>Deck <b>${duel.deckList.length}</b></span>
        <button class="mini-btn" data-action="mute" title="Mute (M)">♪</button>
        <button class="mini-btn" data-action="restart" title="Restart run (R)">↺</button>
      </div>
    </header>

    <aside class="rail left-rail">
      <div class="warden-card" id="warden-card" style="--wc:${w.colour}">
        <div class="warden-glyph">${w.glyph}</div>
        <div class="warden-name">${esc(w.name)}</div>
        <div class="warden-flavour">${esc(w.flavour)}</div>
        ${hpBar(w.hp, w.maxHp, w.colour)}
        <div class="pill-row">${statusPills(duel)}</div>
        <div class="intent-banner ${duel.intent && duel.intent.kind === 'heavy' ? 'danger' : ''}">
          <span class="intent-glyph">${intent ? intent.glyph : '?'}</span>
          <span>Next: <b>${duel.intent ? esc(duel.intent.text) : '…'}</b>${intentOutlook(duel)}</span>
        </div>
      </div>
      <div class="player-card" id="player-card">
        <div class="player-head"><span class="player-glyph">♔</span>
          <div><div class="player-name">You, the Sigil-Bearer</div>
          <div class="player-sub">Floor ${duel.floor + 1} of 3 · ${duel.score.cardsPlayed} cards played</div></div></div>
        ${hpBar(duel.playerHp, duel.playerMaxHp, '#7ed957')}
        <div class="pill-row">
          <span class="pill shield">⛨ ${duel.playerShield} shield</span>
          ${duel.playerPoison > 0 ? `<span class="pill poison">☘ ${duel.playerPoison} poison</span>` : ''}
          <span class="pill none">hand ${duel.hand.length}/8</span>
        </div>
        <div class="energy-row"><span class="energy-label">ENERGY</span>${orbs}
          <b class="energy-num">${duel.energy}/${duel.maxEnergy}</b></div>
        <div class="relic-row">${relics}</div>
      </div>
    </aside>

    <main class="table-centre">
      <div class="board-row foe-row"><div class="row-label">WARDEN'S MINIONS</div>${minions}</div>
      <div class="versus-strip">
        <span class="vs-line"></span>
        <span class="vs-badge">⚔ ${duel.allies.reduce((s, a) => s + a.attack, 0)} ally attack vs ${duel.minions.reduce((s, m) => s + m.attack, 0)} minion attack</span>
        <span class="vs-line"></span>
      </div>
      <div class="board-row ally-row"><div class="row-label">YOUR ALLIES</div>${allies}</div>
      <div class="hand-fan" id="hand-fan">${hand || '<div class="empty-hand">No cards — end the turn to draw.</div>'}</div>
    </main>

    <aside class="rail right-rail">
      ${resonanceMeter(duel)}
      <div class="panel log-panel"><div class="panel-title">DUEL LOG</div>${logLines}</div>
      <div class="pile-row">
        <div class="pile"><div class="pile-glyph">🂠</div><b>${duel.drawPile.length}</b><span>draw</span></div>
        <div class="pile"><div class="pile-glyph">🂡</div><b>${duel.discardPile.length}</b><span>discard</span></div>
        <button class="end-turn" data-action="end-turn">END TURN<span>Space</span></button>
      </div>
      <div class="hint-line">Click a glowing card (or press 1–8). Two of a suit = Resonance. Shield halves each turn.</div>
    </aside>
  </div>`;
}

export function renderTitle(sampleCards) {
  const suitRows = Object.values(SUITS).map((s) =>
    `<div class="suit-row"><span class="suit-glyph" style="color:${s.colour}">${s.glyph}</span>
     <b>${s.name}</b><span>Resonance: ${s.resonance}</span></div>`).join('');
  const wardenRows = WARDENS.map((w, i) =>
    `<div class="title-warden"><span class="tw-glyph" style="color:${w.colour}">${w.glyph}</span>
     <div><b>${esc(w.name)}</b><div class="dim-text">${esc(w.title)} · ${w.maxHp} life · summons ${esc(w.summonName)}</div></div>
     <span class="tw-floor">${i + 1}</span></div>`).join('');
  const fan = sampleCards.map((card, i) => cardFace(card, {
    rot: (i - 2) * 7, lift: Math.abs(i - 2) * 9, z: i + 1, playable: true,
  })).join('');
  return `<div class="title-screen">
    <div class="title-left">
      <div class="title-kicker">A DUELLING CARD GAME IN THREE FLOORS</div>
      <h1 class="game-title">TIDEBOUND<br><span>SIGILS</span></h1>
      <p class="title-blurb">Out-duel three Wardens with a 20-card deck of Ember, Tide, Thorn and Star.
        Chain two cards of one suit for <b>Resonance</b>, three for a <b>Grand Resonance</b> —
        read each Warden's telegraphed intent, shield the heavy blows, and draft relics between floors.</p>
      <div class="suit-legend">${suitRows}</div>
      <button class="big-btn" data-action="start">▶ &nbsp;BEGIN THE DUEL</button>
      <div class="title-keys">Mouse: click cards · Keys 1–8: play · Space: end turn · R: restart · M: mute</div>
    </div>
    <div class="title-right">
      <div class="title-fan">${fan}</div>
      <div class="title-wardens"><div class="panel-title">THE THREE WARDENS</div>${wardenRows}</div>
    </div>
  </div>`;
}

export function renderReward(duel) {
  const choices = duel.rewardChoices.map((pick, i) => {
    if (pick.type === 'card') {
      return `<button class="reward-choice" data-action="reward" data-index="${i}">
        <div class="reward-tag">ADD TO DECK</div>${cardFace(pick.card, { playable: true })}
        <div class="reward-key">press ${i + 1}</div></button>`;
    }
    const r = pick.relic;
    return `<button class="reward-choice relic-choice" data-action="reward" data-index="${i}">
      <div class="reward-tag gold">RELIC</div>
      <div class="relic-big-glyph">${r.glyph}</div>
      <div class="relic-big-name">${esc(r.name)}</div>
      <div class="relic-big-text">${esc(r.text)}</div>
      <div class="reward-key">press ${i + 1}</div></button>`;
  }).join('');
  return `<div class="reward-screen">
    <div class="reward-head">
      <div class="reward-kicker">FLOOR ${duel.floor + 1} CLEARED — ${esc(duel.warden.name)} YIELDS</div>
      <h2>Choose your reward</h2>
      <div class="reward-sub">Life ${duel.playerHp}/${duel.playerMaxHp} · Deck ${duel.deckList.length} cards ·
        Score ${duel.score.total(duel.resonance).toLocaleString('en-US')} · Next: ${esc(WARDENS[duel.floor + 1].name)} (${WARDENS[duel.floor + 1].maxHp} life)</div>
    </div>
    <div class="reward-row">${choices}</div>
  </div>`;
}

export function renderEnd(duel, won) {
  const rows = duel.score.breakdown(duel.resonance).map(([label, count, pts]) =>
    `<div class="score-row"><span>${label}</span><span>× ${count}</span><b>${pts.toLocaleString('en-US')}</b></div>`).join('');
  const relics = duel.relics.length
    ? duel.relics.map((id) => { const r = relicById(id); return `<span class="relic-chip">${r.glyph} ${esc(r.name)}</span>`; }).join('')
    : '<span class="dim-text">none claimed</span>';
  const floorRows = WARDENS.map((w, i) => {
    const state = i < duel.score.floorsCleared ? '✓ cleared' : i === duel.floor ? (won ? '✓ cleared' : '✗ fell here') : '— unreached';
    return `<div class="end-floor"><span style="color:${w.colour}">${w.glyph}</span>
      <span class="end-floor-name">${esc(w.name)}</span><b>${state}</b></div>`;
  }).join('');
  return `<div class="end-screen ${won ? 'won' : 'lost'}">
    <div class="end-left">
      <div class="end-kicker">${won ? 'ALL THREE WARDENS YIELD' : `THE DEEP KEEPS ITS SECRET — FLOOR ${duel.floor + 1}`}</div>
      <h2 class="end-title">${won ? '✦ VICTORY ✦' : '☾ DEFEAT ☾'}</h2>
      <p class="end-blurb">${won
        ? 'The Hollow Cartographer folds its blank maps. Every suit sang in turn — the deep is charted, and the sigils are yours.'
        : `${esc(duel.warden.name)} stands over the scattered sigils. Shuffle, breathe, and chain your suits tighter next dive.`}</p>
      <div class="end-floors">${floorRows}</div>
      <button class="big-btn" data-action="start">↺ &nbsp;${won ? 'DUEL AGAIN' : 'TRY AGAIN'}</button>
      <div class="title-keys">Press Enter or R for a fresh run</div>
    </div>
    <div class="end-right">
      <div class="panel score-panel"><div class="panel-title">RUN SCORE</div>${rows}
        <div class="score-total"><span>TOTAL</span><b>${duel.score.total(duel.resonance).toLocaleString('en-US')}</b></div></div>
      <div class="panel"><div class="panel-title">RUN LEDGER</div>
        <div class="ledger-grid">
          <span>Turns taken</span><b>${duel.score.turnsTaken}</b>
          <span>Best suit chain</span><b>${duel.resonance.bestChain} in a turn</b>
          <span>Shield gained</span><b>${duel.score.shieldGained}</b>
          <span>Final life</span><b>${duel.playerHp}/${duel.playerMaxHp}</b>
          <span>Deck size</span><b>${duel.deckList.length} cards</b>
        </div>
        <div class="panel-title" style="margin-top:8px">RELICS</div>
        <div class="relic-row">${relics}</div>
      </div>
    </div>
  </div>`;
}
