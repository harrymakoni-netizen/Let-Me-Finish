/**
 * Finding words in what someone said, in any of our languages.
 *
 * JavaScript's own \b only knows unaccented letters: to it, "adiós" ends in the
 * middle. These patterns end where letters end.
 */
export function phrase(source: string): RegExp {
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${source})(?=$|[^\\p{L}\\p{N}])`, "iu");
}

/** One kind of apostrophe and one kind of space, whichever the keyboard or the recogniser used. */
export function plain(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
