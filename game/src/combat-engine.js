// combat-engine.js — turn-based combat for LAST CONNECTION, pure state in,
// pure state out (no DOM), so the same engine the browser plays can be
// play-tested headlessly. Statuses: Weak (-25% attack damage), Vulnerable
// (+50% damage taken), Strength (+damage per hit), Soot (damage at turn
// start, then -1). Enemy intents come from foes-and-intents.js patterns.

import { CARD_BY_ID, upgradedValues } from './cards-data.js';
import { FOE_BY_ID, currentIntent } from './foes-and-intents.js';
import { hasRelic } from './relics-data.js';
import { newConnection, playIntoConnection, scaleNumber } from './connection-combo.js';
import { shuffle } from './rail-map.js';

let uidCounter = 1;
export const inst = (id, up = false) => ({ id, up, uid: uidCounter++ });
const blankStatus = () => ({ weak: 0, vuln: 0, soot: 0, strength: 0 });

export function cardNeedsTarget(base) {
  if (base.all) return false;
  return Boolean(base.dmg || base.weak || base.vuln || base.soot);
}

export function startCombat(run, kind, foeIds, rng) {
  const foes = foeIds.map((defId) => {
    const def = FOE_BY_ID[defId];
    const scale = kind === 'elite' ? 1.6 : 1;
    const hp = Math.round(def.hp * scale);
    return {
      defId, name: def.name, hp, maxHp: hp, block: 0,
      status: blankStatus(), elite: kind === 'elite', boss: kind === 'boss',
    };
  });
  const combat = {
    kind, foes, turn: 0,
    drawPile: shuffle(rng, run.deck.map((c) => inst(c.id, c.up))),
    hand: [], discard: [], exhausted: [],
    energy: 0, maxEnergy: 3, bonusEnergy: 0,
    playerBlock: hasRelic(run, 'signal-flag') ? 6 : 0,
    status: blankStatus(), powers: [],
    conn: newConnection(), log: [],
    firstAttackUsed: false, pressUsed: false, breakBlockUsed: false,
    over: false, won: false,
  };
  say(combat, kind === 'boss' ? `${foes[0].name} blocks the terminus!`
    : kind === 'elite' ? `ELITE: ${foes.map((f) => f.name).join(' + ')}`
    : `${foes.map((f) => f.name).join(' + ')} boards your train.`);
  beginPlayerTurn(run, combat, rng);
  return combat;
}

function say(combat, line) {
  combat.log.push(line);
  if (combat.log.length > 6) combat.log.shift();
}
export const aliveFoes = (combat) => combat.foes.filter((f) => f.hp > 0);

export function drawCards(combat, n, rng) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = shuffle(rng, combat.discard);
      combat.discard = [];
      say(combat, 'Discard shuffled back into the deck.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(run, combat, rng) {
  combat.turn += 1;
  combat.conn = newConnection();
  combat.firstAttackUsed = false;
  combat.pressUsed = false;
  combat.breakBlockUsed = false;
  // Block resets, except Iron Couplings keeps up to 6.
  const keep = combat.powers.includes('couplings') ? Math.min(6, combat.playerBlock) : 0;
  combat.playerBlock = combat.turn === 1 ? combat.playerBlock : keep;
  // Soot ticks on the conductor, then weak/vulnerable count down.
  if (combat.status.soot > 0) {
    let tick = combat.status.soot;
    if (combat.powers.includes('filter')) tick = Math.floor(tick / 2);
    if (hasRelic(run, 'soot-gloves')) tick = Math.max(0, tick - 1);
    if (tick > 0) { hurtPlayer(run, combat, tick, 'Soot'); }
    combat.status.soot -= 1;
  }
  if (combat.turn > 1) {
    combat.status.weak = Math.max(0, combat.status.weak - 1);
    combat.status.vuln = Math.max(0, combat.status.vuln - 1);
  }
  if (combat.powers.includes('gradient')) combat.playerBlock += 2;
  if (combat.powers.includes('air')) run.hp = Math.min(run.maxHp, run.hp + 2);
  combat.maxEnergy = 3 + combat.bonusEnergy;
  combat.energy = combat.maxEnergy
    + (combat.turn === 1 && hasRelic(run, 'brass-punch') ? 1 : 0);
  const draws = 5
    + (combat.powers.includes('carriage') ? 1 : 0)
    + (combat.turn === 1 && hasRelic(run, 'cream-timetable') ? 1 : 0);
  drawCards(combat, draws, rng);
}

