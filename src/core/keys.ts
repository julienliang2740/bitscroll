import { selectedIn, type Action, type Reader } from './reader.ts';

/** What a key does now, or undefined to leave it to the browser. An open card has the keyboard to itself. */
export function keyAction(reader: Reader, key: string): Action | undefined {
  if (reader.card !== undefined) return undefined;
  const selected = selectedIn(reader);
  const onCharacter = selected?.anchor !== undefined;
  switch (key) {
    case 'Escape':
      return selected && { type: 'clearSelection' };
    case 'ArrowLeft':
    case 'ArrowRight': {
      const by = key === 'ArrowLeft' ? -1 : 1;
      if (onCharacter) return { type: 'moveAlong', by };
      return selected === undefined ? { type: 'step', by } : undefined;
    }
    case 'ArrowUp':
      return onCharacter ? { type: 'widen', by: 1 } : undefined;
    case 'ArrowDown':
      return onCharacter ? { type: 'widen', by: -1 } : undefined;
    default:
      return undefined;
  }
}
