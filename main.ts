// Moonlit Tide Angler — make.fun entrypoint.
//
// Runs with no arguments under Node 22 (standard library only, erasable
// TypeScript). Copies game/ and screenshots/ into $MAKEFUN_OUTPUT_DIR
// (default /output) and writes dossier.json there via the vendored
// make.fun game library. Output is deterministic: files are copied in
// sorted order with fixed contents, so two runs are byte-identical.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  const entries = readdirSync(srcDir).sort();
  for (const name of entries) {
    const src = join(srcDir, name);
    const dst = join(dstDir, name);
    if (statSync(src).isDirectory()) {
      copyTree(src, dst);
    } else {
      copyFileSync(src, dst);
    }
  }
}

for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  if (!existsSync(src)) {
    throw new Error(`missing ${part}/ next to main.ts`);
  }
  const dst = join(outDir, part);
  rmSync(dst, { recursive: true, force: true });
  copyTree(src, dst);
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Moonlit Tide Angler: wrote game/, screenshots/ and dossier.json to ${outDir}`);
