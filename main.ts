// LANTERNFALL hand-in program.
//
// Copies the static game (game/) and its screenshots (screenshots/) from
// beside this file into the output directory, then writes dossier.json
// with the kit library in vendor/makefun-game.ts. The grader runs this
// twice with /output as the destination; locally MAKEFUN_OUTPUT_DIR
// stands in for it:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22 standard library only, no network, deterministic output:
// the same repository always produces byte-identical dossier.json.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty. Only text_max_bytes shapes the
// dossier bytes; the rest make an over-limit entry fail here, loudly,
// instead of at the gate.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeIntoOutput(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
  }
  cpSync(source, join(outputDir, name), { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTreeIntoOutput('game');
  copyTreeIntoOutput('screenshots');
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`LANTERNFALL: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outputDir}`);
}

// A refusal from buildDossier names the cap that was crossed; surface it
// as one clear line and a non-zero exit rather than a stack trace.
try {
  main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`main.ts: hand-in failed: ${message}`);
  process.exit(1);
}
