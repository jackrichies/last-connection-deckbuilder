// relics-data.js — 12 passive relics. Each hook id is checked by name in the
// combat engine and run flow, so every line of text below is a real rule.

export const RELICS = [
  { id: 'brass-punch', name: 'Brass Ticket Punch', icon: '✂',
    text: 'Gain 1 extra Energy on the first turn of each combat.' },
  { id: 'mustard-scarf', name: 'Mustard Scarf', icon: '🧣',
    text: '+8 max HP when picked up, and heal 8.' },
  { id: 'route-map-relic', name: 'Teal Route Map', icon: '🗺',
    text: 'Elites and bosses pay +25 extra gold.' },
  { id: 'signal-flag', name: 'Vermilion Signal Flag', icon: '🚩',
    text: 'Start each combat with 6 Block.' },
  { id: 'cream-timetable', name: 'Cream Timetable', icon: '🕐',
    text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'station-stamp', name: 'Station Stamp', icon: '✉',
    text: 'Cards played at CONNECTION x3 or higher deal and block +3 more.' },
  { id: 'brake-shoe-relic', name: 'Spare Brake Shoe', icon: '🛑',
    text: 'Resting heals 12 extra HP.' },
  { id: 'golden-coupling', name: 'Golden Coupling', icon: '🔗',
    text: 'Shop prices are 20% lower.' },
  { id: 'mountain-postcard', name: 'Mountain Postcard', icon: '🏔',
    text: 'Heal 3 HP after each combat won.' },
  { id: 'conductors-key', name: "Conductor's Key", icon: '🔑',
    text: 'When your connection breaks, gain 5 Block (once per turn).' },
  { id: 'soot-gloves', name: 'Soot-Proof Gloves', icon: '🧤',
    text: 'Soot on you ticks for 1 less, minimum 0.' },
  { id: 'terminus-token', name: 'Terminus Token', icon: '🪙',
    text: 'The first time you would die, revive at 30% HP instead.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
export const hasRelic = (run, id) => run.relics.includes(id);
