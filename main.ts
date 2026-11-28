// DealBeacon hand-in program. The site lives in app/ as plain static files;
// this program copies app/ and screenshots/ into the output folder and asks
// the vendored make.fun library to summarise them into dossier.json.
// Run locally with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The copy is deterministic: two runs write byte-identical output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from, to) {
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(dest, { recursive: true });
copyTree(join(root, 'app'), join(dest, 'app'));
mkdirSync(join(dest, 'screenshots'), { recursive: true });
copyTree(join(root, 'screenshots'), join(dest, 'screenshots'));

const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};
writeFileSync(join(dest, 'dossier.json'), buildDossier(dest, limits));
