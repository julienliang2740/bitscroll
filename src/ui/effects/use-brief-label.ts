import { useEffect, useState } from 'preact/hooks';
import { after } from '../platform/after.ts';

const BRIEFLY = 1800;

/** A label that can be changed, and changes back by itself. */
export function useBriefLabel(usual: string): readonly [label: string, change: (label: string) => void] {
  const [label, change] = useState(usual);
  useEffect(() => (label === usual ? undefined : after(BRIEFLY, () => change(usual))), [label, usual]);
  return [label, change];
}
