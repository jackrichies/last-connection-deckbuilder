// foes-and-intents.js — 10 foe kinds and 3 bosses of the vanishing line,
// each with a readable intent pattern. The intent shown above a foe's head is
// always pattern[turn % pattern.length] (phase pattern under half HP for
// bosses), so what the poster promises is exactly what end-of-turn delivers.
//
// Intent shapes: { kind:'attack', dmg, hits? } { kind:'block', amount }
// { kind:'buff', strength } { kind:'hex', status, amount } where status is
// weak/vuln/soot applied to the conductor.

function foe(id, name, act, hp, color, hat, pattern, flavour) {
  return { id, name, act, hp, color, hat, pattern, flavour };
}

export const FOES = [
  // Act 1 — The Local Line
  foe('signal-keeper', 'Signal Keeper', 1, 34, '#1f7a72', 'cap',
    [{ kind: 'attack', dmg: 7 }, { kind: 'block', amount: 8 }, { kind: 'attack', dmg: 9 }],
    'He waves every train through, including the ones that vanished.'),
  foe('daylight-passenger', 'Daylight Passenger', 1, 28, '#e8b13c', 'brim',
    [{ kind: 'attack', dmg: 6, hits: 2 }, { kind: 'hex', status: 'weak', amount: 1 }, { kind: 'attack', dmg: 8 }],
    'A ghost who only rides at noon, and never pays.'),
  foe('stub-collector', 'Stub Collector', 1, 40, '#c73e2e', 'visor',
    [{ kind: 'attack', dmg: 8 }, { kind: 'attack', dmg: 8 }, { kind: 'buff', strength: 2 }],
    'He keeps every torn half of every ticket ever punched.'),
  foe('platform-porter', 'Platform Porter', 1, 46, '#2e5f8a', 'cap',
    [{ kind: 'block', amount: 10 }, { kind: 'attack', dmg: 11 }, { kind: 'attack', dmg: 7 }],
    'His trolley is loaded with luggage nobody claims.'),

  // Act 2 — The Inspector's District
  foe('ticket-inspector', 'Ticket Inspector', 2, 58, '#8a2f4b', 'peaked',
    [{ kind: 'attack', dmg: 12 }, { kind: 'hex', status: 'vuln', amount: 1 }, { kind: 'attack', dmg: 9, hits: 2 }],
    'No ticket, no mercy. Yours is punched wrong, apparently.'),
  foe('soot-conductor', 'Soot Conductor', 2, 52, '#3d3d4a', 'peaked',
    [{ kind: 'hex', status: 'soot', amount: 3 }, { kind: 'attack', dmg: 10 }, { kind: 'block', amount: 12 }],
    'A rival conductor from the line that burned down in daylight.'),
  foe('ghost-commuter', 'Ghost Commuter', 2, 44, '#7fb3a8', 'brim',
    [{ kind: 'attack', dmg: 8, hits: 2 }, { kind: 'hex', status: 'weak', amount: 2 }, { kind: 'attack', dmg: 14 }],
    'She has ridden the 12:04 for forty years. It left once.'),
  foe('signal-witch', 'Signal Witch', 2, 50, '#5b4a8a', 'pointed',
    [{ kind: 'hex', status: 'vuln', amount: 2 }, { kind: 'attack', dmg: 13 }, { kind: 'buff', strength: 2 }],
    'She sets every signal to a colour that does not exist.'),

  // Act 3 — The Vanishing Terminus
  foe('stationmaster', 'Vanishing Stationmaster', 3, 72, '#14524c', 'peaked',
    [{ kind: 'attack', dmg: 15 }, { kind: 'block', amount: 16 }, { kind: 'hex', status: 'soot', amount: 4 }, { kind: 'attack', dmg: 11, hits: 2 }],
    'His station is gone. He still announces departures.'),
  foe('clockwork-inspector', 'Clockwork Inspector', 3, 66, '#b8862b', 'visor',
    [{ kind: 'attack', dmg: 10, hits: 3 }, { kind: 'buff', strength: 3 }, { kind: 'attack', dmg: 18 }],
    'Wound up at the terminus, ticking toward your last connection.'),
];

