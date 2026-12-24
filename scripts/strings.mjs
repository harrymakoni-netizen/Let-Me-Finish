/**
 * Lists every string the app can show or say, and what each language is missing.
 *
 *   npm run strings            how complete each language is
 *   npm run strings -- es      the strings Spanish doesn't have yet, as JSON
 *   npm run strings -- all     every string, with where it is used
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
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
  const { catalogue } = await vite.ssrLoadModule("/src/lib/i18n/catalogue.ts");
  const all = catalogue(`${root}src`);
  const want = process.argv[2];
  const dictionary = async (lang) => JSON.parse(await readFile(`${root}src/lib/i18n/${lang}.json`, "utf8"));
  if (want === "all") console.log(JSON.stringify(all, null, 1));
  else if (want) {
    const known = await dictionary(want);
    console.log(JSON.stringify(all.filter((e) => !(e.text in known)).map((e) => e.text), null, 1));
  } else {
    console.log(`${all.length} strings, ${all.reduce((n, e) => n + e.text.split(/\s+/).length, 0)} words`);
    for (const lang of ["es", "fr", "pt", "it", "de"]) {
      const known = await dictionary(lang);
      const missing = all.filter((e) => !(e.text in known)).length;
      const unused = Object.keys(known).filter((k) => !all.some((e) => e.text === k)).length;
      console.log(`${lang}: ${missing} missing, ${unused} no longer used`);
    }
  }
} finally {
  await vite.close();
}
