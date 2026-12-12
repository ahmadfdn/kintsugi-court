// Entrypoint for Kintsugi Court (Node 22, standard library + vendored makefun-game.ts):
// copies static game/ files and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output)
// and writes deterministic dossier.json via buildDossier.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function exportBuildOutput(srcRoot: string, destRoot: string): void {
  mkdirSync(destRoot, { recursive: true });
  cpSync(join(srcRoot, 'game'), join(destRoot, 'game'), { recursive: true });

  const shotsDest = join(destRoot, 'screenshots');
  mkdirSync(shotsDest, { recursive: true });
  const shotsSrc = join(srcRoot, 'screenshots');
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDest, { recursive: true });
  }

  try {
    const dossierJson = buildDossier(destRoot, DOSSIER_CAPS);
    writeFileSync(join(destRoot, 'dossier.json'), dossierJson);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Kintsugi Court dossier build refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

exportBuildOutput(repoRoot, outputDir);
