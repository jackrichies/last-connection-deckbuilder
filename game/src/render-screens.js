// render-screens.js — every screen of LAST CONNECTION as poster HTML:
// title, combat (sky, mountains, rails, intents, ticket hand), the 15-station
// rail map, draft reward, shop, rest bench, vanishing-station event, deck
// view, win/lose, and the help overlay. Pure string templates; main.js owns
// state and input. All art is inline SVG/CSS — no external assets.

import { CARD_BY_ID, cardText } from './cards-data.js';
import { currentIntent, intentLabel } from './foes-and-intents.js';
import { RELIC_BY_ID } from './relics-data.js';
import { NODE_LABEL } from './rail-map.js';
import { previewMultiplier, wouldBreak } from './connection-combo.js';
import { EVENT_CHOICES } from './run-flow.js';

const ART = {
  attack: '⚔', skill: '🛡', power: '★',
};
const CARD_ART = {
  'terminus-bell': '🔔', 'whistle-blast': '📯', 'coal-shovel': '⛏', 'tea-flask': '☕',
  'route-map': '🗺', 'green-signal': '🟢', 'emergency-brake': '🛑', 'brass-whistle': '📯',
  'extra-carriage': '🚃', 'mountain-air': '🏔', 'ticket-press': '🎫', 'punch-ticket': '🎫',
  'full-steam': '💨', 'rivet-rain': '🔩', 'signal-slam': '🚦', 'daylight-ambush': '☀',
};

export function ticketHtml(instCard, opts = {}) {
  const base = CARD_BY_ID[instCard.id];
  const classes = ['ticket', base.type, opts.big ? 'big' : '', opts.selected ? 'selected' : '',
    opts.unaffordable ? 'unaffordable' : ''].join(' ');
  const badge = opts.comboBadge
    ? `<span class="combo-badge${opts.comboBadge.breaks ? ' break' : ''}">${opts.comboBadge.text}</span>` : '';
  const key = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : '';
  return `<button class="${classes}" data-action="${opts.action || 'play-card'}"
    data-index="${opts.index ?? 0}" ${opts.disabled ? 'disabled' : ''}
    aria-label="${base.name}, cost ${base.cost}: ${cardText(base, instCard.up)}">
    ${badge}<span class="type-strip"></span><span class="cost">${base.cost}</span>
    <div class="card-name">${base.name}${instCard.up ? ' +' : ''}</div>
    <div class="card-meta">${base.rarity} ${base.type}</div>
    <div class="card-art">${CARD_ART[base.id] || ART[base.type]}</div>
    <div class="card-text">${cardText(base, instCard.up)}</div>
    ${key}<span class="station-stamp">${base.stamp}</span>
  </button>`;
}

function statusChips(status) {
  const chips = [];
  if (status.weak) chips.push(`<span class="status-chip weak">Weak ${status.weak}</span>`);
  if (status.vuln) chips.push(`<span class="status-chip vuln">Vulnerable ${status.vuln}</span>`);
  if (status.soot) chips.push(`<span class="status-chip soot">Soot ${status.soot}</span>`);
  if (status.strength) chips.push(`<span class="status-chip strength">Strength +${status.strength}</span>`);
  return chips.length ? `<div class="status-chips">${chips.join('')}</div>` : '';
}

