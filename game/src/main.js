// main.js — boot, input and screen flow for LAST CONNECTION.
// Mouse: click a ticket, then click its target foe. Keyboard: 1–5 select a
// card, E ends the turn, H opens help. Query params ?shot=cover|map|draft|
// boss stage real game states through the game's own functions so screenshots
// are honest renders of the shipped code.

import { CARD_BY_ID } from './cards-data.js';
import { FOE_BY_ID } from './foes-and-intents.js';
import { cardNeedsTarget, endTurn, inst, playCard, startCombat } from './combat-engine.js';
import {
  advanceAfterBoss, availableNodes, buyShopCard, buyShopHeal, buyShopRelic,
  combatRewards, draftCard, encounterFor, grantRelic, makeShop, newRun,
  removeDeckCard, resolveEvent, restHeal, restUpgrade, travelTo,
} from './run-flow.js';
import { nodeById } from './rail-map.js';
import { renderApp } from './render-screens.js';
import { sound } from './whistle-audio.js';

const stage = document.getElementById('stage');
const statusLine = document.getElementById('status');

const S = {
  screen: 'title', run: null, combat: null, selected: null,
  available: [], reward: null, shop: null, message: '',
  helpOpen: false, muted: false, deckReturn: 'map',
  removeMode: false, upgradeMode: false, eventResult: '',
};

function render() {
  stage.innerHTML = renderApp(S);
  const run = S.run;
  statusLine.textContent = run
    ? `${S.screen}. Act ${run.act}, station ${run.station} of 15. HP ${run.hp}/${run.maxHp}, ${run.gold} gold.`
    : 'LAST CONNECTION title screen.';
}

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function toMap(message = '') {
  S.screen = 'map';
  S.combat = null;
  S.selected = null;
  S.removeMode = false;
  S.upgradeMode = false;
  S.eventResult = '';
  S.message = message;
  S.available = availableNodes(S.run);
  render();
}

function beginCombat(node) {
  const foeIds = encounterFor(S.run, node);
  S.combat = startCombat(S.run, node.kind, foeIds, S.run.rng);
  for (const foe of S.combat.foes) {
    foe.colorOf = FOE_BY_ID[foe.defId].color;
    foe.hatOf = FOE_BY_ID[foe.defId].hat;
  }
  S.selected = null;
  S.screen = 'combat';
  sound.whistle();
  render();
}

function afterCombatCheck() {
  if (!S.combat || !S.combat.over) return false;
  if (!S.combat.won) {
    S.screen = 'lost';
    sound.breakCombo();
    render();
    return true;
  }
  S.run.stats.foesBeaten += S.combat.foes.length;
  S.reward = combatRewards(S.run, S.combat.kind);
  S.screen = 'draft';
  S.selected = null;
  sound.reward();
  render();
  return true;
}

function afterDraft() {
  const node = nodeById(S.run.map, S.run.currentNodeId);
  if (node && node.kind === 'boss') {
    const result = advanceAfterBoss(S.run);
    if (result === 'won') { S.screen = 'won'; render(); return; }
    toMap(`Act ${S.run.act} begins. The line heals a little as you roll on.`);
    return;
  }
  toMap('Choose your next platform.');
}

function tryPlayCard(index, targetIndex = null) {
  const combat = S.combat;
  if (!combat || combat.over) return;
  const held = combat.hand[index];
  if (!held) return;
  const base = CARD_BY_ID[held.id];
  const alive = combat.foes.filter((f) => f.hp > 0);
  if (cardNeedsTarget(base) && alive.length > 1 && targetIndex === null) {
    S.selected = S.selected === index ? null : index;
    render();
    return;
  }
  const target = targetIndex ?? combat.foes.findIndex((f) => f.hp > 0);
  const result = playCard(S.run, combat, index, target, S.run.rng);
  if (!result.ok) {
    combat.log.push(result.reason === 'not enough energy'
      ? `Not enough Energy for ${base.name} (cost ${base.cost}).` : result.reason);
    render();
    return;
  }
  S.selected = null;
  if (result.broke) sound.breakCombo();
  else if (result.multiplier > 1) sound.connect(result.multiplier);
  else sound.punch();
  if (!afterCombatCheck()) render();
}

