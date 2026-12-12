// connection-combo.js — the one twist of LAST CONNECTION.
//
// Play cards in rising cost order and the connection builds: the first card of
// a turn runs at x1, the next card at equal-or-higher cost runs at x2, then
// x3, x4, and x5 at most. The multiplier strengthens that card's damage and
// block. Play a cheaper card than the previous one and the connection breaks:
// that card runs at x1 and a new connection starts from its cost. Energy is
// the natural brake — a x5 card needs a cheap staircase in front of it.

export const MAX_MULTIPLIER = 5;

export function newConnection() {
  return { chain: [], lastCost: null, multiplier: 1, best: 1, breaks: 0 };
}

// What multiplier a card of this cost would run at if played right now,
// without changing state. The hand badges use this so the choice is readable
// before the click: "→ x3" connects, "✕ BREAK" breaks.
export function previewMultiplier(conn, cost) {
  if (conn.lastCost === null) return 1;
  if (cost < conn.lastCost) return 1;
  return Math.min(MAX_MULTIPLIER, conn.chain.length + 1);
}

export function wouldBreak(conn, cost) {
  return conn.lastCost !== null && cost < conn.lastCost;
}

// Commit a played card to the connection. Returns the multiplier it runs at
// and whether it broke the previous connection.
export function playIntoConnection(conn, cost) {
  const broke = wouldBreak(conn, cost);
  if (broke) {
    conn.chain = [cost];
    conn.multiplier = 1;
    conn.breaks += 1;
  } else {
    conn.chain.push(cost);
    conn.multiplier = Math.min(MAX_MULTIPLIER, conn.chain.length);
  }
  conn.lastCost = cost;
  conn.best = Math.max(conn.best, conn.multiplier);
  return { multiplier: conn.multiplier, broke };
}

// Damage/block numbers scale by the multiplier; draw, energy, heal and status
// stacks do not (the ticket text says so in the help screen).
export function scaleNumber(base, multiplier) {
  return base * multiplier;
}

export function connectionLabel(conn) {
  if (conn.chain.length === 0) return 'CONNECTION — play a cheap card first';
  return `CONNECTION x${conn.multiplier} · ${conn.chain.join(' → ')}`;
}
