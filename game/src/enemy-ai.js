// Warden AI: a readable intent cycle. The next move is always telegraphed
// on the table (sword / summon / shield / charge) so the player can plan
// shield and burst turns around it — counterplay, not coin flips.

export const INTENTS = {
  attack: { glyph: '⚔', label: 'Attack' },
  heavy:  { glyph: '☠', label: 'Heavy blow' },
  summon: { glyph: '♟', label: 'Summon' },
  shield: { glyph: '⛨', label: 'Fortify' },
  charge: { glyph: '◎', label: 'Charging…' },
  curse:  { glyph: '☾', label: 'Curse' },
};

// Decide the warden's next intent from the battle state. Deterministic
// given the seeded rng: same seed, same duel, every run.
export function chooseIntent(state, rng) {
  const w = state.warden;
  const hpFrac = w.hp / w.maxHp;
  const minions = state.minions.length;
  const turn = state.turn;

  // A charged warden always unleashes the heavy blow next.
  if (state.wardenCharged) {
    return { kind: 'heavy', amount: w.heavy, text: `Heavy blow for ${w.heavy}` };
  }
  // Opening move teaches the summon; later floors summon when the board
  // is thin, but never flood past three minions.
  if (turn === 1) return summonIntent(state);
  if (minions === 0 && rng() < 0.55) return summonIntent(state);
  if (minions < 3 && rng() < 0.22) return summonIntent(state);
  // Hurt wardens fortify once, then fight angry.
  if (hpFrac < 0.45 && !state.wardenFortified && rng() < 0.7) {
    return { kind: 'shield', amount: 10 + state.floor * 3, text: `Fortify +${10 + state.floor * 3} shield` };
  }
  // Every few turns the warden charges a telegraphed heavy blow.
  if (turn % 4 === 3) {
    return { kind: 'charge', amount: w.heavy, text: `Charging a ${w.heavy} blow…` };
  }
  // Occasional curse: poison on the player that ticks through shield.
  if (state.floor >= 1 && rng() < 0.18) {
    return { kind: 'curse', amount: 3, text: 'Curse: 3 poison' };
  }
  const jitter = Math.floor(rng() * 3) - 1;
  const amount = Math.max(3, w.attack + jitter);
  return { kind: 'attack', amount, text: `Attack for ${amount}` };
}

function summonIntent(state) {
  const w = state.warden;
  return {
    kind: 'summon',
    amount: w.summonAtk,
    text: `Summon ${w.summonName} ${w.summonAtk}/${w.summonHp}`,
  };
}

// Execute the telegraphed intent. Returns log lines + fx events; the
// engine in state.js owns the actual hit-point bookkeeping helpers.
export function executeIntent(state, helpers) {
  const intent = state.intent;
  const lines = [];
  if (!intent) return lines;
  switch (intent.kind) {
    case 'attack':
    case 'heavy':
      helpers.damagePlayer(intent.amount, state.warden.name);
      state.wardenCharged = false;
      lines.push(`${state.warden.name} strikes for ${intent.amount}.`);
      break;
    case 'summon':
      if (state.minions.length < 3) {
        state.minions.push({
          name: state.warden.summonName,
          attack: state.warden.summonAtk,
          health: state.warden.summonHp,
          maxHealth: state.warden.summonHp,
          glyph: '♟',
        });
        lines.push(`${state.warden.summonName} joins the Warden's side.`);
      } else {
        helpers.damagePlayer(4, state.warden.name);
        lines.push('The board is full — the Warden lashes out for 4.');
      }
      break;
    case 'shield':
      state.wardenShield += intent.amount;
      state.wardenFortified = true;
      lines.push(`${state.warden.name} fortifies (+${intent.amount} shield).`);
      break;
    case 'charge':
      state.wardenCharged = true;
      lines.push(`${state.warden.name} is charging a heavy blow!`);
      break;
    case 'curse':
      state.playerPoison += intent.amount;
      lines.push(`A curse settles on you (${intent.amount} poison).`);
      break;
    default:
      break;
  }
  return lines;
}