export const BOSSES = [
  {
    id: 'rival-local', name: 'THE RIVAL LOCAL', act: 1, hp: 112, color: '#c73e2e', hat: 'engine',
    flavour: 'A whole rival train that wants your route, your passengers, your name.',
    pattern: [
      { kind: 'attack', dmg: 12 }, { kind: 'block', amount: 14 },
      { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'buff', strength: 2 },
    ],
    phasePattern: [
      { kind: 'attack', dmg: 16 }, { kind: 'attack', dmg: 10, hits: 2 },
      { kind: 'hex', status: 'weak', amount: 1 }, { kind: 'attack', dmg: 20 },
    ],
  },
  {
    id: 'inspector-general', name: 'INSPECTOR-GENERAL OF TICKETS', act: 2, hp: 152, color: '#8a2f4b', hat: 'peaked',
    flavour: 'Every ticket on the line answers to her. Yours is about to be audited.',
    pattern: [
      { kind: 'attack', dmg: 15 }, { kind: 'hex', status: 'vuln', amount: 2 },
      { kind: 'attack', dmg: 11, hits: 2 }, { kind: 'block', amount: 18 },
    ],
    phasePattern: [
      { kind: 'attack', dmg: 13, hits: 2 }, { kind: 'buff', strength: 3 },
      { kind: 'attack', dmg: 24 }, { kind: 'hex', status: 'soot', amount: 4 },
    ],
  },
  {
    id: 'terminus-engine', name: 'THE TERMINUS ENGINE', act: 3, hp: 208, color: '#26323f', hat: 'engine',
    flavour: 'The last train, arriving early. It collects conductors.',
    pattern: [
      { kind: 'attack', dmg: 18 }, { kind: 'hex', status: 'soot', amount: 4 },
      { kind: 'attack', dmg: 12, hits: 2 }, { kind: 'buff', strength: 3 },
    ],
    phasePattern: [
      { kind: 'attack', dmg: 15, hits: 2 }, { kind: 'attack', dmg: 28 },
      { kind: 'block', amount: 24 }, { kind: 'hex', status: 'vuln', amount: 2 },
    ],
  },
];

export const FOE_BY_ID = Object.fromEntries([...FOES, ...BOSSES].map((f) => [f.id, f]));

// Which foes can appear where. Elites are the same kinds, stamped ELITE and
// scaled up by the combat engine.
export const ENCOUNTERS = {
  1: [['signal-keeper'], ['daylight-passenger', 'stub-collector'], ['platform-porter'],
      ['signal-keeper', 'daylight-passenger']],
  2: [['ticket-inspector'], ['soot-conductor', 'ghost-commuter'], ['signal-witch'],
      ['ghost-commuter', 'ticket-inspector']],
  3: [['stationmaster'], ['clockwork-inspector', 'ghost-commuter'],
      ['stationmaster', 'signal-witch'], ['clockwork-inspector']],
};
export const ELITES = {
  1: [['platform-porter'], ['stub-collector', 'signal-keeper']],
  2: [['ticket-inspector', 'ghost-commuter'], ['soot-conductor']],
  3: [['stationmaster', 'clockwork-inspector'], ['clockwork-inspector', 'signal-witch']],
};

// The intent a foe will execute at the end of this turn, as data + label.
export function currentIntent(foeState, turn) {
  const def = FOE_BY_ID[foeState.defId];
  const phased = def.phasePattern && foeState.hp <= foeState.maxHp / 2;
  const pattern = phased ? def.phasePattern : def.pattern;
  const intent = pattern[(turn - 1) % pattern.length];
  return { ...intent, phased: Boolean(phased) };
}

export function intentLabel(intent, strength = 0, weak = 0) {
  if (intent.kind === 'attack') {
    let per = intent.dmg + strength;
    if (weak > 0) per = Math.floor(per * 0.75);
    return intent.hits ? `⚔ ${per}×${intent.hits}` : `⚔ ${per}`;
  }
  if (intent.kind === 'block') return `🛡 ${intent.amount}`;
  if (intent.kind === 'buff') return `▲ +${intent.strength} STR`;
  const names = { weak: 'Weak', vuln: 'Vuln', soot: 'Soot' };
  return `✦ ${names[intent.status]} ${intent.amount}`;
}

export function intentWords(intent) {
  if (intent.kind === 'attack') return intent.hits ? `attacks ${intent.hits} times` : 'attacks';
  if (intent.kind === 'block') return 'gains Block';
  if (intent.kind === 'buff') return 'gains Strength';
  return `applies ${intent.status}`;
}
