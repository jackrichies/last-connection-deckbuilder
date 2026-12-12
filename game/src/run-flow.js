// run-flow.js — everything between combats: starting a run, choosing the
// next platform on the rail map, gold and draft rewards, the shop, the rest
// bench, and the one vanishing-station event with its three choices.

import { CARDS, STARTER_DECK } from './cards-data.js';
import { BOSSES, ELITES, ENCOUNTERS } from './foes-and-intents.js';
import { RELICS, RELIC_BY_ID, hasRelic } from './relics-data.js';
import { generateRailMap, makeRng, nodeById, shuffle } from './rail-map.js';

export function newRun(seed) {
  return {
    seed, rng: makeRng(seed),
    hp: 64, maxHp: 64, gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], map: generateRailMap(seed),
    visited: [], currentNodeId: null, act: 1, station: 0,
    revived: false, finished: null,
    stats: { bestCombo: 1, cardsPlayed: 0, foesBeaten: 0, goldEarned: 0 },
  };
}

// Platforms the conductor may travel to next: station 1 of the act at the
// start, otherwise wherever the current platform's rails lead.
export function availableNodes(run) {
  const actMap = run.map[run.act - 1];
  if (!run.currentNodeId) return actMap.stations[0].nodes;
  const current = nodeById(run.map, run.currentNodeId);
  if (!current || current.kind === 'boss') return [];
  return current.next.map((id) => nodeById(run.map, id)).filter(Boolean);
}

export function travelTo(run, node) {
  run.currentNodeId = node.id;
  run.act = node.act;
  run.station = node.station;
  if (!run.visited.includes(node.id)) run.visited.push(node.id);
  return node;
}

export function encounterFor(run, node) {
  if (node.kind === 'boss') return [BOSSES[node.act - 1].id];
  const table = node.kind === 'elite' ? ELITES[node.act] : ENCOUNTERS[node.act];
  return table[Math.floor(run.rng() * table.length)];
}

export function grantRelic(run, relicId) {
  if (hasRelic(run, relicId)) { run.gold += 40; return; }
  run.relics.push(relicId);
  if (relicId === 'mustard-scarf') {
    run.maxHp += 8;
    run.hp = Math.min(run.maxHp, run.hp + 8);
  }
}

export function randomRelic(run) {
  const unowned = RELICS.filter((r) => !hasRelic(run, r.id));
  if (unowned.length === 0) return null;
  return unowned[Math.floor(run.rng() * unowned.length)].id;
}

// After a won combat: gold, a possible relic (elite/boss), postcard healing,
// and the 1-of-3 draft. Returns the reward bundle for the draft screen.
export function combatRewards(run, kind) {
  let gold = kind === 'boss' ? 80 : kind === 'elite' ? 45 : 18 + Math.floor(run.rng() * 13);
  if ((kind === 'elite' || kind === 'boss') && hasRelic(run, 'route-map-relic')) gold += 25;
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (hasRelic(run, 'mountain-postcard')) run.hp = Math.min(run.maxHp, run.hp + 3);
  let relicId = null;
  if (kind === 'elite' || kind === 'boss') {
    relicId = randomRelic(run);
    if (relicId) grantRelic(run, relicId);
  }
  const weighted = CARDS.flatMap((c) => Array(c.rarity === 'rare' ? 1 : c.rarity === 'uncommon' ? 2 : 3).fill(c.id));
  const offers = [];
  while (offers.length < 3) {
    const pick = weighted[Math.floor(run.rng() * weighted.length)];
    if (!offers.includes(pick)) offers.push(pick);
  }
  return { gold, relicId, offers };
}

export function draftCard(run, cardId) {
  if (cardId) run.deck.push({ id: cardId, up: false });
}

// ---- shop ------------------------------------------------------------------
const PRICE = { common: 45, uncommon: 70, rare: 110 };
export function makeShop(run) {
  const pool = shuffle(run.rng, CARDS.map((c) => c.id)).slice(0, 3);
  const discount = hasRelic(run, 'golden-coupling') ? 0.8 : 1;
  const price = (n) => Math.round(n * discount);
  return {
    cards: pool.map((id) => ({
      id, price: price(PRICE[CARDS.find((c) => c.id === id).rarity]), sold: false,
    })),
    relicId: randomRelic(run), relicPrice: price(150), relicSold: false,
    healPrice: price(40), healed: false,
    removePrice: price(60), removed: false,
  };
}
export function buyShopCard(run, shop, index) {
  const item = shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  run.deck.push({ id: item.id, up: false });
  return true;
}
export function buyShopRelic(run, shop) {
  if (!shop.relicId || shop.relicSold || run.gold < shop.relicPrice) return false;
  run.gold -= shop.relicPrice; shop.relicSold = true;
  grantRelic(run, shop.relicId);
  return true;
}
export function buyShopHeal(run, shop) {
  if (shop.healed || run.gold < shop.healPrice) return false;
  run.gold -= shop.healPrice; shop.healed = true;
  run.hp = Math.min(run.maxHp, run.hp + 25);
  return true;
}
export function removeDeckCard(run, shop, deckIndex) {
  if (shop.removed || run.gold < shop.removePrice || !run.deck[deckIndex]) return false;
  run.gold -= shop.removePrice; shop.removed = true;
  run.deck.splice(deckIndex, 1);
  return true;
}

// ---- rest + event ------------------------------------------------------------
export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3) + (hasRelic(run, 'brake-shoe-relic') ? 12 : 0);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return amount;
}
export function restUpgrade(run, deckIndex) {
  const target = run.deck[deckIndex];
  if (!target || target.up) return false;
  target.up = true;
  return true;
}

// The vanishing station: one event, three real choices, each with a cost.
export const EVENT_CHOICES = [
  { id: 'luggage', label: 'Search the lost luggage',
    text: 'Gain 55 gold, but take 6 damage from a falling suitcase.' },
  { id: 'bell', label: 'Ring the station bell',
    text: 'Heal 18 HP. Something in the daylight hears you: gain a random relic, lose 10 max HP.' },
  { id: 'shortcut', label: 'Take the pointsman\'s shortcut',
    text: 'Upgrade a random card in your deck. Lose 8 HP to the gravel.' },
];
export function resolveEvent(run, choiceId) {
  if (choiceId === 'luggage') {
    run.gold += 55; run.stats.goldEarned += 55;
    run.hp = Math.max(1, run.hp - 6);
    return 'Inside: 55 gold in old coins, and one very rude suitcase. (-6 HP)';
  }
  if (choiceId === 'bell') {
    run.hp = Math.min(run.maxHp, run.hp + 18);
    run.maxHp = Math.max(30, run.maxHp - 10);
    run.hp = Math.min(run.hp, run.maxHp);
    const relicId = randomRelic(run);
    if (relicId) grantRelic(run, relicId);
    return relicId
      ? `The bell rings once. You find the ${RELIC_BY_ID[relicId].name}. (-10 max HP)`
      : 'The bell rings once. Nothing answers but the wind. (-10 max HP)';
  }
  const candidates = run.deck.map((c, i) => i).filter((i) => !run.deck[i].up);
  if (candidates.length) run.deck[candidates[Math.floor(run.rng() * candidates.length)]].up = true;
  run.hp = Math.max(1, run.hp - 8);
  return 'Gravel, points, a shortcut that works. One card upgraded. (-8 HP)';
}

// After a boss: next act, or the run is won at the end of act 3.
export function advanceAfterBoss(run) {
  if (run.act >= 3) { run.finished = 'won'; return 'won'; }
  run.act += 1;
  run.currentNodeId = null;
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.25));
  return 'next-act';
}
