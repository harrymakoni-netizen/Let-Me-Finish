// Draws every app icon from the mark. Run: node design/make-icons.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const sharp = createRequire(import.meta.url)("sharp");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARC = "M0 62C0 27 23 0 54 0S108 27 108 62H98.5C95.5 39 78 24 54 24S12.5 39 9.5 62Z";

/** `share` is how much of the width the mark takes; `corner` rounds the tile. */
const tile = (share, corner) => {
  const k = (512 * share) / 108;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${corner}" fill="#004a43"/><g transform="translate(${256 - 54 * k} ${256 - 35.75 * k}) scale(${k})"><path d="${ARC}" fill="#eff9f5"/><circle cx="54" cy="57" r="14.5" fill="#ff9ec4"/></g></svg>`;
};
const png = (svg, size) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
const out = (name, data) => writeFileSync(join(root, name), data);

const rounded = tile(0.68, 116);
out("public/icons/icon.svg", rounded);
for (const size of [64, 96, 192, 512]) out(`public/icons/icon-${size}.png`, await png(rounded, size));
// Phones cut these to their own shape, so the colour runs to the edge.
for (const size of [192, 512]) out(`public/icons/icon-maskable-${size}.png`, await png(tile(0.56, 0), size));
out("public/icons/apple-touch-icon.png", await png(tile(0.64, 0), 180));

// favicon.ico: a small directory in front of ordinary PNGs. The mark is larger, to survive 16 pixels.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(tile(0.84, 100), s)));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((s, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s, e);
  head.writeUInt8(s, e + 1);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(images[i].length, e + 8);
  head.writeUInt32LE(at, e + 12);
  at += images[i].length;
});
out("src/app/favicon.ico", Buffer.concat([head, ...images]));
