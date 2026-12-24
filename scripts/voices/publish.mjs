/**
 * Puts finished recordings into the app.
 *
 *   node scripts/voices/publish.mjs <folder>
 *
 * Copies each accent's MP3s to public/voice/, lists them in
 * src/lib/speech/clips/, and removes recordings of lines that no longer exist.
 * An accent with a line still to record is left as it was.
 */
import { copyFile, mkdir, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const from = resolve(process.argv[2] ?? "voices");
const sizeOf = async (path) => (await stat(path).catch(() => null))?.size ?? 0;

for (const file of (await readdir(from)).filter((f) => f.endsWith(".json")).sort()) {
  const accent = file.replace(".json", "");
  const ids = JSON.parse(await readFile(join(from, file), "utf8")).map((line) => line.id);
  const sizes = await Promise.all(ids.map((id) => sizeOf(join(from, accent, `${id}.mp3`))));
  const missing = sizes.filter((size) => size === 0).length;
  if (missing > 0) {
    console.log(`${accent}: ${missing} of ${ids.length} lines still to record`);
    continue;
  }
  const to = join(root, "public/voice", accent);
  await mkdir(to, { recursive: true });
  for (const id of ids) await copyFile(join(from, accent, `${id}.mp3`), join(to, `${id}.mp3`));
  const wanted = new Set(ids.map((id) => `${id}.mp3`));
  const old = (await readdir(to)).filter((name) => name.endsWith(".mp3") && !wanted.has(name));
  for (const name of old) await unlink(join(to, name));
  await writeFile(join(root, `src/lib/speech/clips/${accent}.json`), `${JSON.stringify(ids.sort())}\n`);
  const megabytes = sizes.reduce((a, b) => a + b, 0) / 1e6;
  console.log(`${accent}: ${ids.length} recordings, ${megabytes.toFixed(1)} MB, ${old.length} old ones removed`);
}
