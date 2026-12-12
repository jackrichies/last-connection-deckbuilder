// rail-map.js — the 15-station line: 3 acts of 5 stations each. Every
// station offers 2–3 platforms (nodes) except each act's boss terminus, and
// platforms connect forward to the next station, so the run is a branching
// rail journey that ends at the Terminus Engine. Deterministic per seed.

export const ACT_NAMES = ['The Local Line', "The Inspector's District", 'The Vanishing Terminus'];

export const STATION_NAMES = [
  'Dawn Halt', 'Copperfield Junction', 'Millpond', 'Signal Box Nine', 'RIVAL LOCAL TERMINUS',
  'Customs Platform', 'Soot Yard', 'Noon Crossing', "Inspector's Arch", 'AUDIT TERMINUS',
  'Vanishing Halt', 'Clockwork Sidings', 'Last Postcard', 'Gradient End', 'THE TERMINUS',
];

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Platform kinds offered at each station index within an act (0-based).
const PLATFORM_MIX = [
  ['combat', 'combat'],
  ['combat', 'event', 'shop'],
  ['elite', 'combat', 'rest'],
  ['rest', 'shop', 'elite'],
  ['boss'],
];

export const NODE_LABEL = {
  combat: '⚔ Combat', elite: '★ ELITE', rest: '☕ Rest',
  shop: '🧳 Shop', event: '? Event', boss: '♛ BOSS',
};

export function generateRailMap(seed) {
  const rng = makeRng(seed);
  const acts = [];
  for (let act = 1; act <= 3; act++) {
    const stations = [];
    for (let s = 0; s < 5; s++) {
      const kinds = s === 4 ? ['boss'] : shuffle(rng, PLATFORM_MIX[s]).slice(0, s === 0 ? 2 : 3);
      const nodes = kinds.map((kind, i) => ({
        id: `a${act}s${s + 1}n${i}`,
        act, station: (act - 1) * 5 + s + 1, stationInAct: s + 1,
        kind, lane: i, next: [],
      }));
      stations.push({ station: (act - 1) * 5 + s + 1, name: STATION_NAMES[(act - 1) * 5 + s], nodes });
    }
    // Wire platforms forward: each node reaches the nearest lane(s) ahead,
    // and every node ahead is reachable from at least one behind it.
    for (let s = 0; s < 4; s++) {
      const here = stations[s].nodes;
      const ahead = stations[s + 1].nodes;
      here.forEach((node, i) => {
        const reach = new Set();
        reach.add(ahead[Math.min(ahead.length - 1, i)].id);
        if (ahead.length > 1 && rng() < 0.75) {
          reach.add(ahead[Math.max(0, Math.min(ahead.length - 1, i + (rng() < 0.5 ? -1 : 1)))].id);
        }
        node.next = [...reach];
      });
      ahead.forEach((node, i) => {
        const reachable = here.some((n) => n.next.includes(node.id));
        if (!reachable) here[Math.min(here.length - 1, i)].next.push(node.id);
      });
    }
    acts.push({ act, name: ACT_NAMES[act - 1], stations });
  }
  return acts;
}

export function allNodes(map) {
  return map.flatMap((a) => a.stations.flatMap((s) => s.nodes));
}
export function nodeById(map, id) {
  return allNodes(map).find((n) => n.id === id) || null;
}
export function stationCount(map) {
  return map.reduce((sum, a) => sum + a.stations.length, 0);
}
