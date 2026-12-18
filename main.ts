// Hand-in for Cinder, Tide & Thorn (Node 22, standard library only).
// Copies the playable game/ and its screenshots/ into the output directory
// and writes dossier.json there using the kit's vendored buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output, e.g.
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// The run is deterministic: two runs over the same repository write the
// same bytes, because the output contents are emptied first (the output
// directory itself is kept, since the grader mounts it).

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

function emptyContents(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

mkdirSync(outDir, { recursive: true });
emptyContents(outDir);

for (const folder of ["game", "screenshots"]) {
  const source = join(repoRoot, folder);
  if (!existsSync(source)) throw new Error("missing " + folder + "/ beside main.ts");
  cpSync(source, join(outDir, folder), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
console.log("Cinder, Tide & Thorn handed in: game/, screenshots/, dossier.json -> " + outDir);