const actions = {
  'start-run': () => {
    S.run = newRun((Date.now() % 900000) + 1000);
    sound.whistle();
    toMap('Act 1 — The Local Line. Choose your first platform.');
  },
  'travel': (el) => {
    const node = S.available.find((n) => n.id === el.dataset.node);
    if (!node) return;
    travelTo(S.run, node);
    if (node.kind === 'combat' || node.kind === 'elite' || node.kind === 'boss') beginCombat(node);
    else if (node.kind === 'shop') { S.shop = makeShop(S.run); S.screen = 'shop'; render(); }
    else if (node.kind === 'rest') { S.screen = 'rest'; S.upgradeMode = false; render(); }
    else if (node.kind === 'event') { S.screen = 'event'; S.eventResult = ''; render(); }
  },
  'play-card': (el) => tryPlayCard(Number(el.dataset.index)),
  'target-foe': (el) => {
    if (S.selected !== null) tryPlayCard(S.selected, Number(el.dataset.index));
  },
  'end-turn': () => {
    if (!S.combat) return;
    S.selected = null;
    endTurn(S.run, S.combat, S.run.rng);
    sound.hurt();
    if (!afterCombatCheck()) render();
  },
  'draft-pick': (el) => { draftCard(S.run, S.reward.offers[Number(el.dataset.index)]); afterDraft(); },
  'draft-skip': () => afterDraft(),
  'shop-buy-card': (el) => { if (buyShopCard(S.run, S.shop, Number(el.dataset.index))) sound.reward(); render(); },
  'shop-buy-relic': () => { if (buyShopRelic(S.run, S.shop)) sound.reward(); render(); },
  'shop-heal': () => { buyShopHeal(S.run, S.shop); render(); },
  'shop-remove-mode': () => { S.removeMode = true; render(); },
  'shop-remove': (el) => {
    if (removeDeckCard(S.run, S.shop, Number(el.dataset.index))) S.removeMode = false;
    render();
  },
  'rest-heal': () => { restHeal(S.run); toMap('Rested. The daylight feels kinder.'); },
  'rest-upgrade-mode': () => { S.upgradeMode = true; render(); },
  'rest-upgrade': (el) => {
    if (restUpgrade(S.run, Number(el.dataset.index))) toMap('Ticket stamped +. Onward.');
  },
  'event-choice': (el) => {
    const ids = ['luggage', 'bell', 'shortcut'];
    S.eventResult = resolveEvent(S.run, ids[Number(el.dataset.index)]);
    render();
  },
  'leave-node': () => toMap('Choose your next platform.'),
  'open-deck': () => { S.deckReturn = S.screen; S.screen = 'deck'; render(); },
  'close-deck': () => { S.screen = S.deckReturn; render(); },
  'open-help': () => { S.helpOpen = true; render(); },
  'close-help': () => { S.helpOpen = false; render(); },
  'toggle-sound': () => { S.muted = sound.toggle(); render(); },
};

stage.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = actions[el.dataset.action];
  if (action) action(el);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { S.helpOpen = !S.helpOpen; render(); return; }
  if (key === 'escape') { S.helpOpen = false; S.selected = null; render(); return; }
  if (S.helpOpen) return;
  if (S.screen === 'combat') {
    if (key >= '1' && key <= '5') tryPlayCard(Number(key) - 1);
    else if (key === 'e') actions['end-turn']();
  } else if (S.screen === 'draft' && key >= '1' && key <= '3') {
    draftCard(S.run, S.reward.offers[Number(key) - 1]);
    afterDraft();
  } else if (S.screen === 'title' && (key === 'enter' || key === ' ')) {
    actions['start-run']();
  }
});

// ---- screenshot staging: real states built by the game's own functions ----
function stageRun(act, station, hp, gold, relicIds, extraDeck) {
  S.run = newRun(20261212);
  S.run.act = act;
  S.run.station = station;
  S.run.hp = hp;
  S.run.gold = gold;
  for (const id of extraDeck) S.run.deck.push({ id, up: false });
  for (const id of relicIds) grantRelic(S.run, id);
  S.run.hp = hp; // scarf heal must not move the staged number
  return S.run;
}

