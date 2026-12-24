const HAN = /^\p{Script=Han}$/u;
const HAN_ONLY = /^\p{Script=Han}+$/u;

/** Splits by code point: 𠀀 is one character, not two halves. */
export function codePoints(text: string): readonly string[] {
  return Array.from(text);
}

/** Is this code point a Chinese character? Everything else in a line is punctuation or spacing. */
export function isHan(codePoint: string): boolean {
  return HAN.test(codePoint);
}

export function isHanOnly(text: string): boolean {
  return HAN_ONLY.test(text);
}

/** Every place `wanted` occurs in `characters`. Occurrences may overlap. */
export function occurrences(characters: readonly string[], wanted: readonly string[]): readonly number[] {
  if (wanted.length === 0) return [];
  return characters.flatMap((_, start) =>
    wanted.every((character, offset) => characters[start + offset] === character) ? [start] : [],
  );
}
