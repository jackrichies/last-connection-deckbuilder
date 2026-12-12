// cards-data.js — the 36-card pool of LAST CONNECTION, as one data table.
// 14 attacks, 14 skills, 8 powers. Every number a card shows is generated from
// these fields by cardText(), so the printed ticket can never lie about the
// effect the combat engine will apply. An upgraded copy is the same card with
// up=true; upgradedValues() raises its numbers instead of a separate card row.
//
// Fields: dmg/hits/all (attack), block, draw, energy, heal, weak/vuln/soot/
// strength (statuses applied), exhaust, power (persistent hook id), note
// (extra rule text for the few cards whose rule is not a plain number).

function card(id, name, cost, type, rarity, fx, stamp) {
  return { id, name, cost, type, rarity, stamp, ...fx };
}

export const CARDS = [
  // ---- 14 attacks: vermilion tickets -------------------------------------
  card('coupler-jab', 'Coupler Jab', 0, 'attack', 'common', { dmg: 4 }, 'YARD'),
  card('punch-ticket', 'Punch Ticket', 1, 'attack', 'common', { dmg: 7 }, 'GATE'),
  card('brake-shoe', 'Brake Shoe', 1, 'attack', 'common', { dmg: 6, weak: 1 }, 'BRAKE'),
  card('platform-rush', 'Platform Rush', 1, 'attack', 'common', { dmg: 5, draw: 1 }, 'RUSH'),
  card('signal-slam', 'Signal Slam', 2, 'attack', 'common', { dmg: 13 }, 'SIGNAL'),
  card('daylight-ambush', 'Daylight Ambush', 0, 'attack', 'uncommon', { dmg: 3, vuln: 1 }, 'NOON'),
  card('points-switch', 'Points Switch', 1, 'attack', 'uncommon', { dmg: 8, vuln: 1 }, 'POINTS'),
  card('coal-shovel', 'Coal Shovel', 2, 'attack', 'uncommon', { dmg: 10, soot: 3 }, 'COAL'),
  card('whistle-blast', 'Whistle Blast', 2, 'attack', 'uncommon', { dmg: 9, all: true }, 'WHISTLE'),
  card('rivet-rain', 'Rivet Rain', 2, 'attack', 'uncommon', { dmg: 4, hits: 3 }, 'RIVET'),
  card('express-strike', 'Express Strike', 2, 'attack', 'uncommon',
    { dmg: 15, note: 'At CONNECTION x3+, draw 1.' }, 'EXPRESS'),
  card('last-departure', 'Last Departure', 2, 'attack', 'rare',
    { dmg: 11, draw: 1, exhaust: true }, 'DEPART'),
  card('full-steam', 'Full Steam Ahead', 3, 'attack', 'rare',
    { dmg: 17, strength: 1 }, 'STEAM'),
  card('terminus-bell', 'Terminus Bell', 3, 'attack', 'rare', { dmg: 24 }, 'TERMINUS'),

  // ---- 14 skills: teal tickets -------------------------------------------
  card('spare-coupling', 'Spare Coupling', 0, 'skill', 'common', { block: 4 }, 'SPARE'),
  card('timetable-shield', 'Timetable Shield', 1, 'skill', 'common', { block: 8 }, 'TABLE'),
  card('guards-flag', "Guard's Flag", 1, 'skill', 'common', { block: 6, draw: 1 }, 'GUARD'),
  card('route-map', 'Route Map', 1, 'skill', 'common', { draw: 2 }, 'ROUTE'),
  card('platform-shelter', 'Platform Shelter', 2, 'skill', 'common', { block: 15 }, 'SHELTER'),
  card('green-signal', 'Green Signal', 0, 'skill', 'uncommon',
    { energy: 1, exhaust: true }, 'GREEN'),
  card('tea-flask', 'Tea Flask', 1, 'skill', 'uncommon', { heal: 5, exhaust: true }, 'TEA'),
  card('marked-ticket', 'Marked Ticket', 1, 'skill', 'uncommon', { vuln: 2 }, 'MARKED'),
  card('brake-test', 'Brake Test', 1, 'skill', 'uncommon', { weak: 2 }, 'TEST'),
  card('soot-scarf', 'Soot Scarf', 1, 'skill', 'uncommon',
    { block: 7, note: 'Remove all Soot from you.' }, 'SCARF'),
  card('pointsmans-coat', "Pointsman's Coat", 2, 'skill', 'uncommon',
    { block: 10, weak: 1 }, 'COAT'),
  card('shovel-the-boiler', 'Shovel the Boiler', 1, 'skill', 'uncommon',
    { strength: 2, exhaust: true }, 'BOILER'),
  card('emergency-brake', 'Emergency Brake', 2, 'skill', 'rare',
    { block: 12, note: 'If this breaks your connection, draw 2.' }, 'STOP'),
  card('conductors-promise', "Conductor's Promise", 3, 'skill', 'rare',
    { block: 20, heal: 3, exhaust: true }, 'PROMISE'),

  // ---- 8 powers: mustard tickets, played once, work all combat -----------
  card('steady-gradient', 'Steady Gradient', 1, 'power', 'common',
    { power: 'gradient', note: 'Gain 2 Block at the start of each turn.' }, 'GRADE'),
  card('brass-whistle', 'Brass Whistle', 1, 'power', 'common',
    { power: 'whistle', note: 'Your first Attack each turn deals +4 damage.' }, 'BRASS'),
  card('mountain-air', 'Mountain Air', 1, 'power', 'common',
    { power: 'air', note: 'Heal 2 at the start of each turn.' }, 'AIR'),
  card('soot-filter', 'Soot Filter', 1, 'power', 'uncommon',
    { power: 'filter', note: 'Soot on you ticks for half, rounded down.' }, 'FILTER'),
  card('extra-carriage', 'Extra Carriage', 2, 'power', 'uncommon',
    { power: 'carriage', note: 'Draw 1 extra card each turn.' }, 'CARRIAGE'),
  card('ticket-press', 'Ticket Punch Press', 2, 'power', 'uncommon',
    { power: 'press', note: 'First time each turn your CONNECTION reaches x3, gain 1 Energy.' }, 'PRESS'),
  card('iron-couplings', 'Iron Couplings', 2, 'power', 'rare',
    { power: 'couplings', note: 'Keep up to 6 Block between turns.' }, 'IRON'),
  card('terminus-resolve', 'Terminus Resolve', 3, 'power', 'rare',
    { power: 'resolve', strength: 3, note: 'Gain 1 max Energy each turn.' }, 'RESOLVE'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The 10-card starter deck: three punches, three timetables, and one each of
// the cheap chain-starters that teach the rising-cost connection.
export const STARTER_DECK = [
  'punch-ticket', 'punch-ticket', 'punch-ticket',
  'timetable-shield', 'timetable-shield', 'timetable-shield',
  'coupler-jab', 'spare-coupling', 'platform-rush', 'guards-flag',
];

// Upgraded numbers: damage and block grow most, status stacks by one.
export function upgradedValues(base, up) {
  if (!up) return base;
  const v = { ...base };
  if (v.dmg) v.dmg += 3;
  if (v.block) v.block += 4;
  if (v.heal) v.heal += 2;
  for (const k of ['weak', 'vuln', 'soot', 'strength']) if (v[k]) v[k] += 1;
  return v;
}

// One honest line of rules text, built from the same numbers combat uses.
export function cardText(base, up = false) {
  const v = upgradedValues(base, up);
  const parts = [];
  if (v.dmg) {
    const hits = v.hits ? ` ${v.hits} times` : '';
    const who = v.all ? ' to ALL foes' : '';
    parts.push(`Deal ${v.dmg}${hits}${who}.`);
  }
  if (v.block) parts.push(`Gain ${v.block} Block.`);
  if (v.weak) parts.push(`Apply ${v.weak} Weak.`);
  if (v.vuln) parts.push(`Apply ${v.vuln} Vulnerable.`);
  if (v.soot) parts.push(`Apply ${v.soot} Soot.`);
  if (v.strength) parts.push(`Gain ${v.strength} Strength.`);
  if (v.draw) parts.push(`Draw ${v.draw}.`);
  if (v.energy) parts.push(`Gain ${v.energy} Energy.`);
  if (v.heal) parts.push(`Heal ${v.heal}.`);
  if (v.note) parts.push(v.note);
  if (v.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function cardCounts() {
  return {
    total: CARDS.length,
    attack: CARDS.filter((c) => c.type === 'attack').length,
    skill: CARDS.filter((c) => c.type === 'skill').length,
    power: CARDS.filter((c) => c.type === 'power').length,
  };
}
