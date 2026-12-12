// LAST CONNECTION — a daytime train-poster roguelike deckbuilder (Node 22, standard library only).
// The playable game is the static site in game/ beside this file: game/index.html plus its ES
// modules and stylesheet, no library, no build step and no network request, so a desktop browser
// can open it offline. This program hands the entry in: it copies game/ and screenshots/ to the
// output directory and writes dossier.json there with the vendored make.fun library, exactly the
// summary the judge reads. Screenshots are real browser renders of the game; the first by name
// (1-cover.jpg) is the cover.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the rest refuse an entry the
// scorer would refuse (over 4 screenshots or one over 256 KiB, game/ over 993 entries or 48 MiB,
// a game/ path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'));
  console.log(`LAST CONNECTION handed in: game/ + ${shots.length} screenshots copied, dossier.json ${dossier.length} bytes.`);
  console.log('All aboard: play your hand in rising cost and build the connection combo to x5.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
