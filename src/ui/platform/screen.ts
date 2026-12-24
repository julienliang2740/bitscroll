/** Is the screen wide enough for the panel to be there all the time? The same width as in styles/layout.css. */
export function isWide(): boolean {
  return matchMedia('(min-width: 880px)').matches;
}

/** Can the reader rest on a character without tapping it? */
export function hasMouse(): boolean {
  return matchMedia('(hover: hover) and (pointer: fine)').matches;
}