function stageCombat(kind, foeIds, handIds, chain, energy, turn) {
  S.combat = startCombat(S.run, kind, foeIds, S.run.rng);
  for (const foe of S.combat.foes) {
    foe.colorOf = FOE_BY_ID[foe.defId].color;
    foe.hatOf = FOE_BY_ID[foe.defId].hat;
  }
  S.combat.hand = handIds.map((id) => inst(id));
  S.combat.discard = [inst('punch-ticket'), inst('timetable-shield'), inst('coupler-jab')];
  S.combat.drawPile = S.combat.drawPile.slice(0, 8);
  S.combat.conn = {
    chain: [...chain], lastCost: chain.length ? chain[chain.length - 1] : null,
    multiplier: Math.min(5, Math.max(1, chain.length)), best: chain.length, breaks: 0,
  };
  S.combat.energy = energy;
  S.combat.maxEnergy = 3;
  S.combat.turn = turn;
  S.screen = 'combat';
}

const shots = {
  cover() {
    stageRun(2, 9, 54, 137,
      ['brass-punch', 'station-stamp', 'signal-flag', 'conductors-key'],
      ['signal-slam', 'whistle-blast', 'express-strike', 'tea-flask', 'marked-ticket', 'terminus-bell']);
    S.run.currentNodeId = 'a2s4n0';
    stageCombat('elite', ['ticket-inspector', 'ghost-commuter'],
      ['tea-flask', 'signal-slam', 'whistle-blast', 'emergency-brake', 'terminus-bell'],
      [0, 1, 1, 2], 2, 3);
    const [inspector, ghost] = S.combat.foes;
    inspector.hp = 41; inspector.block = 6;
    inspector.status.vuln = 2; inspector.status.weak = 1;
    ghost.hp = 38; ghost.status.soot = 3;
    S.combat.playerBlock = 9;
    S.combat.status.strength = 1;
    S.combat.log = ['Coupler Jab → Punch Ticket → Guard\'s Flag → Points Switch.',
      'CONNECTION x4! Signal Slam connects next at x5 — 13 becomes 69.'];
    S.selected = 1;
    render();
  },
  map() {
    stageRun(2, 7, 58, 112, ['brass-punch', 'signal-flag', 'mountain-postcard'],
      ['signal-slam', 'route-map', 'marked-ticket']);
    for (const actMap of S.run.map) {
      for (const station of actMap.stations) {
        if (station.station < 7) S.run.visited.push(station.nodes[0].id);
      }
    }
    const current = [...S.run.map[1].stations[1].nodes]
      .sort((a, b) => b.next.length - a.next.length)[0];
    S.run.currentNodeId = current.id;
    if (!S.run.visited.includes(current.id)) S.run.visited.push(current.id);
    S.available = availableNodes(S.run);
    S.screen = 'map';
    S.message = 'Act 2 — glowing platforms are reachable. The AUDIT TERMINUS waits at station 10.';
    render();
  },
  draft() {
    stageRun(2, 8, 47, 94, ['brass-punch', 'station-stamp', 'golden-coupling'],
      ['signal-slam', 'whistle-blast', 'route-map', 'marked-ticket']);
    S.reward = { gold: 47, relicId: 'station-stamp', offers: ['express-strike', 'ticket-press', 'emergency-brake'] };
    S.screen = 'draft';
    render();
  },
  boss() {
    stageRun(3, 15, 54, 203,
      ['brass-punch', 'station-stamp', 'signal-flag', 'conductors-key', 'terminus-token'],
      ['signal-slam', 'whistle-blast', 'express-strike', 'terminus-bell', 'full-steam', 'route-map']);
    S.run.currentNodeId = 'a3s5n0';
    stageCombat('boss', ['terminus-engine'],
      ['punch-ticket', 'guards-flag', 'signal-slam', 'emergency-brake', 'terminus-bell'],
      [0, 1], 3, 6);
    const boss = S.combat.foes[0];
    boss.hp = 104;
    boss.status.vuln = 1;
    boss.status.soot = 2;
    boss.status.strength = 3;
    S.combat.playerBlock = 12;
    S.combat.status.strength = 2;
    S.combat.log = ['The Terminus Engine enters PHASE 2 — it intends to hit for 31.',
      'Staircase built: 0 → 1. Every ticket in hand connects, up to x5.'];
    render();
  },
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot && shots[shot]) shots[shot]();
else render();

// Headless play-test surface: the same state and actions a player drives.
window.__LC__ = { S, actions, tryPlayCard, toMap, beginCombat };
