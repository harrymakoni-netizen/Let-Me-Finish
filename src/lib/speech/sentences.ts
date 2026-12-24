// Titles, initials and abbreviations, in every language we speak: their full stop doesn't end a sentence.
const NON_TERMINAL =
  /(?:^|[^\p{L}])(?:mr|mrs|ms|dr|prof|st|vs|etc|no|e\.g|i\.e|sr|sra|srta|dra|ud|m|mme|mlle|sig|sigg|dott|hr|fr|bzw|z\.\s?b|\p{L})$/iu;

/**
 * Split off the complete sentences in `text` after `from` so they can be
 * spoken while the rest is still arriving. With `final`, the remainder goes too.
 */
export function speakable(text: string, from: number, final: boolean): { chunks: string[]; upTo: number } {
  const chunks: string[] = [];
  let cursor = from;
  const boundary = /[.!?…]+["'”’»)\]]*(?:\s+|$)/g;
  boundary.lastIndex = from;
  let match: RegExpExecArray | null;
  while ((match = boundary.exec(text)) !== null) {
    const end = match.index + match[0].length;
    const atEnd = end >= text.length;
    // Mid-stream we cannot know a sentence has ended until something follows it.
    if (atEnd && !final) break;
    const candidate = text.slice(cursor, match.index);
    if (match[0].trim().startsWith(".") && NON_TERMINAL.test(candidate) && !atEnd) continue;
    const sentence = text.slice(cursor, end).trim();
    if (sentence) chunks.push(sentence);
    cursor = end;
  }
  if (final && cursor < text.length) {
    const rest = text.slice(cursor).trim();
    if (rest) chunks.push(rest);
    cursor = text.length;
  }
  return { chunks, upTo: cursor };
}

export function sentences(text: string): string[] {
  return speakable(text, 0, true).chunks;
}
