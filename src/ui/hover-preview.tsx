export interface Preview {
  readonly text: string;
  readonly left: number;
  readonly top: number;
}

const MARGIN = 140;
const GAP = 4;

/** Where the label goes: above the character, and never off the side of the screen. */
export function previewAbove(text: string, character: Element): Preview | undefined {
  if (text === '') return undefined;
  const { left, width, top } = character.getBoundingClientRect();
  const middle = Math.max(MARGIN, Math.min(innerWidth - MARGIN, left + width / 2));
  return { text, left: middle, top: top - GAP };
}

/** For the eye only. The same words are in the panel, one tap away. */
export function HoverPreview({ text, left, top }: Preview) {
  return (
    <div class="hover-preview" aria-hidden="true" style={{ left: `${left}px`, top: `${top}px` }}>
      {text}
    </div>
  );
}
