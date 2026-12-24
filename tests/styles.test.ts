import { readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { readText } from './support.ts';

const FOLDER = 'src/ui/styles';
const COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(|:\s*(?:white|black)\b/i;

test.each(readdirSync(FOLDER).filter((name) => name !== 'tokens.css'))('%s takes every colour from tokens.css', (name) => {
  expect(readText(`${FOLDER}/${name}`)).not.toMatch(COLOUR);
});
