import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_GATE_MAX_BYTES = 1572864;

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function exportHeliosDriftEntry(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  cpSync(join(srcDir, 'game'), join(dstDir, 'game'), { recursive: true });

  const dstShots = join(dstDir, 'screenshots');
  mkdirSync(dstShots, { recursive: true });
  const srcShots = join(srcDir, 'screenshots');
  if (existsSync(srcShots)) {
    cpSync(srcShots, dstShots, { recursive: true });
  }

  const dossierBytes = buildDossier(dstDir, GATE_CAPS);
  if (dossierBytes.byteLength > DOSSIER_GATE_MAX_BYTES) {
    throw new Error(
      `dossier.json exceeds 1.5 MiB gate (${dossierBytes.byteLength} > ${DOSSIER_GATE_MAX_BYTES} bytes)`
    );
  }
  writeFileSync(join(dstDir, 'dossier.json'), dossierBytes);
}

exportHeliosDriftEntry(repoRoot, outputRoot);