function hpBar(hp, maxHp, block) {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<div class="hpbar"><div class="fill" style="width:${pct}%"></div>
    <div class="hptext">HP ${hp}/${maxHp}${block ? ` · 🛡 ${block}` : ''}</div></div>`;
}

// Procedural poster figures: conductor, hatted foes, rival locomotives.
export function conductorSvg(height = 168) {
  return `<svg class="figure" width="${height * 0.62}" height="${height}" viewBox="0 0 104 168" aria-hidden="true">
    <ellipse cx="52" cy="160" rx="38" ry="7" fill="rgba(38,50,63,.3)"/>
    <path d="M30 160 L38 84 L66 84 L74 160 Z" fill="#c73e2e"/>
    <path d="M38 84 L52 160 L66 84 L58 78 L46 78 Z" fill="#a93224"/>
    <rect x="34" y="112" width="36" height="8" fill="#26323f"/>
    <circle cx="52" cy="52" r="24" fill="#f2c49b"/>
    <path d="M24 46 Q52 8 80 46 L84 52 L20 52 Z" fill="#14524c"/>
    <rect x="18" y="50" width="68" height="7" rx="3" fill="#26323f"/>
    <circle cx="52" cy="30" r="7" fill="#e8b13c"/>
    <path d="M36 74 Q52 88 68 74 L64 92 Q52 100 40 92 Z" fill="#e8b13c"/>
    <circle cx="44" cy="52" r="3" fill="#26323f"/><circle cx="60" cy="52" r="3" fill="#26323f"/>
    <path d="M44 64 Q52 69 60 64" stroke="#26323f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M70 92 L96 74" stroke="#f2c49b" stroke-width="11" stroke-linecap="round"/>
    <rect x="88" y="58" width="16" height="20" rx="3" fill="#fdf6e0" stroke="#26323f" stroke-width="2.5" transform="rotate(14 96 68)"/>
    <path d="M34 92 L14 116" stroke="#f2c49b" stroke-width="11" stroke-linecap="round"/>
  </svg>`;
}

export function foeSvg(foe, height = 152) {
  if (foe.boss && (foe.defId === 'rival-local' || foe.defId === 'terminus-engine')) {
    return `<svg class="figure" width="${height * 1.55}" height="${height}" viewBox="0 0 240 155" aria-hidden="true">
      <ellipse cx="120" cy="146" rx="104" ry="8" fill="rgba(38,50,63,.3)"/>
      <rect x="18" y="62" width="150" height="58" rx="14" fill="${foe.colorOf || '#c73e2e'}"/>
      <rect x="150" y="28" width="66" height="92" rx="10" fill="#26323f"/>
      <rect x="162" y="40" width="42" height="36" rx="5" fill="#cfe8e2"/>
      <circle cx="183" cy="58" r="9" fill="#f2c49b"/>
      <path d="M168 50 Q183 34 198 50 L200 54 L166 54 Z" fill="#8a2f4b"/>
      <rect x="34" y="24" width="24" height="44" rx="5" fill="#26323f"/>
      <circle cx="46" cy="16" r="12" fill="#fdf6e0" opacity=".9"/>
      <circle cx="66" cy="10" r="9" fill="#fdf6e0" opacity=".7"/>
      <circle cx="30" cy="92" r="15" fill="#e8b13c" stroke="#26323f" stroke-width="4"/>
      <circle cx="62" cy="126" r="24" fill="#26323f"/><circle cx="62" cy="126" r="10" fill="#e8b13c"/>
      <circle cx="128" cy="126" r="24" fill="#26323f"/><circle cx="128" cy="126" r="10" fill="#e8b13c"/>
      <circle cx="192" cy="126" r="24" fill="#26323f"/><circle cx="192" cy="126" r="10" fill="#e8b13c"/>
      <path d="M8 120 L34 92 L34 120 Z" fill="#e8b13c"/>
    </svg>`;
  }
  const color = foe.colorOf || '#1f7a72';
  const hats = {
    cap: `<path d="M26 44 Q52 12 78 44 L82 50 L22 50 Z" fill="${color}"/><rect x="20" y="48" width="64" height="6" rx="3" fill="#26323f"/>`,
    brim: `<ellipse cx="52" cy="44" rx="42" ry="9" fill="${color}"/><path d="M32 44 Q36 16 52 16 Q68 16 72 44 Z" fill="${color}"/>`,
    visor: `<path d="M28 42 Q52 14 76 42 L76 48 L28 48 Z" fill="${color}"/><path d="M24 48 L84 48 L76 58 L32 58 Z" fill="#26323f"/>`,
    peaked: `<path d="M26 46 L40 14 L64 14 L78 46 Z" fill="${color}"/><rect x="22" y="44" width="60" height="8" rx="3" fill="#26323f"/><circle cx="52" cy="28" r="6" fill="#e8b13c"/>`,
    pointed: `<path d="M30 48 L58 2 L74 48 Z" fill="${color}"/><ellipse cx="52" cy="50" rx="40" ry="8" fill="#26323f"/>`,
    engine: `<rect x="30" y="8" width="44" height="38" rx="8" fill="${color}"/><circle cx="52" cy="27" r="10" fill="#e8b13c"/>`,
  };
  return `<svg class="figure" width="${height * 0.62}" height="${height}" viewBox="0 0 104 168" aria-hidden="true">
    <ellipse cx="52" cy="160" rx="38" ry="7" fill="rgba(38,50,63,.3)"/>
    <path d="M28 160 L36 82 L68 82 L76 160 Z" fill="${color}"/>
    <path d="M36 82 L52 160 L68 82 L59 76 L45 76 Z" fill="rgba(0,0,0,.22)"/>
    <rect x="33" y="110" width="38" height="8" fill="#26323f"/>
    <circle cx="52" cy="54" r="23" fill="#f2c49b"/>
    ${hats[foe.hatOf] || hats.cap}
    <circle cx="44" cy="54" r="3" fill="#26323f"/><circle cx="60" cy="54" r="3" fill="#26323f"/>
    <path d="M44 67 Q52 62 60 67" stroke="#26323f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M34 92 L12 112" stroke="#f2c49b" stroke-width="11" stroke-linecap="round"/>
    <path d="M70 92 L92 112" stroke="#f2c49b" stroke-width="11" stroke-linecap="round"/>
  </svg>`;
}

function mountainsSvg() {
  return `<svg class="mountains" viewBox="0 0 1280 190" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 190 L150 60 L280 140 L430 30 L580 130 L720 55 L880 150 L1030 40 L1180 130 L1280 80 L1280 190 Z" fill="#7fb3a8" opacity=".75"/>
    <path d="M0 190 L210 95 L360 165 L540 70 L700 160 L880 85 L1060 170 L1280 105 L1280 190 Z" fill="#1f7a72" opacity=".8"/>
    <path d="M430 30 L462 58 L430 68 L402 56 Z" fill="#fdf6e0"/>
    <path d="M1030 40 L1060 66 L1030 76 L1004 64 Z" fill="#fdf6e0"/>
  </svg>`;
}

function topBar(S) {
  const run = S.run;
  const where = run && S.screen !== 'title'
    ? `ACT ${run.act}/3 · STATION ${Math.max(1, run.station)}/15` : 'A DAYTIME TRAIN-POSTER DECKBUILDER';
  const pills = run && S.screen !== 'title'
    ? `<span class="pill hp">♥ ${run.hp}/${run.maxHp}</span>
       <span class="pill gold">● ${run.gold} gold</span>
       <span class="pill">🂡 deck ${run.deck.length}</span>` : '';
  return `<div class="topbar">
    <span class="brand">LAST <em>CONNECTION</em></span>
    <span class="where">${where}</span><span class="spacer"></span>${pills}
    ${run && S.screen !== 'title' ? '<button class="topbtn" data-action="open-deck">Deck</button>' : ''}
    <button class="topbtn" data-action="toggle-sound">${S.muted ? '🔇 Sound' : '🔊 Sound'}</button>
    <button class="topbtn" data-action="open-help">? Help</button>
  </div>
  <div class="relic-row"><span class="relic-label">RELICS ${run ? run.relics.length : 0}/12</span>
    ${run && run.relics.length
      ? run.relics.map((id) => `<span class="relic-chip">${RELIC_BY_ID[id].icon} ${RELIC_BY_ID[id].name}</span>`).join('')
      : '<span class="relic-none">none yet — elites and bosses carry them</span>'}
  </div>`;
}

function titleScreen(S) {
  return `<div class="screen title-screen">
    <div class="kicker">THE STATIONS ARE VANISHING · YOU ARE THE LAST CONDUCTOR</div>
    <h1>LAST <span>CONNECTION</span></h1>
    <svg class="title-train" width="620" height="86" viewBox="0 0 620 86" aria-hidden="true">
      <rect x="60" y="30" width="190" height="36" rx="9" fill="#c73e2e"/>
      <rect x="238" y="12" width="74" height="54" rx="8" fill="#26323f"/>
      <rect x="250" y="20" width="48" height="28" rx="4" fill="#cfe8e2"/>
      <rect x="84" y="6" width="22" height="30" rx="4" fill="#26323f"/>
      <circle cx="95" cy="2" r="9" fill="#fff" opacity=".85"/><circle cx="118" cy="0" r="7" fill="#fff" opacity=".6"/>
      <rect x="330" y="24" width="130" height="42" rx="8" fill="#1f7a72"/>
      <rect x="478" y="24" width="130" height="42" rx="8" fill="#e8b13c"/>
      ${[345, 385, 425, 493, 533, 573].map((x) => `<rect x="${x}" y="32" width="26" height="22" rx="3" fill="#fdf6e0"/>`).join('')}
      ${[105, 180, 275, 370, 425, 520, 575].map((x) => `<circle cx="${x}" cy="72" r="13" fill="#26323f"/><circle cx="${x}" cy="72" r="5" fill="#e8b13c"/>`).join('')}
      <rect x="20" y="84" width="580" height="4" fill="#26323f"/>
    </svg>
    <div class="title-sub">Play your hand in <b>rising cost order</b> to build the connection — a cheaper card breaks it.</div>
    <div class="combo-demo">
      <span class="cost-dot">0</span> → <span class="cost-dot">1</span> → <span class="cost-dot">2</span>
      <span class="mult">= CONNECTION x3 damage &amp; block</span>
      <span>·</span><span class="break">cheaper card = ✕ BREAK</span>
    </div>
    <div class="title-stats">
      <span>36 cards</span><span>12 relics</span><span>10 foes</span>
      <span>3 bosses</span><span>15 stations</span><span>readable intents</span>
    </div>
    <button class="bigbtn" data-action="start-run">🚂 ALL ABOARD — START RUN</button>
    <div class="title-keys">Mouse: click a card, then its target · Keys <b>1</b>–<b>5</b> select card ·
      <b>E</b> end turn · <b>H</b> help</div>
    <div class="title-footer">
      <div><h3>⚔ READ THE INTENTS</h3><p>Every foe shows its exact next move — attack, block,
        strength or status, with numbers. No surprises, only decisions.</p></div>
      <div><h3>🎫 BUILD THE CONNECTION</h3><p>Cheap cards are staircase steps. A 0 → 1 → 2 → 3
        staircase turns one ticket into a x5 hammer — if you dare hold it.</p></div>
      <div><h3>🚂 DRAFT THE LINE</h3><p>15 stations, elites with relics, shops, rest benches and
        a vanishing station. Draft 1 of 3 after every fight; reach the Terminus Engine.</p></div>
    </div>
  </div>`;
}

function combatScreen(S) {
  const { run, combat } = S;
  const conn = combat.conn;
  const nextMult = Math.min(5, conn.chain.length + 1);
  const comboNext = conn.chain.length === 0
    ? 'Play a cheap card first — the next equal-or-higher cost connects at x2.'
    : `Next cost ≥ ${conn.lastCost} connects at <b>x${nextMult}</b> · cheaper <b>✕ BREAKS</b> it.`;
  const stamp = conn.chain.length >= 2
    ? `<div class="connection-stamp"><div class="stamp-word">CONNECTION</div>
       <div class="stamp-mult">x${conn.multiplier}</div>
       <div class="stamp-chain">${conn.chain.join(' → ')} · damage &amp; block x${conn.multiplier}</div></div>` : '';
  const locoTicks = Array.from({ length: 15 }, (_, i) =>
    `<i class="${i + 1 < run.station ? 'done' : i + 1 === run.station ? 'now' : ''}"></i>`).join('');
  const foes = combat.foes.map((foe, i) => {
    const intent = currentIntent(foe, combat.turn);
    const label = intentLabel(intent, foe.status.strength + (foe.elite ? 3 : 0), foe.status.weak);
    const calm = intent.kind !== 'attack' ? ' calm' : '';
    const targetable = S.selected !== null && foe.hp > 0 && combat.foes.filter((f) => f.hp > 0).length > 1;
    return `<div class="foe${targetable ? ' targetable' : ''}${foe.hp <= 0 ? ' dead' : ''}"
        data-action="target-foe" data-index="${i}" role="button" aria-label="${foe.name}">
      ${foe.hp > 0 ? `<div><span class="intent${calm}">${label} <small>INTENT${intent.phased ? ' · ★ PHASE 2' : ''}</small></span></div>` : '<div><span class="intent calm">PUNCHED OUT</span></div>'}
      ${foeSvg(foe, foe.boss ? 132 : 146)}
      <div><span class="nameplate${foe.elite ? ' elite' : ''}${foe.boss ? ' boss' : ''}">${foe.elite ? '★ ELITE · ' : ''}${foe.name}</span></div>
      ${hpBar(foe.hp, foe.maxHp, foe.block)}
      ${statusChips(foe.status)}
    </div>`;
  }).join('');
  const hand = combat.hand.map((held, i) => {
    const base = CARD_BY_ID[held.id];
    const mult = previewMultiplier(conn, base.cost);
    const breaks = wouldBreak(conn, base.cost);
    const badge = conn.chain.length === 0
      ? { text: 'STARTS x1', breaks: false }
      : breaks ? { text: '✕ BREAK', breaks: true } : { text: `→ x${mult}`, breaks: false };
    return ticketHtml(held, {
      index: i, selected: S.selected === i, comboBadge: badge,
      unaffordable: base.cost > combat.energy, keyHint: i < 5 ? String(i + 1) : '',
    });
  }).join('');
  return `<div class="screen combat-screen">
    <div class="scene"><div class="sun"></div>${mountainsSvg()}<div class="rails"></div>
      <div class="loco-strip">🚂<span class="loco-track">${locoTicks}</span>${run.station}/15</div>
      ${stamp}
      <div class="combatants">
        <div class="hero-side">
          ${conductorSvg(168)}
          <div><span class="nameplate">YOU · THE LAST CONDUCTOR</span></div>
          ${hpBar(run.hp, run.maxHp, combat.playerBlock)}
          ${statusChips(combat.status)}
          ${combat.powers.length ? `<div class="status-chips"><span class="status-chip strength">Powers: ${combat.powers.length}</span></div>` : ''}
        </div>
        <div class="foes-side">${foes}</div>
      </div>
    </div>
    <div class="hud">
      <div class="energy-orb"><b>${combat.energy}/${combat.maxEnergy}</b><span>ENERGY</span></div>
      <div class="pile">DRAW<b>${combat.drawPile.length}</b></div>
      <div class="pile">DISCARD<b>${combat.discard.length}</b></div>
      <div class="combo-readout">
        <div class="combo-title">CONNECTION ${conn.chain.length ? `x${conn.multiplier} · ${conn.chain.join(' → ')}` : '— NOT STARTED'}</div>
        <div class="combo-next">${S.selected !== null ? 'Choose a target →' : comboNext}</div>
      </div>
      <div class="combat-log">${combat.log.slice(-2).join('<br>')}</div>
      <button class="end-turn" data-action="end-turn">END TURN<small>KEY E · TURN ${combat.turn}</small></button>
    </div>
    <div class="hand">${hand || '<p style="font-size:18px;font-style:italic;padding-top:60px">Hand empty — end the turn to draw a fresh hand of tickets.</p>'}</div>
  </div>`;
}

function mapScreen(S) {
  const { run } = S;
  const available = new Set(S.available.map((n) => n.id));
  const acts = run.map.map((actMap) => `
    <div class="act-row">
      <div class="act-title">ACT ${actMap.act} — <b>${actMap.name.toUpperCase()}</b></div>
      <div class="stations">${actMap.stations.map((station) => `
        <div class="station">
          <div class="station-num">STATION ${station.station}/15</div>
          <div class="station-name">${station.name}</div>
          ${station.nodes.map((node) => {
            const state = run.visited.includes(node.id) ? 'visited'
              : available.has(node.id) ? 'available' : 'locked';
            return `<button class="node-btn ${node.kind} ${state}" data-action="travel"
              data-node="${node.id}" ${state !== 'available' ? 'disabled' : ''}>
              ${NODE_LABEL[node.kind]}${state === 'visited' ? ' <span class="stamp-done">✓ STAMPED</span>' : ''}
            </button>`;
          }).join('')}
        </div>`).join('')}
      </div>
    </div>`).join('');
  return `<div class="screen map-screen">
    <div class="kicker" style="text-align:center">CHOOSE YOUR NEXT PLATFORM</div>
    <h2>The Line — 15 Stations, 3 Acts</h2>
    <p class="map-sub">${S.message || 'Glowing platforms are reachable from here. Every act ends at a boss terminus.'}</p>
    ${acts}
  </div>`;
}

function deckPanel(run) {
  const counts = {};
  for (const c of run.deck) {
    const key = c.id + (c.up ? '+' : '');
    counts[key] = (counts[key] || 0) + 1;
  }
  const lines = Object.entries(counts).sort().map(([key, n]) => {
    const up = key.endsWith('+');
    const base = CARD_BY_ID[up ? key.slice(0, -1) : key];
    return `<div><span class="deck-count">${n}×</span> (${base.cost}) ${base.name}${up ? ' +' : ''}</div>`;
  }).join('');
  return `<div class="panel deck-panel"><h3>YOUR DECK · ${run.deck.length} cards</h3>
    <div class="deck-list">${lines}</div></div>`;
}

function draftScreen(S) {
  const { run, reward } = S;
  const relicLine = reward.relicId
    ? ` · Relic found: <b>${RELIC_BY_ID[reward.relicId].icon} ${RELIC_BY_ID[reward.relicId].name}</b>` : '';
  return `<div class="screen">
    <div class="kicker">COMBAT WON · +${reward.gold} GOLD${relicLine}</div>
    <h2 style="margin-bottom:14px">Draft 1 of 3 — add a ticket to your deck</h2>
    <div class="draft-layout">
      <div>
        <div class="draft-cards">${reward.offers.map((id, i) =>
          ticketHtml({ id, up: false }, { big: true, action: 'draft-pick', index: i, keyHint: String(i + 1) })).join('')}
        </div>
        <div style="margin-top:16px"><button class="ghostbtn" data-action="draft-skip">Skip — keep the deck lean</button></div>
      </div>
      ${deckPanel(run)}
    </div>
    <div class="draft-footer">
      <span>🎫 <b>Conductor's tip:</b> cheap 0-cost tickets are staircase steps toward a x5 connection.</span>
      <span>Deck: <b>${run.deck.length} cards</b></span>
      <span>Relics: <b>${run.relics.length}/12</b></span>
      <span>Next: <b>station ${Math.min(15, run.station + 1)}/15</b></span>
    </div>
  </div>`;
}

function shopScreen(S) {
  const { run, shop } = S;
  if (S.removeMode) return deckGridScreen(S, 'Choose a card to remove from your deck',
    `Removal costs ${shop.removePrice} gold.`, 'shop-remove');
  const cards = shop.cards.map((item, i) => `
    <div style="text-align:center">
      ${ticketHtml({ id: item.id, up: false }, { big: true, action: 'shop-buy-card', index: i,
        disabled: item.sold || run.gold < item.price })}
      <div style="font-size:18px;font-weight:bold;color:#a8761a;margin-top:8px">
        ${item.sold ? 'SOLD' : `● ${item.price} gold`}</div>
    </div>`).join('');
  return `<div class="screen">
    <div class="kicker">STATION SHOP · YOU HAVE ● ${run.gold} GOLD</div>
    <h2 style="margin-bottom:14px">The Travelling Ticket Stall</h2>
    <div class="shop-grid">
      <div style="display:flex;gap:16px">${cards}</div>
      <div class="shop-services">
        ${shop.relicId ? `<button class="choice-card" data-action="shop-buy-relic"
            ${shop.relicSold || run.gold < shop.relicPrice ? 'disabled' : ''}>
            <h3>${RELIC_BY_ID[shop.relicId].icon} ${RELIC_BY_ID[shop.relicId].name}</h3>
            <p>${RELIC_BY_ID[shop.relicId].text}</p>
            <div class="price">${shop.relicSold ? 'SOLD' : `● ${shop.relicPrice} gold`}</div></button>` : ''}
        <button class="choice-card" data-action="shop-heal" ${shop.healed || run.gold < shop.healPrice ? 'disabled' : ''}>
          <h3>☕ Station Tea &amp; Rest</h3><p>Heal 25 HP.</p>
          <div class="price">${shop.healed ? 'DONE' : `● ${shop.healPrice} gold`}</div></button>
        <button class="choice-card" data-action="shop-remove-mode" ${shop.removed || run.gold < shop.removePrice ? 'disabled' : ''}>
          <h3>✂ Tear Up a Ticket</h3><p>Remove one card from your deck.</p>
          <div class="price">${shop.removed ? 'DONE' : `● ${shop.removePrice} gold`}</div></button>
        <button class="bigbtn" data-action="leave-node">Back to the map →</button>
      </div>
    </div>
  </div>`;
}

function restScreen(S) {
  if (S.upgradeMode) return deckGridScreen(S, 'Choose a card to upgrade (+)',
    'Upgraded tickets deal and block more.', 'rest-upgrade');
  const heal = Math.round(S.run.maxHp * 0.3);
  return `<div class="screen">
    <div class="kicker">REST BENCH · STATION ${S.run.station}/15</div>
    <h2>A quiet platform in the daylight</h2>
    <p style="font-size:17px;margin-top:8px">The train waits. Tea, or the ticket press — choose one.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal"><h3>☕ Rest &amp; Heal</h3>
        <p>Heal ${heal} HP (30% of max${S.run.relics.includes('brake-shoe-relic') ? ' + 12 from your Spare Brake Shoe' : ''}).</p></button>
      <button class="choice-card" data-action="rest-upgrade-mode"><h3>🎫 Upgrade a Ticket</h3>
        <p>Stamp one card in your deck with a + : more damage, more block, stronger statuses.</p></button>
    </div>
  </div>`;
}

function eventScreen(S) {
  if (S.eventResult) {
    return `<div class="screen"><div class="kicker">THE VANISHING STATION</div>
      <h2>It was here a moment ago</h2>
      <div class="panel" style="margin-top:20px;font-size:19px;line-height:1.5">${S.eventResult}</div>
      <div style="margin-top:20px"><button class="bigbtn" data-action="leave-node">Back to the map →</button></div>
    </div>`;
  }
  return `<div class="screen">
    <div class="kicker">? EVENT · STATION ${S.run.station}/15</div>
    <h2>The Vanishing Station</h2>
    <p style="font-size:17px;margin-top:8px">A platform that is not on any timetable, bright as noon.
      A bell, a pile of lost luggage, and a pointsman's shortcut.</p>
    <div class="choice-row">${EVENT_CHOICES.map((choice, i) => `
      <button class="choice-card" data-action="event-choice" data-index="${i}">
        <h3>${choice.label}</h3><p>${choice.text}</p></button>`).join('')}
    </div>
  </div>`;
}

function deckGridScreen(S, title, sub, action) {
  const cards = S.run.deck.map((held, i) => {
    const base = CARD_BY_ID[held.id];
    const disabled = action === 'rest-upgrade' && held.up;
    return `<button class="mini-card" data-action="${action}" data-index="${i}" ${disabled ? 'disabled' : ''}>
      <span class="mini-cost">${base.cost}</span><b>${base.name}${held.up ? ' +' : ''}</b>
      <div>${cardText(base, held.up)}</div></button>`;
  }).join('');
  return `<div class="screen">
    <div class="kicker">YOUR DECK · ${S.run.deck.length} CARDS</div>
    <h2>${title}</h2><p style="margin:6px 0 14px;font-size:16px">${sub}</p>
    <div class="deck-grid">${cards}</div>
    ${action === 'view-deck' ? '<div style="margin-top:16px"><button class="bigbtn" data-action="close-deck">← Back</button></div>' : ''}
  </div>`;
}

function resultScreen(S) {
  const { run } = S;
  const won = S.screen === 'won';
  return `<div class="screen result-screen">
    <div class="kicker">${won ? 'THE LINE IS SAVED' : 'THE LAST TRAIN LEFT WITHOUT YOU'}</div>
    <h1>${won ? '🚂 TERMINUS REACHED' : '✕ CONNECTION LOST'}</h1>
    <p style="font-size:19px;font-style:italic">${won
      ? 'All 15 stations stand again in the daylight. The timetable is whole.'
      : `Your run ended at station ${run.station}/15, act ${run.act}. The stations keep vanishing — for now.`}</p>
    <div class="result-stats">
      <div><b>${run.station}/15</b><span>STATIONS</span></div>
      <div><b>x${run.stats.bestCombo}</b><span>BEST CONNECTION</span></div>
      <div><b>${run.deck.length}</b><span>DECK SIZE</span></div>
      <div><b>${run.relics.length}/12</b><span>RELICS</span></div>
      <div><b>${run.stats.cardsPlayed}</b><span>CARDS PLAYED</span></div>
    </div>
    <button class="bigbtn" data-action="start-run">🚂 NEW RUN — ALL ABOARD</button>
  </div>`;
}

function helpOverlay() {
  return `<div class="overlay"><div class="help-box">
    <div class="kicker">CONDUCTOR'S HANDBOOK</div>
    <h2>How the connection works</h2>
    <ul>
      <li><b>Rising cost connects:</b> play cards in equal-or-rising cost order. The 1st card runs at <b>x1</b>,
        the next at <b>x2</b>, then <b>x3, x4, x5</b> — the multiplier strengthens that card's <b>damage and block</b>.</li>
      <li><b>Cheaper breaks:</b> playing a card cheaper than the previous one breaks the connection;
        it runs at x1 and starts a new line. Badges on your hand show <b>→ xN</b> or <b>✕ BREAK</b> before you commit.</li>
      <li><b>Energy</b> is 3 per turn; you draw 5 tickets. Cheap 0-cost cards are staircase steps toward a huge x5.</li>
      <li><b>Intents</b> above each foe are exact: ⚔ attack, 🛡 block, ▲ strength, ✦ status. Plan block around them.</li>
      <li><b>Statuses:</b> Weak = -25% attack damage · Vulnerable = +50% damage taken ·
        Strength = +damage per hit · Soot = damage at turn start, then -1.</li>
      <li><b>The line:</b> 3 acts × 5 stations = 15. Combat, elites, rest, shop, events, and a boss
        terminus per act. Draft 1 of 3 cards after every combat; elites and bosses drop relics.</li>
      <li>Keys <b>1–5</b> select a card, click a foe to target, <b>E</b> ends the turn, <b>H</b> closes this.</li>
    </ul>
    <div style="text-align:center;margin-top:16px">
      <button class="bigbtn" data-action="close-help">Back to the train</button></div>
  </div></div>`;
}

export function renderApp(S) {
  const screens = {
    title: titleScreen, combat: combatScreen, map: mapScreen, draft: draftScreen,
    shop: shopScreen, rest: restScreen, event: eventScreen,
    deck: (s) => deckGridScreen(s, 'Your deck', 'Every ticket you carry, in order.', 'view-deck'),
    won: resultScreen, lost: resultScreen,
  };
  const body = (screens[S.screen] || titleScreen)(S);
  return `${topBar(S)}${body}${S.helpOpen ? helpOverlay() : ''}`;
}