function hurtPlayer(run, combat, amount, source) {
  const blocked = Math.min(combat.playerBlock, amount);
  combat.playerBlock -= blocked;
  const through = amount - blocked;
  run.hp -= through;
  say(combat, `${source} hits you for ${through}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (run.hp <= 0) {
    if (hasRelic(run, 'terminus-token') && !run.revived) {
      run.revived = true;
      run.hp = Math.ceil(run.maxHp * 0.3);
      say(combat, 'The Terminus Token flares — you revive!');
    } else {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
    }
  }
  return through;
}

function hurtFoe(combat, foe, amount) {
  const blocked = Math.min(foe.block, amount);
  foe.block -= blocked;
  foe.hp = Math.max(0, foe.hp - (amount - blocked));
  if (foe.hp === 0) say(combat, `${foe.name} is punched out of the story.`);
  if (aliveFoes(combat).length === 0) { combat.over = true; combat.won = true; }
}

// Play hand[handIndex] at foes[targetIndex]. Returns { ok, reason, multiplier, broke }.
export function playCard(run, combat, handIndex, targetIndex, rng) {
  if (combat.over) return { ok: false, reason: 'combat over' };
  const held = combat.hand[handIndex];
  if (!held) return { ok: false, reason: 'no such card' };
  const base = CARD_BY_ID[held.id];
  if (base.cost > combat.energy) return { ok: false, reason: 'not enough energy' };
  const target = combat.foes[targetIndex] && combat.foes[targetIndex].hp > 0
    ? combat.foes[targetIndex] : aliveFoes(combat)[0];

  combat.energy -= base.cost;
  combat.hand.splice(handIndex, 1);
  const { multiplier, broke } = playIntoConnection(combat.conn, base.cost);
  run.stats.bestCombo = Math.max(run.stats.bestCombo, multiplier);
  run.stats.cardsPlayed += 1;
  const v = upgradedValues(base, held.up);
  const stampBonus = multiplier >= 3 && hasRelic(run, 'station-stamp') ? 3 : 0;

  if (broke) {
    say(combat, `Connection broken by ${base.name} — a new line starts at ${base.cost}.`);
    if (hasRelic(run, 'conductors-key') && !combat.breakBlockUsed) {
      combat.breakBlockUsed = true;
      combat.playerBlock += 5;
      say(combat, "Conductor's Key: +5 Block.");
    }
    if (base.id === 'emergency-brake') drawCards(combat, 2, rng);
  } else if (multiplier > 1) {
    say(combat, `${base.name} connects at x${multiplier}!`);
  }
  if (multiplier >= 3 && combat.powers.includes('press') && !combat.pressUsed) {
    combat.pressUsed = true;
    combat.energy += 1;
    say(combat, 'Ticket Punch Press: +1 Energy.');
  }
  if (base.id === 'express-strike' && multiplier >= 3) drawCards(combat, 1, rng);
  if (base.id === 'soot-scarf') combat.status.soot = 0;

  if (v.dmg) {
    const targets = base.all ? aliveFoes(combat) : [target].filter(Boolean);
    let per = scaleNumber(v.dmg, multiplier) + combat.status.strength + stampBonus;
    if (base.type === 'attack' && combat.powers.includes('whistle') && !combat.firstAttackUsed) per += 4;
    if (combat.status.weak > 0) per = Math.floor(per * 0.75);
    for (const foe of targets) {
      for (let h = 0; h < (v.hits || 1); h++) {
        if (foe.hp <= 0) break;
        const amount = foe.status.vuln > 0 ? Math.floor(per * 1.5) : per;
        hurtFoe(combat, foe, amount);
        say(combat, `${base.name} deals ${amount} to ${foe.name}.`);
      }
    }
    if (base.type === 'attack') combat.firstAttackUsed = true;
  }
  if (v.block) {
    const gained = scaleNumber(v.block, multiplier) + stampBonus;
    combat.playerBlock += gained;
    say(combat, `${base.name}: +${gained} Block.`);
  }
  if (target && target.hp > 0) {
    if (v.weak) target.status.weak += v.weak;
    if (v.vuln) target.status.vuln += v.vuln;
    if (v.soot) target.status.soot += v.soot;
  }
  if (v.strength) combat.status.strength += v.strength;
  if (v.draw) drawCards(combat, v.draw, rng);
  if (v.energy) combat.energy += v.energy;
  if (v.heal) run.hp = Math.min(run.maxHp, run.hp + v.heal);
  if (base.type === 'power') {
    combat.powers.push(base.power);
    if (base.power === 'resolve') { combat.bonusEnergy += 1; combat.energy += 1; }
    say(combat, `${base.name} is in force for this combat.`);
    combat.exhausted.push(held);
  } else if (v.exhaust) {
    combat.exhausted.push(held);
  } else {
    combat.discard.push(held);
  }
  return { ok: true, multiplier, broke };
}

// End the turn: hand discards, foes tick Soot then execute their shown
// intents, statuses count down, and a fresh player turn begins.
export function endTurn(run, combat, rng) {
  if (combat.over) return { ok: false, reason: 'combat over' };
  combat.discard.push(...combat.hand);
  combat.hand = [];
  for (const foe of combat.foes) {
    if (combat.over) break;
    if (foe.hp <= 0) continue;
    if (foe.status.soot > 0) {
      hurtFoe(combat, foe, foe.status.soot);
      say(combat, `Soot burns ${foe.name} for ${foe.status.soot}.`);
      foe.status.soot -= 1;
      if (foe.hp <= 0) continue;
    }
    foe.block = 0;
    const intent = currentIntent(foe, combat.turn);
    if (intent.kind === 'attack') {
      let per = intent.dmg + foe.status.strength + (foe.elite ? 3 : 0);
      if (foe.status.weak > 0) per = Math.floor(per * 0.75);
      if (combat.status.vuln > 0) per = Math.floor(per * 1.5);
      for (let h = 0; h < (intent.hits || 1); h++) {
        if (combat.over) break;
        hurtPlayer(run, combat, per, foe.name);
      }
    } else if (intent.kind === 'block') {
      foe.block += intent.amount;
      say(combat, `${foe.name} gains ${intent.amount} Block.`);
    } else if (intent.kind === 'buff') {
      foe.status.strength += intent.strength;
      say(combat, `${foe.name} gains ${intent.strength} Strength.`);
    } else if (intent.kind === 'hex') {
      combat.status[intent.status] += intent.amount;
      say(combat, `${foe.name} applies ${intent.amount} ${intent.status} to you.`);
    }
    foe.status.weak = Math.max(0, foe.status.weak - 1);
    foe.status.vuln = Math.max(0, foe.status.vuln - 1);
  }
  if (!combat.over) beginPlayerTurn(run, combat, rng);
  return { ok: true, over: combat.over, won: combat.won };
}
