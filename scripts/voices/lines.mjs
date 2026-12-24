/**
 * Writes down every line that needs a recording, for each accent.
 *
 *   node scripts/voices/lines.mjs <folder>      makes <folder>/<accent>.json
 *
 * English spelling says little about how a word sounds, so its lines come with
 * their phonemes, from misaki-js (`npm install --no-save misaki-js`, or its
 * folder in MISAKI_JS).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../..", import.meta.url));
const out = resolve(process.argv[2] ?? "voices");
const { fromDir } = await import(
  process.env.MISAKI_JS ? pathToFileURL(join(resolve(process.env.MISAKI_JS), "src/node.js")).href : "misaki-js"
);
const english = { "en-GB": await fromDir()("gb"), "en-US": await fromDir()("us") };
const vite = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true },
  resolve: { alias: { "@": `${root}src` } },
});

try {
  const i18n = await vite.ssrLoadModule("/src/lib/i18n/index.ts");
  const { ACCENTS_FOR } = await vite.ssrLoadModule("/src/lib/speech/accents.ts");
  const { spokenLines } = await vite.ssrLoadModule("/src/lib/speech/lines.ts");
  await mkdir(out, { recursive: true });
  for (const { id } of i18n.LANGUAGES) {
    i18n.speak(id, await i18n.dictionary(id));
    const lines = spokenLines();
    for (const accent of ACCENTS_FOR[id]) {
      const say = english[accent];
      const ready = say ? lines.map((l) => ({ ...l, phonemes: say(l.text) })) : lines;
      await writeFile(join(out, `${accent}.json`), JSON.stringify(ready, null, 1));
      const letters = lines.reduce((n, l) => n + l.text.length, 0);
      console.log(`${accent}: ${lines.length} lines, ${letters} characters, about ${Math.round(letters / 14 / 60)} minutes`);
    }
  }
} finally {
  await vite.close();
}
